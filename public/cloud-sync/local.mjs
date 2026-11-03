import { cloudBundle, validateCloudBundle } from './payload.mjs';
import { DEVICE_OWNER_KEY, AUTH_CHANGE_KEY, mainKey, islandKey, recordKey, journalKey } from './policy.mjs';

const DB = 'cloudhaven-local-islands-v1', STORE = 'snapshots';
const fail = code => Object.assign(Error(code), { code });
export async function openSyncLocal(accountId, { storage = localStorage, factory = indexedDB, validateIsland, assertActive = () => {} } = {}) {
  const generation = storage.getItem(AUTH_CHANGE_KEY);
  let closed = false;
  const guard = () => {
    if (closed) throw fail('stopped');
    assertActive();
    if (storage.getItem(DEVICE_OWNER_KEY) !== accountId || storage.getItem(AUTH_CHANGE_KEY) !== generation) throw fail('ownership');
  };
  guard();
  const db = await new Promise((resolve, reject) => {
    const request = factory.open(DB, 1); let blocked = false;
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE); };
    request.onerror = () => reject(fail('local-damaged'));
    request.onblocked = () => { blocked = true; reject(fail('local-damaged')); };
    request.onsuccess = () => { if (blocked) request.result.close(); else resolve(request.result); };
  });
  const close = () => { closed = true; db.close(); };
  try { guard(); } catch (error) { close(); throw error; }
  db.onversionchange = close;
  const transact = (keys, change) => new Promise((resolve, reject) => {
    guard();
    const tx = db.transaction(STORE, change ? 'readwrite' : 'readonly'), store = tx.objectStore(STORE), values = new Map();
    let left = keys.length, result, cause;
    const apply = () => { try { guard(); result = change ? change(values, store) : values; } catch (error) { cause = error; tx.abort(); } };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(cause || fail('local-damaged'));
    tx.onerror = () => {};
    if (!left) apply();
    for (const key of keys) { const get = store.get(key); get.onsuccess = () => { values.set(key, get.result); if (!--left) apply(); }; }
  });
  const getRecord = async slot => (await transact([recordKey(accountId, slot)])).get(recordKey(accountId, slot));
  const putRecord = (slot, value) => transact([], (_, store) => { store.put(value, recordKey(accountId, slot)); });

  // Resolve only our own interrupted two-store transaction. Never infer a
  // winner from wall-clock timestamps, and never touch a different writer.
  async function recover(slot) {
    const jk = journalKey(accountId, slot), ik = islandKey(slot), mk = mainKey(slot);
    await transact([jk, ik], (values, store) => {
      const journal = values.get(jk);
      if (!journal || journal.stage !== 'prepared') return;
      const current = storage.getItem(mk), island = values.get(ik);
      if (island?.writer === journal.writer) {
        if (current !== journal.nextMain) throw fail('local-damaged');
        store.put(journal.nextRecord, recordKey(accountId, slot));
        store.put({ ...journal, stage: 'completed' }, jk); return;
      }
      if (current !== journal.oldMain && current !== journal.nextMain) throw fail('local-damaged');
      if (current === journal.nextMain) {
        if (journal.oldMain === null) storage.removeItem(mk); else storage.setItem(mk, journal.oldMain);
      }
      store.put({ ...journal, stage: 'rolled-back' }, jk);
    });
  }
  async function readLocal(slot) {
    guard(); await recover(slot);
    const mk = mainKey(slot), ik = islandKey(slot);
    const mainText = storage.getItem(mk), legacy = storage.getItem(ik);
    const values = await transact([ik, ik + '.backup', ik + '.migration-backup']);
    guard();
    if (storage.getItem(mk) !== mainText || storage.getItem(ik) !== legacy) throw fail('retry');
    const record = values.get(ik), text = record ? record.text : legacy;
    if (!mainText) {
      if (text || values.get(ik + '.backup') || values.get(ik + '.migration-backup') || storage.getItem(mk + '.backup') || (slot === 1 && storage.getItem('pokemon-adventure-save-v1'))) throw fail('local-damaged');
      return { bundle: null, mainText: null, island: record, legacy };
    }
    try {
      const main = JSON.parse(mainText);
      const bundle = cloudBundle({ format: 'local-adventure-slot', version: 1, slot, savedAt: main.updatedAt || new Date().toISOString(), save: main }, text ? JSON.parse(text) : null, slot);
      if (bundle.island) await validateIsland(bundle.island);
      guard(); return { bundle, mainText, island: record, legacy };
    } catch (error) { if (['ownership', 'stopped'].includes(error.code)) throw error; throw fail('local-damaged'); }
  }
  async function applyLocal(slot, raw, before, nextRecord) {
    guard(); const bundle = validateCloudBundle(raw);
    if (bundle.slot !== slot) throw fail('local-damaged');
    if (bundle.island) await validateIsland(bundle.island);
    guard();
    const mk = mainKey(slot), ik = islandKey(slot), jk = journalKey(accountId, slot);
    // Retain private learner fields only on this device; they never came from cloud.
    const nextMain = JSON.stringify({ ...(before.mainText ? JSON.parse(before.mainText) : {}), ...bundle.main.save });
    const writer = 'cloud-auto-' + crypto.randomUUID();
    const journal = { stage: 'prepared', writer, oldMain: before.mainText, oldIsland: before.island || null,
      nextMain, nextRecord, savedAt: new Date().toISOString() };
    const unchanged = current => {
      guard();
      if (storage.getItem(mk) !== before.mainText || storage.getItem(ik) !== before.legacy ||
          JSON.stringify(current || null) !== JSON.stringify(before.island || null)) throw fail('conflict');
    };
    await transact([ik], (values, store) => { unchanged(values.get(ik)); store.put(journal, jk); });
    let mainWritten = false;
    try {
      await transact([ik], (values, store) => {
        unchanged(values.get(ik));
        if (before.mainText !== null) storage.setItem(mk + '.backup', before.mainText);
        if (before.island) store.put(before.island, ik + '.backup');
        // Never allow the island adapter to re-import a retained old legacy copy.
        if (before.legacy) store.put({ text: before.legacy }, ik + '.legacy-source');
        storage.setItem(mk, nextMain); mainWritten = true;
        store.put({ text: bundle.island ? JSON.stringify(bundle.island) : null, revision: (before.island?.revision || 0) + 1, writer }, ik);
        store.put(nextRecord, recordKey(accountId, slot));
        store.put({ ...journal, stage: 'completed' }, jk);
      });
    } catch (error) {
      if (mainWritten) { guard(); if (storage.getItem(mk) === nextMain) {
        if (before.mainText === null) storage.removeItem(mk); else storage.setItem(mk, before.mainText);
      } }
      throw error;
    }
    guard();
  }
  return { guard, readLocal, applyLocal, getRecord, putRecord, close };
}
