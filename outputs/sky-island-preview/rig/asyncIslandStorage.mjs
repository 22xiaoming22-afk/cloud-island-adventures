import {SAVE_KEY,BACKUP_KEY,validateSaveSnapshot,readSave} from '../persistence.mjs';
import {normalizeBackpack} from '../equipment.mjs';

export const ISLAND_DATABASE='cloudhaven-local-islands-v1';
const STORE='snapshots';
const failure='Could not save on this device. Keep this page open and export a backup.';
export function openSnapshotDatabase(factory=globalThis.indexedDB,name=ISLAND_DATABASE){
 return new Promise((resolve,reject)=>{
  if(!factory){reject(Error('Local asynchronous storage is unavailable.'));return;}
  const request=factory.open(name,1);let settled=false;
  request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE);};
  request.onerror=()=>{settled=true;reject(request.error||Error(failure));};
  request.onblocked=()=>{settled=true;reject(Error('Close older island tabs, then reload. Your old saves are unchanged.'));};
  request.onsuccess=()=>{
   const db=request.result;if(settled){db.close();return;}db.onversionchange=()=>db.close();
   resolve({close:()=>db.close(),transact(keys,change){return new Promise((done,fail)=>{
    let tx,result,cause;try{tx=db.transaction(STORE,change?'readwrite':'readonly');}catch(error){fail(error);return;}
    const store=tx.objectStore(STORE),values=new Map();let left=keys.length;
    const apply=()=>{try{if(change){const next=change(values);result=next.result;for(const[key,value]of next.entries||[])store.put(value,key);}else result=values;}catch(error){cause=error;tx.abort();}};
    tx.oncomplete=()=>done(result);tx.onabort=()=>fail(cause||tx.error||Error(failure));tx.onerror=()=>{};
    if(!left)apply();
    for(const key of keys){const get=store.get(key);get.onsuccess=()=>{values.set(key,get.result);if(!--left)apply();};}
   });}});
  };
 });
}
function valid(text,key){try{const data=validateSaveSnapshot(text),slot=/\.slot-(1|2|3|test)$/.exec(key)?.[1];if(data.world.backpack)normalizeBackpack(data.world.backpack);if(slot){const owners=[data.slot,data.world.backpack?.slot].filter(v=>v!==undefined&&v!==null);if(owners.some(v=>String(v)!==slot))return false;}return data;}catch{return false;}}
const stamp=text=>Date.parse(JSON.parse(text).savedAt);
export function retimeIslandSnapshot(snapshot,now=new Date()){
 const prefix='{"format":"cloudhaven-private-preview","version":1,"savedAt":"1970-01-01T00:00:00.000Z"';
 return snapshot.startsWith(prefix)?prefix.replace('1970-01-01T00:00:00.000Z',now.toISOString())+snapshot.slice(prefix.length):snapshot;
}

// Only the explicitly selected island is copied. The legacy localStorage keys
// are read once on entry and never overwritten/removed by this adapter.
export async function openIslandStore({key,legacy,database,channelFactory=name=>typeof BroadcastChannel==='function'?new BroadcastChannel(name):null,onConflict=()=>{}}){
 if(key!==SAVE_KEY&&!['1','2','3','test'].some(slot=>key===SAVE_KEY+'.slot-'+slot))throw Error('Invalid island storage key.');
 const db=database||await openSnapshotDatabase(),backupKey=key+'.backup',migrationKey=key+'.migration-backup',legacySeenKey=key+'.legacy-source',lakeKey=key+'.lake-cleanup-backup';
 let legacyPrimary=null,legacyBackup=null,legacyLake=null;
 try{legacyPrimary=legacy?.getItem(SAVE_KEY);legacyBackup=legacy?.getItem(BACKUP_KEY);legacyLake=legacy?.getItem(lakeKey);}catch{/* An existing IDB island remains playable when legacy storage is denied. */}
 await db.transact([key,backupKey,migrationKey,legacySeenKey,lakeKey],values=>{
  const entries=[],current=values.get(key),old=valid(current?.text,key),incoming=valid(legacyPrimary,key);
  const seen=legacyPrimary===values.get(legacySeenKey)?.text||legacyPrimary===values.get(migrationKey)?.primary;
  if((legacyPrimary||legacyBackup)&&!values.get(migrationKey))entries.push([migrationKey,{primary:legacyPrimary,backup:legacyBackup,copiedAt:new Date().toISOString()}]);
  // Old-version tabs may have written a newer legacy snapshot. Keep both and
  // adopt it only when it is valid, same-slot and strictly newer.
  if(!current||(!seen&&incoming&&old&&stamp(legacyPrimary)>stamp(current.text))){
   if(current&&old)entries.push([backupKey,{text:current.text}]);
   else if(legacyBackup&&!values.get(backupKey))entries.push([backupKey,{text:legacyBackup}]);
   if(legacyPrimary)entries.push([key,{text:legacyPrimary,revision:(current?.revision||0)+1}]);
  }
  // Remember exact source content, not just a wall-clock time. A device clock
  // correction must never repeatedly import the retained legacy copy.
  if(legacyPrimary&&(!seen||!values.get(legacySeenKey)))entries.push([legacySeenKey,{text:legacyPrimary}]);
  if(legacyLake&&!values.get(lakeKey))entries.push([lakeKey,{text:legacyLake}]);
  return{entries};
 });
 const values=await db.transact([key,backupKey,migrationKey,lakeKey]);
 let primary=values.get(key),backup=values.get(backupKey),revision=primary?.revision||0,closed=false,tail=Promise.resolve(),pending=0;
 const memory={getItem:k=>k===SAVE_KEY?primary?.text??null:k===BACKUP_KEY?backup?.text??null:k===lakeKey?values.get(lakeKey)?.text??null:null};
 const channel=channelFactory(ISLAND_DATABASE),writer=globalThis.crypto?.randomUUID?.()||Math.random().toString(36);
 if(channel)channel.onmessage=e=>{if(e.data?.key===key&&e.data.writer!==writer&&e.data.revision!==revision)onConflict();};
 const enqueue=work=>{pending++;const result=tail.then(work);tail=result.catch(()=>{});return result.finally(()=>pending--);};
 return{
  memory,key,get pending(){return pending;},read(){
   // Reject a foreign slot even if it has a syntactically valid world.
   if(primary?.text&&!valid(primary.text,key)){if(valid(backup?.text,key))return{...readSave({getItem:k=>k===SAVE_KEY?backup.text:null}),status:'recovered'};return{status:'damaged',error:'This island could not be read. Its original copy has been kept.'};}
   if(!primary?.text&&backup?.text){if(valid(backup.text,key))return{...readSave({getItem:k=>k===SAVE_KEY?backup.text:null}),status:'recovered'};return{status:'damaged',error:'The previous backup has been kept. Import a valid backup to continue.'};}
   return readSave(memory);
  },
  write(snapshot,{archiveText=null,backupText=null,now=new Date()}={}){
   const text=retimeIslandSnapshot(snapshot,now);
   return enqueue(async()=>{try{
    if(closed)throw Error(failure);const data=valid(text,key);if(!data)throw Error('This save is invalid. Your previous island is unchanged.');
    if(archiveText&&!valid(archiveText,key)||backupText&&!valid(backupText,key))throw Error('Invalid recovery copy.');
    const next=await db.transact([key,backupKey,lakeKey],records=>{
     const previous=records.get(key);if((previous?.revision||0)!==revision){const error=Error('This island changed in another tab. Reload or export this copy.');error.code='conflict';throw error;}
     const record={text,revision:revision+1,writer},good=backupText||(valid(previous?.text,key)?previous.text:null),entries=[[key,record]];
     if(good)entries.push([backupKey,{text:good}]);if(archiveText)entries.push([lakeKey,{text:archiveText}]);
     return{entries,result:{record,good}};
    });
    // Transaction completion (not request success) is the durability boundary.
    primary=next.record;revision=primary.revision;if(next.good)backup={text:next.good};if(archiveText)values.set(lakeKey,{text:archiveText});
    try{channel?.postMessage({key,revision,writer});if(/\.slot-[123]$/.test(key))globalThis.window?.dispatchEvent(new Event('skysprig-local-save'));}catch{/* A notification failure must not undo a completed transaction. */}return{ok:true,savedAt:data.savedAt};
   }catch(error){if(error.code==='conflict')onConflict();return{ok:false,error:error.message||failure};}});
  },
  lakeBackup(){return values.get(lakeKey)?.text??null;},
  migrationBackup(){const original=values.get(migrationKey);return valid(original?.primary,key)?original.primary:valid(original?.backup,key)?original.backup:null;},
  flush:()=>tail,
  async close(){await tail;closed=true;channel?.close();db.close();}
 };
}
