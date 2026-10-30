'use client';
import {useCallback,useSyncExternalStore} from 'react';
import {loadSave,type SaveSlot} from '@/modules/Save/storage';
import {speakingHealthSummary,speakingHealthStatus,type SpeakingHealthProgress as Growth,type SpeakingHealthSummary} from '@/modules/Save/speakingHealth';
import styles from './SpeakingHealthProgress.module.css';

function HealthSummary({summary,level}:{summary:SpeakingHealthSummary;level:number}){
 const status=speakingHealthStatus(summary,level);
 return <aside className={styles.panel} aria-label="Speaking health growth" data-speaking-health-points={status.points}>
  <div className={styles.title}><strong>Stronger hearts</strong><span>+{status.bonus} / 5 HP</span></div>
  <div className={styles.hearts} aria-hidden="true">{Array.from({length:5},(_,index)=><svg key={index} viewBox="0 0 32 30" data-earned={index<status.bonus}><path d="M16 26S3 18 3 10A7 7 0 0 1 16 6 7 7 0 0 1 29 10c0 8-13 16-13 16Z"/></svg>)}</div>
  <p role="status" aria-live="polite">{status.maxed?'All 5 extra hearts earned.':`${status.remainingAnswers} more new ${status.remainingAnswers===1?'answer':'answers'} for +1 max HP`}</p>
  <progress max={120} value={status.maxed?120:status.points%120} aria-label="Progress to your next extra heart"/>
 </aside>;
}
export function SpeakingHealthProgress({progress,level}:{progress?:Growth;level:number}){
 return <HealthSummary summary={speakingHealthSummary(progress)} level={level}/>;
}
const EMPTY=JSON.stringify({version:1,points:0});
export function SavedSpeakingHealthProgress({slot,level,preview=false}:{slot:SaveSlot;level:number;preview?:boolean}){
 const subscribe=useCallback((notify:()=>void)=>{
  if(preview)return()=>{};
  const storage=(event:StorageEvent)=>{if(event.key===`pokemon-adventure-save-v2-slot-${slot}`)notify();};
  window.addEventListener('storage',storage);window.addEventListener('game-speaking-health-change',notify);
  return()=>{window.removeEventListener('storage',storage);window.removeEventListener('game-speaking-health-change',notify);};
 },[slot,preview]);
 const snapshot=useCallback(()=>preview?EMPTY:JSON.stringify(speakingHealthSummary(loadSave(slot).cultivation.speakingHealth)),[slot,preview]);
 const raw=useSyncExternalStore(subscribe,snapshot,()=>EMPTY);
 return <HealthSummary summary={JSON.parse(raw) as SpeakingHealthSummary} level={level}/>;
}
