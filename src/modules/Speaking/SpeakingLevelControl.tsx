"use client";
import {SPEAKING_LEVELS,speakingLevelLabel,normalizeSpeakingLevel,type SpeakingLevel} from './speakingLevels';
import {ENGLISH_PARENT_LEVELS,type ParentLanguage} from '@/modules/UI/parentLanguage';
export function SpeakingLevelControl({value,onChange,language='zh-Hant'}:{value:unknown;onChange:(level:SpeakingLevel)=>void;language?:ParentLanguage}){
 const level=normalizeSpeakingLevel(value),english=language==='en';
 const index=SPEAKING_LEVELS.findIndex(item=>item.level===level);
 return <section className="speaking-level-setting" style={{padding:'20px 0',borderBottom:'1px solid #cbd7c8'}}>
  <label htmlFor="shared-speaking-level"><strong>{english?'Speaking level · Sky Palace + Cloudhaven':'口說難度 · Sky Palace ＋ Cloudhaven'}</strong></label>
  <p>{english?'Shared by the same save slot. Each world keeps its own progress and rewards. Beginner help does not change the level.':'同一個 Slot 共用；任務進度與獎勵仍各自保留。零基礎輔助不會改變難度。'}</p>
  <select id="shared-speaking-level" value={level} onChange={event=>onChange(normalizeSpeakingLevel(Number(event.target.value)))} style={{maxWidth:'100%',padding:12,fontSize:18}}>
   {SPEAKING_LEVELS.map((item,i)=><option key={item.level} value={item.level}>Level {speakingLevelLabel(item.level)} · {english?ENGLISH_PARENT_LEVELS[i].label:item.label}</option>)}
  </select><p role="status">{english?ENGLISH_PARENT_LEVELS[index].detail:SPEAKING_LEVELS[index].detail}</p>
  <small>{english?'This is game difficulty, not a U.S. grade or vocabulary assessment. Correct answers do not automatically raise it. Communicating the meaning is enough.':'這是遊戲難度，不代表美國年級或已掌握的單字量。不會因連續答對自動升級；說得懂意思即可。'}</small>
 </section>;
}
