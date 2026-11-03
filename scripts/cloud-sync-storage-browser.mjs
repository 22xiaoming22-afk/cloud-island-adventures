// Browser-only, synthetic IndexedDB recovery checks. Not shipped as game code.
// The caller supplies the production adapter and a synthetic valid island.
export async function checkBrowserStorage({ openSyncLocal, cloudBundle, policy, island }) {
  const { DEVICE_OWNER_KEY, AUTH_CHANGE_KEY, mainKey, islandKey, recordKey, journalKey } = policy;
  const id = '10000000-0000-4000-8000-000000000001', results = [];
  const check = (value, message) => { if (!value) throw Error(message); };
  const reject = async work => { let failed = false; try { await work(); } catch { failed = true; } check(failed, 'expected a protected rejection'); };
  const sample = (coin, withIsland = true) => cloudBundle({ format: 'local-adventure-slot', version: 1, slot: 1, savedAt: '2026-01-01T00:00:00Z', save: { captures: [], settings: {}, missions: { coin }, room: {} } }, withIsland ? island : null, 1);
  async function fixture() {
    const name = 'synthetic-cloud-recovery-' + crypto.randomUUID(), values = new Map([[DEVICE_OWNER_KEY, id]]);
    let tx, quota = false, abort = false, active = true, validation;
    const storage = {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => {
        if (quota && key === mainKey(1)) { quota = false; throw new DOMException('synthetic quota', 'QuotaExceededError'); }
        values.set(key, value);
        if (abort && key === mainKey(1)) { abort = false; const current = tx; queueMicrotask(() => current.abort()); }
      }, removeItem: key => values.delete(key)
    };
    const factory = { open: (_name, version) => {
      const request = indexedDB.open(name, version);
      return new Proxy(request, {
        set: (target, key, value) => Reflect.set(target, key, value, target),
        get: (target, key) => key === 'result' ? new Proxy(target.result, {
          set: (db, property, value) => Reflect.set(db, property, value, db),
          get: (db, property) => property === 'transaction' ? (...args) => (tx = db.transaction(...args)) : typeof db[property] === 'function' ? db[property].bind(db) : db[property]
        }) : typeof target[key] === 'function' ? target[key].bind(target) : target[key]
      });
    } };
    const adapter = await openSyncLocal(id, { storage, factory, validateIsland: async () => { if (validation) await validation(); }, assertActive: () => { if (!active) throw Object.assign(Error('stopped'), { code: 'stopped' }); } });
    const raw = JSON.stringify({ ...sample(1).main.save, learner: { transcript: 'synthetic-private-only' } });
    values.set(mainKey(1), raw);
    async function put(key, value) {
      const db = await new Promise((resolve, fail) => { const request = indexedDB.open(name, 1); request.onsuccess = () => resolve(request.result); request.onerror = fail; });
      await new Promise((resolve, fail) => { const write = db.transaction('snapshots', 'readwrite'); write.objectStore('snapshots').put(value, key); write.oncomplete = resolve; write.onabort = fail; }); db.close();
    }
    return { adapter, storage, raw, put, values, quota: () => { quota = true; }, abort: () => { abort = true; }, stop: () => { active = false; }, validate: fn => { validation = fn; },
      async cleanup() { adapter.close(); await new Promise((resolve, fail) => { const request = indexedDB.deleteDatabase(name); request.onsuccess = resolve; request.onerror = fail; request.onblocked = fail; }); }
    };
  }
  async function run(label, work) { const f = await fixture(); try { await work(f); results.push({ label, passed: true }); } catch (error) { results.push({ label, passed: false, error: error.message }); } finally { await f.cleanup(); } }
  await run('round trip, learner stays local, legacy island cannot resurrect', async f => {
    f.values.set(islandKey(1), JSON.stringify(island));
    await f.adapter.applyLocal(1, sample(2, false), await f.adapter.readLocal(1), { base: { revision: 2 } });
    const read = await f.adapter.readLocal(1);
    check(read.bundle.main.save.missions.coin === 2 && read.bundle.island === null, 'wrong restored state');
    check(JSON.parse(f.storage.getItem(mainKey(1))).learner.transcript === 'synthetic-private-only', 'lost private learner');
    check(!JSON.stringify(read.bundle).includes('synthetic-private-only'), 'private learner leaked');
  });
  await run('local compare-and-swap preserves a newer writer', async f => {
    const before = await f.adapter.readLocal(1); f.values.set(mainKey(1), JSON.stringify(sample(9).main.save));
    await reject(() => f.adapter.applyLocal(1, sample(2), before, {}));
    check(JSON.parse(f.storage.getItem(mainKey(1))).missions.coin === 9, 'overwrote a newer writer');
  });
  await run('quota failure leaves the original main save intact', async f => {
    const before = await f.adapter.readLocal(1); f.quota(); await reject(() => f.adapter.applyLocal(1, sample(2), before, {}));
    check(f.storage.getItem(mainKey(1)) === f.raw, 'quota erased original');
    check((await f.adapter.readLocal(1)).bundle.main.save.missions.coin === 1, 'journal did not recover');
  });
  await run('IndexedDB abort rolls back localStorage and retains the journal', async f => {
    const before = await f.adapter.readLocal(1); f.abort(); await reject(() => f.adapter.applyLocal(1, sample(2), before, {}));
    check(f.storage.getItem(mainKey(1)) === f.raw, 'failed IDB write left a mixed save');
    check((await f.adapter.readLocal(1)).bundle.main.save.missions.coin === 1, 'failed journal recovery');
  });
  await run('interrupted journal rolls back only its own main write', async f => {
    const nextMain = JSON.stringify(sample(2).main.save);
    await f.put(journalKey(id, 1), { stage: 'prepared', writer: 'fixture', oldMain: f.raw, nextMain, nextRecord: { base: { revision: 2 } } });
    f.values.set(mainKey(1), nextMain);
    check((await f.adapter.readLocal(1)).bundle.main.save.missions.coin === 1, 'uncommitted journal was adopted');
  });
  await run('committed island journal finishes metadata without reverting progress', async f => {
    const nextMain = JSON.stringify(sample(2).main.save), nextRecord = { base: { revision: 2 } };
    await f.put(journalKey(id, 1), { stage: 'prepared', writer: 'fixture', oldMain: f.raw, nextMain, nextRecord });
    await f.put(islandKey(1), { writer: 'fixture', revision: 2, text: JSON.stringify(island) }); f.values.set(mainKey(1), nextMain);
    check((await f.adapter.readLocal(1)).bundle.main.save.missions.coin === 2, 'committed journal reverted');
    check((await f.adapter.getRecord(1)).base.revision === 2, 'base was not recovered');
  });
  await run('logout while validating cannot apply a downloaded save', async f => {
    const before = await f.adapter.readLocal(1); f.validate(async () => { f.values.set(AUTH_CHANGE_KEY, 'changed'); });
    await reject(() => f.adapter.applyLocal(1, sample(2), before, {})); check(f.storage.getItem(mainKey(1)) === f.raw, 'logout allowed a late write');
  });
  await run('unmount while validating cannot apply a downloaded save', async f => {
    const before = await f.adapter.readLocal(1); f.validate(async () => { f.stop(); f.adapter.close(); });
    await reject(() => f.adapter.applyLocal(1, sample(2), before, {})); check(f.storage.getItem(mainKey(1)) === f.raw, 'closed adapter allowed a late write');
  });
  return results;
}
