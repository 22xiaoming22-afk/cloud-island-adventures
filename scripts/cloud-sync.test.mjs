import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cloudBundle } from '../public/cloud-sync/payload.mjs';
import { fingerprint, decideSync, SYNC_INTERVAL_MS } from '../public/cloud-sync/policy.mjs';
import { createSynchronizer } from '../public/cloud-sync/engine.mjs';

const sample = (coin = 1, slot = 1) => cloudBundle({ format: 'local-adventure-slot', version: 1, slot, savedAt: '2026-01-01T00:00:00Z', save: { captures: [], settings: {}, missions: { coin }, room: {}, learner: { transcript: 'must never travel' } } }, null, slot, new Date('2026-01-01T00:00:00Z'));
function fixture() {
  const device = new Map(), records = new Map(), remote = new Map(), calls = [], states = [], applied = [];
  let time = 1_000_000, alive = true, lost = false, offline = false, limited = false, serial = 0;
  const guard = () => { if (!alive) throw Object.assign(Error('changed'), { code: 'ownership' }); };
  const network = () => { if (offline) throw Error('offline'); };
  const io = {
    guard, now: () => time, uuid: () => 'operation-' + ++serial, onState: state => states.push(state),
    getRecord: async slot => structuredClone(records.get(slot)),
    putRecord: async (slot, record) => { guard(); records.set(slot, structuredClone(record)); },
    readLocal: async slot => ({ bundle: structuredClone(device.get(slot) || null) }),
    list: async () => { network(); return [...remote].map(([slot, row]) => ({ slot, revision: row.revision, savedAt: row.savedAt, empty: !row.payload })); },
    download: async (slot, revision) => { network(); const row = remote.get(slot); return row?.revision === revision ? structuredClone(row.payload) : null; },
    upload: async (slot, pending) => {
      guard(); network(); calls.push(structuredClone(pending));
      assert.deepEqual(records.get(slot).pending, pending, 'persist exact outbox before transmission');
      const old = remote.get(slot);
      if (old?.requestId === pending.requestId && JSON.stringify(old.payload) === JSON.stringify(pending.payload)) return old;
      if ((old?.revision || 0) !== pending.revision) throw Object.assign(Error('conflict'), { code: 'conflict' });
      if (limited) throw Object.assign(Error('limit'), { code: 'rate_limited' });
      const value = { ...pending, revision: pending.revision + 1, savedAt: new Date(time).toISOString() }; remote.set(slot, structuredClone(value));
      if (lost) { lost = false; throw Error('ack lost'); }
      return value;
    },
    applyLocal: async (slot, payload, before, record) => { guard(); assert.deepEqual(device.get(slot) || null, before.bundle); applied.push(slot); device.set(slot, structuredClone(payload)); records.set(slot, structuredClone(record)); }
  };
  return { device, records, remote, calls, states, applied, io, engine: createSynchronizer(io), tick: () => { time += SYNC_INTERVAL_MS + 1; }, revoke: () => { alive = false; }, loseAck: () => { lost = true; }, offline: value => { offline = value; }, limit: value => { limited = value; } };
}

test('three-way decisions never use clocks to overwrite a divergent branch', () => {
  const base = { revision: 4, fingerprint: 'base' };
  assert.equal(decideSync({ local: 'mine', remote: 'theirs', base, revision: 5 }), 'conflict');
  assert.equal(decideSync({ local: 'base', remote: 'theirs', base, revision: 5 }), 'download');
  assert.equal(decideSync({ local: 'mine', remote: 'base', base, revision: 4 }), 'upload');
  assert.equal(decideSync({ local: 'mine', remote: null, base, revision: 6, empty: true }), 'conflict');
  assert.equal(decideSync({ local: 'mine', remote: 'old', base, revision: 3 }), 'conflict');
});
test('fingerprints ignore envelope timestamps and JSON key order, not rewards', async () => {
  const a = sample(), b = sample(); b.capturedAt = '2030-01-01T00:00:00Z'; b.main.savedAt = '2030-01-01'; b.main.save.updatedAt = '2030-01-01';
  b.main.save = Object.fromEntries(Object.entries(b.main.save).reverse());
  assert.equal(await fingerprint(a), await fingerprint(b));
  assert.notEqual(await fingerprint(a), await fingerprint(sample(2)));
  assert.doesNotMatch(JSON.stringify(a), /learner|transcript|must never travel/);
});
test('new device downloads only its account adventure, even if historical slots exist', async () => {
  const f = fixture(); for (const slot of [1, 2, 3]) f.remote.set(slot, { revision: 7, payload: sample(slot, slot) });
  assert.equal((await f.engine.sync({ initial: true })).status, 'saved');
  assert.deepEqual(f.applied, [1]); assert.equal(f.calls.length, 0); assert.equal(f.records.size, 1); assert.equal(f.remote.size,3);
});
test('first upload, changed-only sync, interval and route changes preserve quota', async () => {
  const f = fixture(); f.device.set(1, sample());
  assert.equal((await f.engine.sync({ initial: true })).status, 'saved'); assert.equal(f.calls.length, 1);
  await f.engine.sync(); assert.equal(f.calls.length, 1);
  f.device.set(1, sample(2)); assert.equal((await f.engine.sync({ initial: true })).status, 'pending'); assert.equal(f.calls.length, 1);
  f.tick(); await f.engine.sync(); assert.equal(f.calls.length, 2); assert.equal(f.remote.get(1).payload.main.save.missions.coin, 2);
});
test('lost acknowledgements and a fresh coordinator retry the same durable operation', async () => {
  const f = fixture(); f.device.set(1, sample()); f.loseAck();
  assert.equal((await f.engine.sync()).status, 'offline'); const pending = structuredClone(f.records.get(1).pending);
  assert.equal((await createSynchronizer(f.io).sync({ initial: true })).status, 'saved');
  assert.equal(f.calls.length, 2); assert.deepEqual(f.calls[1], pending); assert.equal(f.remote.get(1).revision, 1);
});
test('new progress written while a lost request retries is never lost', async () => {
  const f = fixture(); f.device.set(1, sample()); f.loseAck(); await f.engine.sync(); f.device.set(1, sample(3));
  assert.equal((await f.engine.sync()).status, 'pending'); f.tick(); await f.engine.sync();
  assert.equal(f.remote.get(1).payload.main.save.missions.coin, 3); assert.equal(f.remote.get(1).revision, 2);
});
test('offline fails closed on startup, keeps all local progress, and reconnect saves', async () => {
  const f = fixture(); f.device.set(1, sample(10)); f.offline(true);
  assert.equal((await f.engine.sync({ initial: true })).status, 'offline'); assert.deepEqual(f.device.get(1), sample(10)); assert.equal(f.calls.length, 0);
  f.offline(false); assert.equal((await f.engine.sync({ initial: true })).status, 'saved');
});
test('remote changes never hot-swap a mounted game; reload safely adopts only clean local data', async () => {
  const f = fixture(); f.device.set(1, sample()); await f.engine.sync({ initial: true });
  f.remote.set(1, { revision: 2, payload: sample(2) });
  assert.equal((await f.engine.sync()).status, 'remote-newer'); assert.equal(f.device.get(1).main.save.missions.coin, 1);
  assert.equal((await f.engine.sync({ initial: true })).status, 'saved'); assert.equal(f.device.get(1).main.save.missions.coin, 2);
});
test('two devices diverge: preserve both branches and require an explicit choice', async () => {
  const f = fixture(); f.device.set(1, sample()); await f.engine.sync({ initial: true }); f.tick();
  f.device.set(1, sample(3)); f.remote.set(1, { revision: 2, payload: sample(2) });
  assert.equal((await f.engine.sync({ initial: true })).status, 'conflict');
  const conflict = f.records.get(1).conflict; assert.equal(conflict.local.main.save.missions.coin, 3); assert.equal(conflict.remote.main.save.missions.coin, 2);
  await f.engine.resolve(1, 'cloud'); assert.equal(f.device.get(1).main.save.missions.coin, 2);
  assert.equal(f.records.get(1).history[0].local.main.save.missions.coin, 3);
});
test('choose local creates CAS-protected new version and keeps cloud branch in recovery history', async () => {
  const f = fixture(); f.device.set(1, sample(4)); f.remote.set(1, { revision: 9, payload: sample(3) });
  await f.engine.sync({ initial: true }); await f.engine.resolve(1, 'local');
  assert.equal(f.remote.get(1).revision, 10); assert.equal(f.records.get(1).history[0].remote.main.save.missions.coin, 3);
});
test('stale conflict confirmation, cloud deletions and wrong accounts cannot erase saves', async () => {
  const f = fixture(); f.device.set(1, sample(4)); f.remote.set(1, { revision: 9, payload: sample(3) }); await f.engine.sync({ initial: true });
  f.remote.set(1, { revision: 10, payload: sample(5) }); await assert.rejects(f.engine.resolve(1, 'local'), error => error.code === 'conflict');
  f.remote.set(1, { revision: 11, payload: null }); assert.equal((await f.engine.sync({ initial: true })).status, 'conflict');
  await assert.rejects(f.engine.resolve(1, 'cloud'), /empty_cloud/); assert.equal(f.device.get(1).main.save.missions.coin, 4);
  f.revoke(); assert.equal((await f.engine.sync()).status, 'account-blocked'); assert.equal(f.calls.length, 0);
});
test('daily rate protection is retained; no false cloud-saved message', async () => {
  const f = fixture(); f.device.set(1, sample()); f.limit(true);
  assert.equal((await f.engine.sync()).status, 'limited'); assert.ok(f.records.get(1).pending); assert.equal(f.remote.size, 0);
  assert.equal((await f.engine.sync()).status, 'limited'); f.limit(false); f.tick(); assert.equal((await f.engine.sync()).status, 'saved');
});
test('account sync never reads, uploads or restores archived slots even when the active save is limited', async()=>{
 const f=fixture();f.device.set(1,sample());f.device.set(2,sample(20,2));f.remote.set(3,{revision:1,payload:sample(30,3)});f.limit(true);const result=await f.engine.sync({initial:true});assert.equal(result.status,'limited');assert.equal(f.records.has(2),false);assert.equal(f.remote.has(2),false);assert.equal(f.device.has(3),false);assert.equal(f.device.get(2).main.save.missions.coin,20);await assert.rejects(()=>f.engine.resolve(2,'cloud'));
});
test('explicit sync flushes changed progress without bypassing the server limit', async () => {
  const f = fixture(); f.device.set(1, sample()); await f.engine.sync();
  f.device.set(1, sample(2)); assert.equal((await f.engine.sync()).status, 'pending');
  f.limit(true); assert.equal((await f.engine.sync({ flush: true })).status, 'limited');
  f.limit(false); assert.equal((await f.engine.sync({ flush: true })).status, 'saved');
  assert.equal(f.remote.get(1).payload.main.save.missions.coin, 2);
});
test('primary game gates, pause state and save notifications cover room and cave/island', () => {
  const read = file => fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  assert.match(read('src/modules/ParentAccess/ParentGameBoundary.tsx'), /CloudSyncBoundary/);
  assert.match(read('outputs/sky-island-preview/rig/parentDevice.mjs'), /await mountCloudSync/);
  assert.match(read('outputs/sky-island-preview/game.mjs'), /dataset\.cloudSyncPaused/);
  assert.match(read('src/modules/Save/saveSafety.ts'), /skysprig-local-save/);
  assert.match(read('outputs/sky-island-preview/rig/asyncIslandStorage.mjs'), /skysprig-local-save/);
});
