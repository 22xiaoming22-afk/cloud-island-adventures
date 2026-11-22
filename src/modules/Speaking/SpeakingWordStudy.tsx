'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import Image from 'next/image';
import {levelOneReviewWord} from '../Cultivation/questionRevisions';
import {loadSave,type SaveSlot} from '../Save/storage';
import {noteTrailPreview,trailExposure} from '../PhraseAdventure/trailExposure';
import {speakingStudyPictures} from '../PhraseAdventure/speakingStudyPictures.mjs';
import {loadFixedSpeech,playFixedSpeech} from './fixedSpeech';
const manifest='/assets/cultivation/speech-mini-v1/manifest.json';
export function SpeakingWordStudy({turnId,slot,trailScope,phraseProgress,preview=false,children}:{turnId:string;slot:SaveSlot;trailScope?:string;phraseProgress?:unknown;preview?:boolean;children:ReactNode}){
 const label=levelOneReviewWord(turnId);
 if(!label||preview)return children;
 return <Study key={slot+':'+turnId} word={label.toLowerCase()} label={label} slot={slot} trailScope={trailScope} phraseProgress={phraseProgress}>{children}</Study>;
}
function Study({word,label,slot,trailScope,phraseProgress,children}:{word:string;label:string;slot:SaveSlot;trailScope?:string;phraseProgress?:unknown;children:ReactNode}){
 const [status,setStatus]=useState<'checking'|'needed'|'playing'|'ready'|'done'|'error'>('checking');
 const stop=useRef<(()=>void)|null>(null);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null),generation=useRef({id:0});
 useEffect(()=>{
  const pending=generation.current;
  let active=true;
  void Promise.resolve().then(()=>{
   if(!active)return;
   setStatus(trailExposure(trailScope??String(slot),trailScope?phraseProgress:loadSave(slot).phraseAdventure).words[word]?'done':'needed');
   void loadFixedSpeech(manifest);
  });
  return()=>{active=false;pending.id++;stop.current?.();if(timer.current!==null)clearTimeout(timer.current);};
 },[slot,word,trailScope,phraseProgress]);
 async function listen(){
  const id=++generation.current.id;
  setStatus('playing');await loadFixedSpeech(manifest);
  if(id!==generation.current.id)return;
  const fail=()=>{if(id===generation.current.id)setStatus('error');};
  const started=Date.now();
  stop.current=playFixedSpeech(label,()=>{
   if(id!==generation.current.id)return;
   timer.current=setTimeout(()=>{
    if(id!==generation.current.id)return;
    stop.current=playFixedSpeech(label,()=>{
     if(id!==generation.current.id)return;
     timer.current=setTimeout(()=>{if(id===generation.current.id)setStatus('ready');},Math.max(0,5000-(Date.now()-started)));
    },fail,1,manifest);
    if(!stop.current)fail();
   },350);
  },fail,1,manifest);
  if(!stop.current)fail();
 }
 if(status==='done')return children;
 if(status==='checking')return <p role="status">Getting ready…</p>;
 const art=speakingStudyPictures[word];
 return <section aria-label="Meet a word">
  <h2>Meet a word</h2>
  {art.startsWith('/')?<Image src={art} alt="" width={120} height={120}/>:<span role="img" aria-label={label} style={{fontSize:'4rem'}}>{art}</span>}
  <p>{label}</p>
  {status==='ready'?<button type="button" onClick={()=>{noteTrailPreview(trailScope??String(slot),[word]);setStatus('done');}}>Continue →</button>:<button type="button" disabled={status==='playing'} onClick={()=>void listen()}>{status==='playing'?'Listening…':'Listen'}</button>}
  {status==='error'&&<p role="status">The sound did not play. Try again.</p>}
 </section>;
}

