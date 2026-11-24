// A tab-local navigation preference, never authentication or a saved reward.
// Reading or forging the hint cannot unlock a server route or an audio session.
const KEY='skysprig-practice-mode-v1', EVENT='skysprig-practice-mode-change';
let islandAccount;
export function setIslandPracticeAccount(accountId){islandAccount=accountId;}
// Account-scoped UI state, never an authorization decision. Only legacy
// pages use the local save owner to choose a preference key.
function modeKey(win,accountId){const owner=accountId??islandAccount??win?.localStorage?.getItem('cloud-island-parent-device-owner-v1');return typeof owner==='string'&&/^[0-9a-f-]{36}$/i.test(owner)?KEY+':'+owner:KEY;}
export function practiceMode(allowed,win=globalThis.window,accountId){
 if(allowed!==true)return 'phrases';
 try{return win?.sessionStorage.getItem(modeKey(win,accountId))==='speaking'?'speaking':'phrases';}catch{return 'phrases';}
}
export function selectPracticeMode(mode,allowed,win=globalThis.window,accountId){
 if(!win||!['phrases','speaking'].includes(mode)||(mode==='speaking'&&allowed!==true))return false;
 try{const key=modeKey(win,accountId);if(mode==='phrases')win.sessionStorage.removeItem(key);else win.sessionStorage.setItem(key,mode);
  win.dispatchEvent(new Event(EVENT));return true;
 }catch{return false;}
}
export function subscribePracticeMode(listener){
 const win=globalThis.window;if(!win)return ()=>{};
 win.addEventListener(EVENT,listener);return ()=>win.removeEventListener(EVENT,listener);
}
