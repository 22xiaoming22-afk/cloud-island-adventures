import {isSpeakingLevel,legacySpeakingLevel,type SpeakingLevel} from '@/modules/Speaking/speakingLevels';
import {readSnapshot,writeSnapshot,type LocalStore} from './saveSafety';
const validSlot=(slot:unknown)=>['1','2','3','test'].includes(String(slot));
const validSave=(value:unknown)=>!!value&&typeof value==='object'&&!!(value as {settings?:unknown}).settings&&!!(value as {room?:unknown}).room&&!!(value as {cultivation?:unknown}).cultivation;
// Change only this preference in the latest snapshot. No stale React world or
// learning data is copied back, and the ordinary recoverable backup is retained.
export function saveSpeakingPreference(slot:string,level:SpeakingLevel,storage:LocalStore=localStorage,initializeOnly=false){
 if(!validSlot(slot)||!isSpeakingLevel(level))throw Error('Invalid speaking level');
 const key=`pokemon-adventure-save-v2-slot-${slot}`,snapshot=readSnapshot(storage,key,validSave);
 if(!snapshot.raw)throw Error('Open this save slot first. Your progress is unchanged.');
 const save=JSON.parse(snapshot.raw);
 if(initializeOnly&&isSpeakingLevel(save.settings.speakingLevel))return save.settings.speakingLevel as SpeakingLevel;
 // A newly created island must not lower an existing main save merely because
 // the old Sky Palace UI never persisted its default Grade 1 selection.
 const next=initializeOnly&&level===1&&typeof save.updatedAt==='string'?legacySpeakingLevel(1):level;
 if(save.settings.speakingLevel!==next){save.settings={...save.settings,speakingLevel:next};writeSnapshot(storage,key,JSON.stringify(save),validSave);}
 return next;
}
