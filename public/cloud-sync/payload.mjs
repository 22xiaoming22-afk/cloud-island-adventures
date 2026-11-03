// One privacy projection for manual backups, server validation and auto-sync.
export const MAX_BYTES=4_000_000;
export const validSlot=value=>Number.isInteger(value)&&value>=1&&value<=3;
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const mainFields=new Set(['player','adventureWallet','captures','settings','learning','missions','rescue','cultivation','reading','schoolCourse','grammarQuest','room','updatedAt','phraseAdventure']);
const privateField=/^(learner|recentUtterances|spokenWordStats|heardText|transcripts?|recordings?|rawAudio|audioData|email|password|apiKey|access_token|refresh_token)$/i;
function copy(value,depth=0){
 if(depth>32)throw Error('存檔層數過多。');
 if(value===null||typeof value==='boolean')return value;
 if(typeof value==='number'){if(!Number.isFinite(value))throw Error('存檔數值無效。');return value;}
 if(typeof value==='string'){if(value.length>10000)throw Error('存檔文字過長。');return value;}
 if(Array.isArray(value)){if(value.length>20000)throw Error('存檔資料過多。');return value.map(item=>copy(item,depth+1));}
 if(!object(value))throw Error('存檔格式無效。');
 const result={};for(const [key,item]of Object.entries(value)){
  if(['__proto__','constructor','prototype'].includes(key))throw Error('存檔欄位無效。');
  if(!privateField.test(key))result[key]=copy(item,depth+1);
 }return result;
}
export function mainBackup(raw,slot){
 if(!validSlot(slot)||!object(raw)||raw.format!=='local-adventure-slot'||raw.version!==1||String(raw.slot)!==String(slot)||!object(raw.save)||!Array.isArray(raw.save.captures))throw Error('請選擇同一 Slot 的房間／任務備份。');
 const save={};for(const [key,value]of Object.entries(raw.save))if(mainFields.has(key))save[key]=copy(value);
 for(const key of ['settings','missions','room'])if(!object(save[key]))throw Error('房間／任務備份不完整。');
 return {format:'local-adventure-slot',version:1,slot,savedAt:typeof raw.savedAt==='string'?raw.savedAt:new Date().toISOString(),save};
}
export function islandBackup(raw,slot){
 if(raw===null)return null;
 if(!validSlot(slot)||!object(raw)||raw.format!=='cloudhaven-private-preview'||raw.version!==1||!object(raw.world)||!object(raw.defense)||typeof raw.savedAt!=='string'||!Number.isFinite(Date.parse(raw.savedAt)))throw Error('空島備份格式無效。');
 const owners=[raw.slot,raw.world.backpack?.slot].filter(value=>value!==undefined&&value!==null);
 if(!owners.length||owners.some(value=>String(value)!==String(slot)))throw Error('空島備份屬於其他 Slot，未更動任何存檔。');
 if(!Array.isArray(raw.world.tiles)||!Array.isArray(raw.world.objects)||!object(raw.world.hero)||!object(raw.world.materials))throw Error('空島備份不完整。');
 return {...copy(raw),slot:String(slot)};
}
export function cloudBundle(main,island,slot,now=new Date()){
 if(!validSlot(slot))throw Error('只支援 Slot 1、2、3；Parent Test 不上傳。');
 const result={format:'skysprig-cloud-slot',version:1,slot,capturedAt:now.toISOString(),main:mainBackup(main,slot),island:islandBackup(island,slot)};
 if(new TextEncoder().encode(JSON.stringify(result)).length>MAX_BYTES)throw Error('存檔超過 4 MB，尚未上傳。');
 return result;
}
export function validateCloudBundle(raw){
 if(!object(raw)||raw.format!=='skysprig-cloud-slot'||raw.version!==1||!validSlot(raw.slot)||typeof raw.capturedAt!=='string'||!Number.isFinite(Date.parse(raw.capturedAt)))throw Error('雲端備份格式無效。');
 const clean=cloudBundle(raw.main,raw.island,raw.slot,new Date(raw.capturedAt));
 const stable=value=>Array.isArray(value)?value.map(stable):object(value)?Object.fromEntries(Object.keys(value).sort().map(key=>[key,stable(value[key])])):value;
 if(JSON.stringify(stable(clean))!==JSON.stringify(stable(raw)))throw Error('雲端備份含不支援的欄位，未上傳。');
 return clean;
}
