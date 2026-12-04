'use client';

import {useChineseHints} from '@/modules/Adventure/ChineseHints';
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
 const [step,setStep]=useState<0|1>(0),[chosen,setChosen]=useState(false),[solved,setSolved]=useState(false),[feedback,setFeedback]=useState(''),[showWords,setShowWords]=useState(false);
 const [chinese]=useChineseHints();
 const prompt=questions[step];
 const roomMeanings:Record<string,string>={chair:'椅子',table:'桌子',bed:'床',lamp:'燈',train:'火車',fox:'狐狸',boat:'船',ball:'球',drum:'鼓'};
 const meaning=storyWords[prompt.target]?.zh??spiritReviewWords[prompt.target]?.zh??roomMeanings[prompt.target];
 const item=prompt.kind==='place'?prompt.item:null;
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
 function right(words:string[]){for(const word of words)onPractice?.(word,'right');stop();setSolved(true);setFeedback('Nice work!');}
 function place(word:string){
  if(solved||prompt.kind!=='place')return;
  if(word===prompt.item){setChosen(true);setFeedback('Now tap where it goes.');return;}
  if(chosen){if(word===prompt.target)right([prompt.item,prompt.target]);else miss(prompt.target,'Not there. Listen again.');}
  else if(word===prompt.target)setFeedback('Pick up the light first.');
  else miss('lamp','Pick up the light first.');
 }
 function choose(word:string){if(solved)return;if(prompt.kind==='find'){if(word===prompt.target)right([word]);else miss(prompt.target,art(prompt.target).clue);}else place(word);}
 return <dialog className={styles.dialog} ref={dialog} aria-labelledby={title} onCancel={e=>{e.preventDefault();onClose();}}>
  <div className={styles.panel} lang="en">
   <small>{friend} · A little room quest</small><h2 id={title}>Help your friend <span>{step+1} / 2</span></h2>
   <p>{prompt.kind==='find'?(chinese?'Listen and tap a picture. · 聽一聽，點一張圖。':'Listen and tap a picture.'):'Tap the object, then tap where it goes. You can also drag it.'}</p>
   <div className={styles.controls}>
    <button type="button" onClick={()=>play(prompt.audio)}>🔊 Listen</button>
    <button type="button" aria-expanded={showWords} onClick={()=>setShowWords(v=>!v)}>{showWords?'Hide words':'Show words'}</button>
   </div>
   {showWords&&<p className={styles.words}>{prompt.text}</p>}
   <div className={styles.pictures}>
    {prompt.options.map(word=>
     <button type="button" key={word} data-furniture-word={word} data-picked={chosen&&!solved&&word===item} data-solved={solved&&word===prompt.target} disabled={solved}
      aria-label={word} onClick={()=>choose(word)} draggable={word===item&&!solved}
      onDragStart={e=>{if(word!==item||solved)return;e.dataTransfer.setData('text/plain','room-lamp');e.dataTransfer.effectAllowed='move';setChosen(true);}}
      onDragOver={e=>{if(item&&chosen&&!solved&&word!==item)e.preventDefault();}}
      onDrop={e=>{if(item&&chosen&&!solved&&e.dataTransfer.getData('text/plain')==='room-lamp'){e.preventDefault();place(word);}}}>
      <Image src={art(word).picture} alt="" width={110} height={105} unoptimized loading="eager" draggable={false}/>
     </button>
    )}
   </div>
   <p className={styles.feedback} role="status">{feedback}{solved&&chinese&&meaning&&<span lang="zh-Hant"> · {meaning}</span>}{solved&&item&&<span> Lamp {prompt.target==='table'?'on':'beside'} the {prompt.target}.</span>}</p>
   <div className={styles.controls}>
    <button type="button" onClick={onClose}>{solved&&step===1?'Done':'Back to room'}</button>
    {solved&&step===0&&<button type="button" onClick={()=>{misses.current.clear();setStep(1);setChosen(false);setSolved(false);setFeedback('');setShowWords(false);play(questions[1].audio);}}>Next</button>}
   </div>
  </div>
 </dialog>;
}
