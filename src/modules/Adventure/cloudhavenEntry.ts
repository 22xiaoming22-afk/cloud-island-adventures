import {isAccountGame} from '@/modules/Save/accountGame';
import {validCloudhavenSlot} from './cloudhavenBackpack';
import type {SaveSlot} from '@/modules/Save/storage';

export type EntrySlot={slot:string;state:'ready'|'empty'|'damaged'|'unavailable'};
export function entrySaveSlot(slot:string):SaveSlot {
 if(!validCloudhavenSlot(slot)||(isAccountGame()&&slot!=='1'))throw Error('Invalid save slot');
 return slot==='test'?'test':Number(slot) as 1|2|3;
}
// Summaries deliberately exclude transcripts, learning estimates and inventory.
// Opening or choosing a card performs no writes and never defaults damaged
// data to a new game. Even malformed legacy data remains visible as Needs help.
export function cloudhavenEntrySlots(storage:Pick<Storage,'getItem'>):EntrySlot[]{
 return (isAccountGame()?['1']:['1','2','3','test']).map(slot=>{
  try{
   const key=`pokemon-adventure-save-v2-slot-${slot}`;
   const raw=storage.getItem(key)??storage.getItem(key+'.backup')??(slot==='1'?storage.getItem('pokemon-adventure-save-v1'):null);
   if(raw===null)return{slot,state:'empty'};
   const save=JSON.parse(raw);
   const hasRoom=save&&save.room&&typeof save.room==='object'&&!Array.isArray(save.room);
   const legacy=save&&save.room===undefined&&Array.isArray(save.captures);
   return{slot,state:hasRoom||legacy?'ready':'damaged'};
  }catch(error){return{slot,state:error instanceof SyntaxError?'damaged':'unavailable'};}
 });
}
