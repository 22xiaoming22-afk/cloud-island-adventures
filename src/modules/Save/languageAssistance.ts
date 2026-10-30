import {readSnapshot,writeSnapshot,type LocalStore} from './saveSafety';
const validSlot=(slot:unknown)=>['1','2','3','test'].includes(String(slot));
const validSave=(v:unknown)=>!!v&&typeof v==='object'&&!!(v as {settings?:unknown}).settings&&!!(v as {room?:unknown}).room&&!!(v as {cultivation?:unknown}).cultivation;
export function chineseAssistanceEnabled(slot:string,storage:LocalStore=localStorage){
 if(!validSlot(slot))return false;
 try{return JSON.parse(storage.getItem(`pokemon-adventure-save-v2-slot-${slot}`)||'null')?.settings?.chineseAssistance===true;}catch{return false;}
}
// Patch the latest snapshot, never a stale copy of the child's progress.
export function saveChineseAssistance(slot:string,enabled:boolean,storage:LocalStore=localStorage){
 if(!validSlot(slot)||typeof enabled!=='boolean')throw Error('Invalid language preference');
 const key=`pokemon-adventure-save-v2-slot-${slot}`,snapshot=readSnapshot(storage,key,validSave);
 if(!snapshot.raw)throw Error('Open this save slot first. Your progress is unchanged.');
 const save=JSON.parse(snapshot.raw);save.settings={...save.settings,chineseAssistance:enabled};
 writeSnapshot(storage,key,JSON.stringify(save),validSave);
 if(typeof window!=='undefined')window.dispatchEvent(new Event('game-language-preference'));
}
