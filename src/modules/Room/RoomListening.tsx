'use client';

import {bilingual,useChineseHints} from '@/modules/Adventure/ChineseHints';
import Image from 'next/image';
import {useEffect,useId,useRef,useState} from 'react';
import {roomQuizArt,type FurnitureWord} from './furnitureWords';
import {spiritReviewWords} from '../../../outputs/sky-island-preview/rig/spiritVocabulary.mjs';
import {storyWords} from '@/modules/PhraseAdventure/storyTrail.mjs';
import type {roomQuest} from './roomQuest';
import styles from './RoomListening.module.css';

type Props={friend:string;questions:ReturnType<typeof roomQuest>;onPractice?:(word:string,outcome:'heard'|'right'|'miss')=>void;onClose:()=>void;play:(url:string)=>void;stop:()=>void};

export function RoomListening({friend,questions,onPractice,onClose,play,stop}:Props){
 const dialog=useRef<HTMLDialogElement>(null), title=useId(), misses=useRef(new Set<string>());
 const [step,setStep]=useState<0|1>(0),[solved,setSolved]=useState(false),[feedback,setFeedback]=useState(''),[showWords,setShowWords]=useState(false);
 const [chinese]=useChineseHints();
 const prompt=questions[step];
 const roomMeanings:Record<string,string>={chair:'椅子',table:'桌子',bed:'床',lamp:'燈',train:'火車',fox:'狐狸',boat:'船',ball:'球',drum:'鼓'};
 const meaning=storyWords[prompt.target]?.zh??spiritReviewWords[prompt.target]?.zh??roomMeanings[prompt.target];
 const instruction=prompt.kind==='place'
  ?bilingual(chinese,'Listen and choose where the lamp goes.','聽一聽，選出桌燈要放在哪裡。')
  :bilingual(chinese,'Listen and tap a picture.','聽一聽，點一張圖。');
 const art=(word:string)=>{
  const trailImage=storyWords[word]?.image??spiritReviewWords[word]?.image;
  if(prompt.kind==='find'&&prompt.trail&&trailImage)return {picture:trailImage,clue:'Listen to the word and look again.'};
  return roomQuizArt[word as FurnitureWord]??{picture:trailImage,clue:'Listen to the word and look again.'};
 };
 useEffect(()=>{const node=dialog.current;node?.showModal();return()=>{node?.close();stop();};},[stop]);
 function miss(word:string,clue:string){
  if(!misses.current.has(word)){misses.current.add(word);onPractice?.(word,'miss');}
  setFeedback(clue);play(prompt.audio);
 }
 function choose(word:string){
  if(solved)return;
  if(word!==prompt.target){
   miss(prompt.target,prompt.kind==='place'?'Try another place. Listen again.':art(prompt.target).clue);
   return;
  }
  if(prompt.kind==='place')onPractice?.(prompt.item,'right');
  onPractice?.(word,'right');
  stop();setSolved(true);setFeedback('Nice work!');
 }
 return <dialog className={styles.dialog} ref={dialog} aria-labelledby={title} onCancel={e=>{e.preventDefault();onClose();}}>
  <div className={styles.panel} lang="en">
   <small>{friend} · A little room quest</small><h2 id={title}>Help your friend <span>{step+1} / 2</span></h2>
   <p>{instruction}</p>
   <div className={styles.controls}>
    <button type="button" onClick={()=>play(prompt.audio)}>🔊 Listen</button>
    <button type="button" aria-expanded={showWords} onClick={()=>setShowWords(v=>!v)}>{showWords?'Hide words':'Show words'}</button>
   </div>
   {showWords&&<p className={styles.words}>{prompt.text}</p>}
   {prompt.kind==='place'&&<Image className={styles.questItem} src={art(prompt.item).picture} alt={chinese?'Lamp · 桌燈':'Lamp'} width={222} height={320} unoptimized loading="eager"/>}
   <div className={styles.pictures}>
    {prompt.options.map(word=>
     <button type="button" key={word} data-furniture-word={word} data-solved={solved&&word===prompt.target} disabled={solved}
      aria-label={word} onClick={()=>choose(word)}>
      <Image src={art(word).picture} alt="" width={110} height={105} unoptimized loading="eager" draggable={false}/>
     </button>
    )}
   </div>
   <div className={styles.feedback} role="status">
    <p>{feedback}{solved&&prompt.kind==='find'&&chinese&&meaning&&<span lang="zh-Hant"> · {meaning}</span>}</p>
    {solved&&prompt.kind==='place'&&<p>{bilingual(chinese,...prompt.result)}</p>}
   </div>
   <div className={styles.controls}>
    <button type="button" onClick={onClose}>{solved&&step===1?'Done':'Back to room'}</button>
    {solved&&step===0&&<button type="button" onClick={()=>{misses.current.clear();setStep(1);setSolved(false);setFeedback('');setShowWords(false);play(questions[1].audio);}}>Next</button>}
   </div>
  </div>
 </dialog>;
}
