import {cloudBundle,validateCloudBundle,type CloudBundle} from './payload.mjs';
import {readParentSession,PARENT_AUTH_CHANGE_KEY} from '@/modules/ParentAccess/parentSession.mjs';
import {DEVICE_OWNER_KEY} from '@/modules/ParentAccess/devicePolicy.mjs';
const DB='cloudhaven-local-islands-v1',STORE='snapshots';
const mainKey=(slot:number)=>`pokemon-adventure-save-v2-slot-${slot}`;
const islandKey=(slot:number)=>`cloudhaven.private-preview.world.v1.slot-${slot}`;
function owned(accountId:string){if(localStorage.getItem(DEVICE_OWNER_KEY)!==accountId)throw Error('本機帳號歸屬已改變，未讀取或寫入存檔。');}
export async function verifyCloudAccount(accountId:string){
 const generation=localStorage.getItem(PARENT_AUTH_CHANGE_KEY);
 if((await readParentSession(fetch,accountId)).status!=='allowed')throw Error('登入已改變或無法確認，請重新登入。');
 if(localStorage.getItem(PARENT_AUTH_CHANGE_KEY)!==generation)throw Error('登入正在變更，請完成登入後重新整理。');
 owned(accountId);
}
function stableAccount(accountId:string){const generation=localStorage.getItem(PARENT_AUTH_CHANGE_KEY);return()=>{owned(accountId);if(localStorage.getItem(PARENT_AUTH_CHANGE_KEY)!==generation)throw Error('登入已變更，本次操作已停止。');};}
function database(create=false):Promise<IDBDatabase|null>{return new Promise((resolve,reject)=>{
 const request=indexedDB.open(DB,1);let absent=false,blocked=false;
 request.onupgradeneeded=()=>{if(!create){absent=true;request.transaction?.abort();}else request.result.createObjectStore(STORE);};
 request.onerror=()=>absent?resolve(null):reject(Error('無法讀取空島儲存空間。'));
 request.onblocked=()=>{blocked=true;reject(Error('請先關閉其他遊戲分頁，再試一次。'));};
 request.onsuccess=()=>{if(blocked)request.result.close();else resolve(request.result);};
});}
async function islandRecord(slot:number){
 const db=await database();if(!db)return null;
 try{return await new Promise<{text:string;revision:number}|null>((resolve,reject)=>{
  const tx=db.transaction(STORE,'readonly'),get=tx.objectStore(STORE).get(islandKey(slot));
  let result:null|{text:string;revision:number}=null;get.onsuccess=()=>{result=get.result??null;};tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(Error('空島讀取未完成。'));
 });}finally{db.close();}
}
export async function validateIslandForGame(island:CloudBundle['island']){
 if(!island)return;
 // Same-site authored game validation; no microphone or remote evaluation.
 // @ts-expect-error This authored ES module is served by the same-origin island server.
 const validator=await import(/* webpackIgnore: true */ '/island/persistence.mjs');
 validator.validateSaveSnapshot(JSON.stringify(island));
}
export async function readDeviceSlot(slot:number,accountId:string){
 if(slot!==1)throw Error("此帳號只有一份冒險進度。");
 const unchanged=stableAccount(accountId);
 await verifyCloudAccount(accountId);
 const raw=localStorage.getItem(mainKey(slot));if(!raw)throw Error('這個網址尚無此 Slot 的房間進度。請選擇舊遊戲匯出的備份。');
 const island=await islandRecord(slot),legacy=localStorage.getItem(islandKey(slot));
 unchanged();
 if(localStorage.getItem(mainKey(slot))!==raw)throw Error('進度剛被其他分頁更新，請關閉遊戲後重試。');
 const text=island?island.text:legacy;
 const result=cloudBundle({format:'local-adventure-slot',version:1,slot,savedAt:new Date().toISOString(),save:JSON.parse(raw)},text?JSON.parse(text):null,slot);
 await validateIslandForGame(result.island);unchanged();return result;
}
export async function restoreEmptyDevice(raw:unknown,accountId:string){
 const bundle=validateCloudBundle(raw),slot=bundle.slot;
 if(slot!==1)throw Error("不同存檔不能載入此帳號。");
 const unchanged=stableAccount(accountId);
 await verifyCloudAccount(accountId);await validateIslandForGame(bundle.island);
 const key=mainKey(slot),island=islandKey(slot);
 // Existing local saves/backups are never overwritten by cloud restore.
 const ensureEmpty=()=>{unchanged();if([key,key+'.backup',island,island+'.backup'].some(k=>localStorage.getItem(k)!==null)||(slot===1&&localStorage.getItem('pokemon-adventure-save-v1')!==null))throw Error('這台裝置的 Slot 已有進度或備份。為避免覆蓋，請使用空白的瀏覽器設定檔，或先下載雲端備份後透過原有匯入流程處理。');};
 ensureEmpty();
 const db=await database(true);if(!db)throw Error('無法建立空島儲存空間。');
 const journalKey=`skysprig-cloud-restore-journal-${slot}`,text=JSON.stringify(bundle.main.save);
 // Recovery copy is local only and survives a crash between the two stores.
 let mainWritten=false;
 try{
  ensureEmpty();localStorage.setItem(journalKey,JSON.stringify({accountId,bundle,stage:'prepared'}));
  await new Promise<void>((resolve,reject)=>{
   const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE),keys=[island,island+'.backup',island+'.migration-backup'];
   let left=keys.length,cause:unknown;
   for(const k of keys){const get=store.get(k);get.onsuccess=()=>{
    if(get.result!==undefined){cause=Error('這台裝置已有空島存檔／備份，不會覆蓋。');tx.abort();return;}
    if(--left===0){try{
     ensureEmpty();localStorage.setItem(key,text);mainWritten=true;
     if(bundle.island)store.put({text:JSON.stringify(bundle.island),revision:1,writer:'cloud-restore'},island);
    }catch(error){cause=error;tx.abort();}}
   };}
   tx.oncomplete=()=>resolve();tx.onabort=()=>reject(cause||Error('還原未完成。恢復副本仍保留在這台裝置。'));
  });
  try{localStorage.setItem(journalKey,JSON.stringify({accountId,bundle,stage:'completed'}));}catch{/* Both saves already committed; the prepared recovery copy remains. */}
 }catch(error){if(mainWritten&&localStorage.getItem(key)===text)localStorage.removeItem(key);throw error;}
 finally{db.close();}
}
export function downloadBackup(value:unknown,filename:string){
 const url=URL.createObjectURL(new Blob([JSON.stringify(value)],{type:'application/json'})),link=document.createElement('a');
 link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
