'use client';

import Image from 'next/image';
import {useEffect,useId,useRef,useState} from 'react';
import type {FurnitureWord} from './furnitureWords';
import styles from './RoomListening.module.css';

const pictures={chair:'/assets/cultivation/lantern-starter-v1/chair.webp',table:'/assets/cultivation/word-window-v2/table.webp',bed:'/assets/room/furniture-preview-v1/jade-jade-bed-v8.webp',lamp:'/assets/ui/jade-v1/lamp.webp'};
const prompts=[
 {text:'Where is the chair?',audio:'/assets/cultivation/room-find-chair.wav'},
 {text:'Put the lamp on the table.',audio:'/assets/cultivation/room-lamp-on-table.wav'},
] as const;
type Props={friend:string;onPractice?:(word:FurnitureWord,outcome:'heard'|'right'|'miss')=>void;onClose:()=>void;play:(url:string)=>void;stop:()=>void};

export function RoomListening({friend,onPractice,onClose,play,stop}:Props){
 const dialog=useRef<HTMLDialogElement>(null), title=useId(), firstMiss=useRef(false);
 const [step,setStep]=useState<0|1>(0),[chosen,setChosen]=useState(false),[solved,setSolved]=useState(false),[feedback,setFeedback]=useState(''),[showWords,setShowWords]=useState(false);
 const prompt=prompts[step];
 useEffect(()=>{const node=dialog.current;node?.showModal();return()=>{node?.close();stop();};},[stop]);
 function miss(word:FurnitureWord,clue:string){
  if(!firstMiss.current){firstMiss.current=true;onPractice?.(word,'miss');}
  setFeedback(clue);play(prompt.audio);
 }
 function right(words:FurnitureWord[]){for(const word of words)onPractice?.(word,'right');stop();setSolved(true);setFeedback('Nice work!');}
 function place(word:FurnitureWord){
  if(solved)return;
  if(word==='lamp'){setChosen(true);setFeedback('Now tap where it goes.');return;}
  if(chosen){if(word==='table')right(['lamp','table']);else miss('table','Not there. Listen again.');}
  else if(word==='table')setFeedback('That is a place. Pick up the light first.');
  else miss('lamp','Pick up the light first.');
 }
 function choose(word:FurnitureWord){if(solved)return;if(step===0){if(word==='chair')right(['chair']);else miss('chair','Look for a seat.');}else place(word);}
 return <dialog className={styles.dialog} ref={dialog} aria-labelledby={title} onCancel={e=>{e.preventDefault();onClose();}}>
  <div className={styles.panel} lang="en">
   <small>{friend} · A little room quest</small><h2 id={title}>Help your friend <span>{step+1} / 2</span></h2>
   <p>{step===0?'Listen and tap a picture.':'Tap the object first, then tap where it goes. You can drag it, too.'}</p>
   <div className={styles.controls}>
    <button type="button" onClick={()=>play(prompt.audio)}>🔊 Listen</button>
    <button type="button" aria-expanded={showWords} onClick={()=>setShowWords(v=>!v)}>{showWords?'Hide words':'Show words'}</button>
   </div>
   {showWords&&<p className={styles.words}>{prompt.text}</p>}
   <div className={styles.pictures}>
    {(step===0?['bed','chair','table']:['lamp','bed','table']).map((value,i)=>{
     const word=value as FurnitureWord;
     return <button type="button" key={word} data-furniture-word={word} data-picked={chosen&&word==='lamp'} data-solved={solved&&word===(step===0?'chair':'table')} data-moved={step===1&&solved&&word==='lamp'} disabled={solved}
      aria-label={word} onClick={()=>choose(word)} draggable={step===1&&word==='lamp'&&!solved}
      onDragStart={e=>{if(step!==1||word!=='lamp'||solved)return;e.dataTransfer.setData('text/plain','room-lamp');e.dataTransfer.effectAllowed='move';setChosen(true);}}
      onDragOver={e=>{if(step===1&&chosen&&!solved&&word!=='lamp')e.preventDefault();}}
      onDrop={e=>{e.preventDefault();if(step===1&&chosen&&!solved&&e.dataTransfer.getData('text/plain')==='room-lamp')place(word);}}>
      <Image src={pictures[word]} alt="" width={110} height={105} unoptimized loading="eager" draggable={false}/>
      {step===1&&solved&&word==='table'&&<Image className={styles.placedLamp} src={pictures.lamp} alt="Lamp on the table" width={55} height={55} unoptimized/>}
      <span aria-hidden="true">{i+1}</span>
     </button>;
    })}
   </div>
   <p className={styles.feedback} role="status">{feedback}</p>
   <div className={styles.controls}>
    <button type="button" onClick={onClose}>{solved&&step===1?'Done':'Back to room'}</button>
    {solved&&step===0&&<button type="button" onClick={()=>{firstMiss.current=false;setStep(1);setChosen(false);setSolved(false);setFeedback('');setShowWords(false);play(prompts[1].audio);}}>Next</button>}
   </div>
  </div>
 </dialog>;
}

export const roomOpeningPrompt=prompts[0].audio;
