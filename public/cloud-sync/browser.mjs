import { createSynchronizer } from './engine.mjs';
import { openSyncLocal } from './local.mjs';
import { validateCloudBundle } from './payload.mjs';
import { AUTH_CHANGE_KEY, DEVICE_OWNER_KEY, SYNC_POLICY, SYNC_INTERVAL_MS, syncPreferenceKey, playLock } from './policy.mjs';
import {readProgressMode} from './authority.mjs';

const error = code => Object.assign(Error(code), { code });
function download(value, name) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value)], { type: 'application/json' }));
  const link = document.createElement('a'); link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function surface() {
  const dialog = document.createElement('dialog'); dialog.lang = 'zh-Hant'; dialog.setAttribute('aria-label', '雲端存檔');
  dialog.style.cssText = 'background:#17191b;color:#f4f0e7;border:1px solid #a99667;border-radius:22px;padding:28px;max-width:min(640px,90vw);max-height:85dvh;overflow:auto;font:500 20px/1.65 Inter,"Noto Sans TC",sans-serif;z-index:2147483646';
  const title = document.createElement('h1'); title.style.cssText = 'font:700 28px/1.35 Inter,"Noto Sans TC",sans-serif;margin:0 0 18px';
  const note = document.createElement('p'); note.setAttribute('role', 'status'); note.style.whiteSpace = 'pre-line';
  const actions = document.createElement('div'); actions.style.cssText = 'display:flex;gap:12px;flex-wrap:wrap';
  dialog.append(title, note, actions); document.body.append(dialog);
  const badge = document.createElement('button'); badge.type = 'button'; badge.setAttribute('aria-label', 'Cloud save settings');
  badge.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:100010;font:600 18px/1.4 Inter,"Noto Sans TC",sans-serif;color:#f4f0e7;background:#222528;border:1px solid #a99667;border-radius:14px;padding:12px 18px;min-height:48px;box-shadow:0 4px 18px #0005';
  badge.textContent = 'Checking cloud save…'; document.body.append(badge);
  const block = event => {
    if (!dialog.open) return;
    if (dialog.contains(event.target)) { if (/^key/.test(event.type)) event.stopImmediatePropagation(); return; }
    event.preventDefault(); event.stopImmediatePropagation();
  };
  const events = ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'click', 'touchstart', 'wheel'];
  for (const kind of events) window.addEventListener(kind, block, { capture: true, passive: false });
  dialog.addEventListener('cancel', event => event.preventDefault());
  function close() { if (dialog.open) dialog.close(); document.documentElement.dataset.cloudSyncPaused = 'false'; }
  function show(heading, text, buttons = []) {
    title.textContent = heading; note.textContent = text; actions.replaceChildren();
    for (const [label, work] of buttons) {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = label;
      button.style.cssText = 'font:inherit;min-height:52px;padding:12px 20px;color:#fff;background:#343a40;border:1px solid #a99667;border-radius:12px;cursor:pointer';
      button.onclick = async () => { button.disabled = true; try { await work(); } finally { button.disabled = false; } }; actions.append(button);
    }
    document.documentElement.dataset.cloudSyncPaused = 'true';
    if (!dialog.open) dialog.showModal();
  }
  return { badge, show, close, destroy() { close(); dialog.remove(); badge.remove(); for (const kind of events) window.removeEventListener(kind, block, { capture: true }); } };
}

/** Called only after verified parent + device ownership, before game mounts. */
export async function mountCloudSync({ accountId, signal } = {}) {
  if(await readProgressMode(accountId,fetch,signal)==='preserved')return {destroy(){}};
  const generation = localStorage.getItem(AUTH_CHANGE_KEY), preference = syncPreferenceKey(accountId);
  const ui = surface(); let stopped = false, timer, retryTimer, releaseLock, local, engine, ready = false, working = false;
  let dirty = false, changes = 0, runGeneration = 0, lastRun = 0, lastState = 'checking', authorityChecked=false;
  let resolveReady;
  const whenReady = new Promise(resolve => { resolveReady = resolve; });
  const guard = () => {
    if (stopped || signal?.aborted) throw error('stopped');
    if (localStorage.getItem(DEVICE_OWNER_KEY) !== accountId || localStorage.getItem(AUTH_CHANGE_KEY) !== generation) throw error('ownership');
  };
  const syncGuard = () => { guard(); if (localStorage.getItem(preference) !== SYNC_POLICY) throw error('stopped'); };
  const destroy = () => {
    if (stopped) return; stopped = true; clearInterval(timer); clearTimeout(retryTimer); engine?.stop();
    local?.close(); releaseLock?.(); ui.destroy();
    window.removeEventListener('online', resume); window.removeEventListener('focus', resume);
    window.removeEventListener('pagehide', pagehide); window.removeEventListener('storage', storage);
    window.removeEventListener('skysprig-local-save', changed); window.removeEventListener('beforeunload', beforeUnload);
    document.removeEventListener('visibilitychange', visibility); signal?.removeEventListener('abort', destroy);
    resolveReady(null);
  };
  if (signal?.aborted) { destroy(); return null; }
  signal?.addEventListener('abort', destroy, { once: true });
  const handle = { destroy };
  const allow = () => { guard(); ready = true; ui.close(); resolveReady(handle); };
  async function call(path, options = {}) {
    guard();
    const response = await fetch(path, { ...options, credentials: 'same-origin', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(20000) });
    guard(); const value = await response.json();
    if (!response.ok) throw error(value.error || 'unavailable');
    if (value.accountId !== accountId) throw error('account_changed');
    return value.data;
  }
  async function verify() {
    guard();
    const response = await fetch('/parents/session', { credentials: 'same-origin', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000) });
    const result = response.ok ? await response.json() : null;
    guard(); if (!result?.active || result.userId !== accountId || !result.authenticated) throw error('access_required');
    await verifyLegacyAuthority();
  }
  async function verifyLegacyAuthority(){
    const mode=await readProgressMode(accountId,fetch,signal);guard();
    if(mode==='online'||mode==='world')throw error('online_authority');
    if(mode==='preserved')throw error('preserved_account');
    authorityChecked=true;
  }
  function authorityBlocked(){
    authorityChecked=false;engine?.stop();clearInterval(timer);
    ui.badge.textContent='Server progress only';
    ui.show('這個帳號已改用伺服器進度','空島的伺服器戰鬥與建造交易仍在接入中。此頁不載入舊本機存檔，也不會把舊快照覆蓋到雲端。請先返回房間或情境練習。',[['返回遊戲主選單',()=>location.assign('/play')]]);
  }
  function status(value) {
    if (stopped) return;
    if (value.status === 'saved') {
      dirty = changes !== runGeneration;
      if (dirty) value = { status: 'pending' };
    }
    lastState = value.status;
    const names = { checking: 'Saving to cloud…', saved: 'Cloud saved', pending: 'Saved here · cloud soon', offline: 'Saved here · waiting for internet', limited: 'Saved here · cloud limit reached', conflict: 'Save needs a grown-up', 'remote-newer': 'Newer cloud save found', 'account-blocked': 'Sign in to save', 'local-damaged': 'Save needs help' };
    ui.badge.textContent = names[value.status] || 'Cloud save';
    if (value.status === 'checking') return;
    if (value.status === 'conflict') {
      if (ready) return ui.show('兩台裝置都有新進度', '兩份進度都已保留，沒有自動覆蓋。請重新載入，由家長選擇要繼續的一份。', [['檢查兩份進度', () => location.reload()]]);
      const item = value.conflict;
      const buttons = [];
      if (item.local) buttons.push(['下載本機這份備份', () => download(item.local, `skysprig-local-slot-${item.slot}.json`)]);
      if (item.remote) buttons.push(['下載雲端這份備份', () => download(item.remote, `skysprig-cloud-slot-${item.slot}.json`)]);
      for (const [label, choice, available] of [['繼續使用本機這份', 'local', item.local], ['載入雲端這份', 'cloud', item.remote]]) if (available) buttons.push([label, () => {
        ui.show('確認要繼續的進度', `Slot ${item.slot}：${choice === 'local' ? '以本機進度建立下一個雲端版本' : '載入雲端版本 ' + item.revision}。另一份會保留在這台裝置的復原副本；建議先下載兩份備份。`, [
          ['返回比較', () => status(value)], ['確認使用這份', async () => { try { await engine.resolve(item.slot, choice); await run(true); } catch { await run(true); } }]
        ]);
      }]);
      const summary = bundle => bundle ? `夥伴 ${bundle.main.save.captures.length} 位／空島地板 ${bundle.island?.world?.tiles?.length || 0} 塊` : '沒有進度';
      ui.show(`Slot ${item.slot} 有不同的進度`, `本機：${summary(item.local)}\n雲端版本 ${item.revision}：${summary(item.remote)}\n我們不會用時間戳猜哪一份比較新，也不會合併金幣或裝備。請家長下載備份後選擇；兩份都會保留。`, buttons); return;
    }
    if (value.status === 'remote-newer') return ui.show('另一台裝置更新了進度', '本機進度仍保留。重新載入後會重新比對版本，不會直接蓋掉任何一份。', [['重新檢查進度', () => location.reload()]]);
    if (['account-blocked', 'local-damaged'].includes(value.status)) return ui.show('進度暫時不能同步', value.status === 'account-blocked' ? '登入帳號已改變或需要重新驗證。未讀取其他帳號的進度。' : '本機備份或儲存空間需要確認，原始資料沒有被重設。請到家長備份頁檢查。', [['家長備份頁', () => location.assign('/parents/cloud-save')], ['重新檢查', () => location.reload()]]);
    if (!ready && ['offline', 'limited'].includes(value.status)) {
      ui.show('尚未確認最新雲端進度', '目前無法完成雲端檢查。本機進度與待傳送副本仍保留；請恢復連線再試，不會建立空白進度取代雲端。', [['重試', () => run(true)], ['帳號與備份', () => location.assign('/parents/cloud-save')]]); return;
    }
  }
  async function run(initial = false, flush = false) {
    if (working || stopped || !engine) return;
    working = true;
    runGeneration = changes; lastRun = Date.now();
    try {
      await verify();
      const result = await engine.sync({ initial, flush });
      if (initial && result.checked && ['saved', 'pending', 'limited'].includes(result.status)) allow();
    } catch (failure) { if(failure.code==='online_authority')authorityBlocked();else status({ status: ['ownership', 'access_required'].includes(failure.code) ? 'account-blocked' : 'offline' }); }
    finally { working = false; }
  }
  async function start() {
    guard(); ui.show('正在比對雲端存檔', '確認 帳號進度 後才會開始遊戲。原有進度不會被空白檔取代。');
    try {
      await verifyLegacyAuthority();
      if (!local) {
        const { validateSaveSnapshot } = await import('/island/persistence.mjs'); guard();
        local = await openSyncLocal(accountId, { assertActive: syncGuard, validateIsland: raw => validateSaveSnapshot(JSON.stringify(raw)) });
        try { syncGuard(); } catch (failure) { local.close(); throw failure; }
        engine = createSynchronizer({ ...local, guard: syncGuard, now: () => Date.now(), uuid: () => crypto.randomUUID(), onState: status,
          list: async () => (await call('/api/cloud-save')).slots,
          download: async (slot, revision) => { const row = await call(`/api/cloud-save?slot=${slot}&revision=${revision}`); if (!row) return null; const payload = validateCloudBundle(row.payload); if (payload.slot !== slot || row.revision !== revision) throw error('unavailable'); return payload; },
          upload: (slot, pending) => call('/api/cloud-save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accountId, slot, revision: pending.revision, requestId: pending.requestId, policy: SYNC_POLICY, payload: pending.payload }) })
        });
      }
      await run(true);
      clearInterval(timer); timer = setInterval(() => { if (!document.hidden) void run(!ready); }, SYNC_INTERVAL_MS);
    } catch(failure) { if(failure.code==='online_authority')authorityBlocked();else status({ status: 'local-damaged' }); }
  }
  async function recoveryBackups() {
    const buttons = [];
    try {
      syncGuard();
      for (const slot of [1]) {
        const record = await local.getRecord(slot); syncGuard();
        for (const [index, saved] of (record?.history || []).entries()) {
          if (saved.local) buttons.push([`Slot ${slot} 復原 ${index + 1}：本機`, () => download(saved.local, `skysprig-recovery-${slot}-${index + 1}-local.json`)]);
          if (saved.remote) buttons.push([`Slot ${slot} 復原 ${index + 1}：雲端版本 ${saved.revision}`, () => download(saved.remote, `skysprig-recovery-${slot}-${index + 1}-cloud.json`)]);
        }
      }
      ui.show('衝突復原備份', buttons.length ? '以下是這台裝置保留的最近三次衝突副本。下載不會更動現在的進度；如要還原，請到家長備份頁匯入所選的檔案。' : '這台裝置目前沒有衝突復原副本。雲端最近三個版本仍可從家長備份頁下載。', [...buttons, ['返回設定', settings]]);
    } catch { status({ status: 'local-damaged' }); }
  }
  function settings() {
    ui.show('自動雲端存檔', '啟用後，這份進度的房間、裝備、任務、空島進度與人物暱稱會自動儲存至這個帳號的東京資料庫；有變更時約每 2 分鐘同步，重新進入時先載入最新版本。錄音、逐字稿及完整口說歷程不會上傳。雲端每日最多 100 次，保留最近 3 版；達限制時本機仍保存並顯示提醒。', [
      ['啟用自動雲端存檔', async () => { guard(); localStorage.setItem(preference, SYNC_POLICY); if (ready) location.reload(); else await start(); }],
      ['只在這台裝置保存', () => { guard(); localStorage.setItem(preference, 'local'); engine?.stop(); clearInterval(timer); ui.badge.textContent = 'Saved on this device'; if (!ready) allow(); else location.reload(); }],
      ...(ready && engine ? [['現在同步', async () => { ui.close(); await run(false, true); }], ['下載衝突復原備份', recoveryBackups]] : []),
      ...(ready ? [['返回遊戲', () => ui.close()]] : [])
    ]);
  }
  function resume() { if (localStorage.getItem(preference) !== SYNC_POLICY) return; clearTimeout(retryTimer); retryTimer = setTimeout(() => void run(!ready), 1000); }
  function visibility() { if (document.hidden) { if (ready) void run(false, true); } else resume(); }
  function pagehide(event) { destroy(); if (event.persisted) window.addEventListener('pageshow', () => location.reload(), { once: true }); }
  function beforeUnload(event) { if (dirty && localStorage.getItem(preference) === SYNC_POLICY) { event.preventDefault(); event.returnValue = ''; } }
  function changed() {
    if (!ready || localStorage.getItem(preference) !== SYNC_POLICY) return;
    dirty = true; changes++;
    if (['conflict', 'remote-newer', 'account-blocked', 'local-damaged'].includes(lastState)) return;
    ui.badge.textContent = 'Saved here · cloud soon';
    clearTimeout(retryTimer);
    retryTimer = setTimeout(() => void run(), Math.max(1500, lastRun + SYNC_INTERVAL_MS - Date.now()));
  }
  function storage(event) {
    if (event.key === AUTH_CHANGE_KEY || event.key === DEVICE_OWNER_KEY || event.key === null) {
      engine?.stop(); clearInterval(timer); status({ status: 'account-blocked' });
    } else if (event.key === preference) { engine?.stop(); clearInterval(timer); ui.show('同步設定已改變', '請重新載入，避免沿用其他分頁的舊設定。', [['重新載入', () => location.reload()]]); }
    else if (/^pokemon-adventure-save-v2-slot-1$/.test(event.key || '')) changed();
  }
  window.addEventListener('online', resume); window.addEventListener('focus', resume);
  window.addEventListener('pagehide', pagehide); window.addEventListener('storage', storage);
  window.addEventListener('skysprig-local-save', changed); window.addEventListener('beforeunload', beforeUnload);
  document.addEventListener('visibilitychange', visibility); ui.badge.onclick = ()=>{if(authorityChecked)settings();};
  try{await verifyLegacyAuthority();}catch(failure){
    if(failure.code==='online_authority')authorityBlocked();
    else ui.show('無法確認帳號的存檔方式','為避免載入過期進度，目前不讀取本機存檔。請恢復連線後重試。',[['重新確認',()=>location.reload()]]);
    return whenReady;
  }
  if (!navigator.locks) {
    ui.show('此瀏覽器尚無法安全同步', '請使用最新版 Chrome、Edge 或 Safari。原有進度仍保留，沒有上傳或覆蓋。', [['家長備份頁', () => location.assign('/parents/cloud-save')]]); return whenReady;
  }
  // One primary game per browser profile. Helper mission windows do not own
  // this lock; they write into the active primary game's next snapshot.
  void navigator.locks.request(playLock(accountId), { ifAvailable: true }, async lock => {
    if (!lock) { ui.show('另一個遊戲分頁仍開著', '請先關閉另一個房間或空島分頁，再重試。這能避免兩個畫面同時寫入同一份本機進度。', [['重新檢查', () => location.reload()]]); return; }
    const released = new Promise(resolve => { releaseLock = resolve; });
    if (stopped) { releaseLock(); return; }
    try {
      if (new URLSearchParams(location.search).get('cloud-sync') === 'settings' || localStorage.getItem(preference) === null) settings();
      else if (localStorage.getItem(preference) === SYNC_POLICY) await start();
      else { ui.badge.textContent = 'Saved on this device'; allow(); }
    } catch { status({ status: 'account-blocked' }); }
    await released;
  }).catch(() => { if (!stopped) status({ status: 'local-damaged' }); });
  return whenReady;
}
