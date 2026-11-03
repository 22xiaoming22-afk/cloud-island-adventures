import { decideSync, fingerprint, SYNC_INTERVAL_MS } from './policy.mjs';

/** The coordinator never reads a browser or makes a request without its adapter.
 * Pending operations are durable before transmission and retain their UUID on retry.
 */
export function createSynchronizer(io) {
  let busy = false, stopped = false;
  const emit = state => io.onState?.(state);
  const guard = () => { if (stopped) throw Error('stopped'); io.guard(); };
  async function commit(slot, record, pending) {
    guard();
    record = { ...record, pending };
    await io.putRecord(slot, record);
    guard();
    const result = await io.upload(slot, pending);
    guard();
    const next = { ...record, pending: null, conflict: null,
      base: { revision: result.revision, fingerprint: await fingerprint(pending.payload) },
      lastSavedAt: result.savedAt, nextUploadAt: io.now() + SYNC_INTERVAL_MS };
    await io.putRecord(slot, next);
    return next;
  }
  async function runSlot(slot, head, initial, flush) {
    guard();
    let record = await io.getRecord(slot) || {}, limited = false;
    if (record.pending) {
      try { record = await commit(slot, record, record.pending); head = { slot, revision: record.base.revision, savedAt: record.lastSavedAt, empty: false }; }
      catch (error) {
        if (error.code === 'rate_limited') limited = true;
        else if (error.code !== 'conflict') throw error;
        // A lost acknowledgement may already have committed. Reconcile below,
        // never assign a new UUID to an ambiguous operation.
        head = (await io.list()).find(value => value.slot === slot);
      }
    }
    guard();
    const snapshot = await io.readLocal(slot);
    const local = snapshot.bundle, localHash = await fingerprint(local);
    const revision = head?.revision || 0, empty = head?.empty ?? true;
    let remote = null;
    let remoteHash = empty ? null : record.base?.revision === revision ? record.base.fingerprint : undefined;
    if (remoteHash === undefined || (!local && !empty) || record.conflict) {
      remote = empty ? null : await io.download(slot, revision);
      if (!empty && !remote) throw Object.assign(Error('cloud_changed'), { code: 'retry' });
      remoteHash = await fingerprint(remote);
    }
    guard();
    const decision = decideSync({ local: localHash, remote: remoteHash, base: record.base, revision, empty });
    if (decision === 'adopt') {
      await io.putRecord(slot, { ...record, pending: null, conflict: null,
        base: { revision, fingerprint: remoteHash }, lastSavedAt: head?.savedAt || record.lastSavedAt });
      return { slot, status: 'saved' };
    }
    if (decision === 'upload') {
      if (limited) return { slot, status: 'limited' };
      if (record.pending) {
        // Pending content differs from a now-newer cloud snapshot. Keep both.
        return conflict();
      }
      if (!flush && io.now() < (record.nextUploadAt || 0)) return { slot, status: 'pending' };
      try { await commit(slot, record, { requestId: io.uuid(), revision, payload: local }); }
      catch (error) { if (error.code === 'rate_limited') return { slot, status: 'limited' }; throw error; }
      return { slot, status: 'saved' };
    }
    if (decision === 'download') {
      if (!initial) return { slot, status: 'remote-newer' };
      remote ||= await io.download(slot, revision);
      guard();
      await io.applyLocal(slot, remote, snapshot, { ...record, pending: null, conflict: null,
        base: { revision, fingerprint: await fingerprint(remote) }, lastSavedAt: head?.savedAt });
      return { slot, status: 'saved' };
    }
    return conflict();
    async function conflict() {
      if (!remote && !empty) remote = await io.download(slot, revision);
      guard();
      const value = { slot, revision, local, remote, localHash, remoteHash: await fingerprint(remote), at: io.now() };
      await io.putRecord(slot, { ...record, conflict: value });
      return { slot, status: 'conflict', conflict: value };
    }
  }
  async function sync({ initial = false, flush = false } = {}) {
    if (busy || stopped) return { status: 'busy' };
    busy = true;
    try {
      guard(); emit({ status: 'checking', initial });
      const heads = await io.list(), results = [];
      for (const slot of [1]) {
        results.push(await runSlot(slot, heads.find(head => head.slot === slot), initial, flush));
      }
      guard();
      const blocked = results.find(value => ['conflict', 'remote-newer'].includes(value.status));
      const result = blocked || { status: results.some(value => value.status === 'limited') ? 'limited' : results.some(value => value.status === 'pending') ? 'pending' : 'saved' };
      const checked = { ...result, checked: true }; emit(checked); return checked;
    } catch (error) {
      if (stopped) return { status: 'stopped' };
      const code = error.code || '';
      const status = code === 'rate_limited' ? 'limited' : ['account_changed', 'access_required', 'ownership'].includes(code) ? 'account-blocked' : code === 'conflict' ? 'remote-newer' : code === 'local-damaged' ? 'local-damaged' : 'offline';
      const result = { status }; emit(result); return result;
    } finally { busy = false; }
  }
  async function resolve(slot, choice) {
    if (busy || stopped || slot!==1 || !['local', 'cloud'].includes(choice)) throw Error('busy');
    busy = true;
    try {
      guard();
      const record = await io.getRecord(slot), conflict = record?.conflict;
      if (!conflict) throw Error('conflict_missing');
      const head = (await io.list()).find(row => row.slot === slot);
      const snapshot = await io.readLocal(slot);
      if ((head?.revision || 0) !== conflict.revision || await fingerprint(snapshot.bundle) !== conflict.localHash)
        throw Object.assign(Error('changed'), { code: 'conflict' });
      // Retain both branches locally before replacing either current copy.
      const kept = { ...record, history: [...(record.history || []).slice(-2), conflict] };
      await io.putRecord(slot, kept);
      if (choice === 'local') {
        if (!conflict.local) throw Error('empty_local');
        await commit(slot, kept, { requestId: io.uuid(), revision: conflict.revision, payload: conflict.local });
      } else {
        // A deletion is never interpreted as permission to erase a local save.
        if (!conflict.remote) throw Error('empty_cloud');
        await io.applyLocal(slot, conflict.remote, snapshot, { ...kept, pending: null, conflict: null,
          base: { revision: conflict.revision, fingerprint: conflict.remoteHash }, lastSavedAt: head?.savedAt });
      }
      guard(); return { status: 'resolved' };
    } finally { busy = false; }
  }
  return { sync, resolve, stop() { stopped = true; }, get busy() { return busy; } };
}
