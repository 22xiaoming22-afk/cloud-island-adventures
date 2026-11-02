// A tab-local navigation preference, never authentication or a saved reward.
// Reading or forging the hint cannot unlock a server route or an audio session.
const KEY='skysprig-practice-mode-v1', EVENT='skysprig-practice-mode-change';
// Separate preferences even if both permitted people share a tab. The owner
// marker only namespaces UI state; it never determines 'allowed'.
function modeKey(win){const owner=win?.localStorage?.getItem('cloud-island-parent-device-owner-v1');return typeof owner==='string'&&/^[0-9a-f-]{36}$/i.test(owner)?KEY+':'+owner:KEY;}
export function practiceMode(allowed,win=globalThis.window){
 if(allowed!==true)return 'phrases';
 try{return win?.sessionStorage.getItem(modeKey(win))==='speaking'?'speaking':'phrases';}catch{return 'phrases';}
}
export function selectPracticeMode(mode,allowed,win=globalThis.window){
 if(!win||!['phrases','speaking'].includes(mode)||(mode==='speaking'&&allowed!==true))return false;
 try{const key=modeKey(win);if(mode==='phrases')win.sessionStorage.removeItem(key);else win.sessionStorage.setItem(key,mode);
  win.dispatchEvent(new Event(EVENT));return true;
 }catch{return false;}
}
export function subscribePracticeMode(listener){
 const win=globalThis.window;if(!win)return ()=>{};
 win.addEventListener(EVENT,listener);return ()=>win.removeEventListener(EVENT,listener);
}
