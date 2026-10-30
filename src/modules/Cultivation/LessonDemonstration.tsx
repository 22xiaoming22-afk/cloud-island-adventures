'use client';
import Image from 'next/image';
import {memo,useEffect,useState,type CSSProperties} from 'react';
import {LESSON_PROP_ATLAS,LESSON_PROP_RECTS,type LessonDemonstration as Definition} from './lessonDemonstrations';
import styles from './LessonDemonstration.module.css';

function Prop({name,className=''}:{name:keyof typeof LESSON_PROP_RECTS;className?:string}){
 return <svg className={className} viewBox={LESSON_PROP_RECTS[name].join(' ')} preserveAspectRatio="none" aria-hidden="true"><image href={LESSON_PROP_ATLAS} width="1536" height="1024"/></svg>;
}
/** A finite, local illustration. No answer, save, reward or microphone effects. */
export const LessonDemonstration=memo(function LessonDemonstration({definition,run,paused=false}:{definition:Definition;run:number;paused?:boolean}){
 const [ready,setReady]=useState(false),[hidden,setHidden]=useState(false);
 useEffect(()=>{let current=true;const assets=[definition.background,LESSON_PROP_ATLAS].map(src=>{const image=new window.Image();image.src=src;return image.decode();});void Promise.all(assets).then(()=>{if(current)setReady(true);}).catch(()=>{});return()=>{current=false;};},[definition.background]);
 useEffect(()=>{const update=()=>setHidden(document.hidden);update();document.addEventListener('visibilitychange',update);return()=>document.removeEventListener('visibilitychange',update);},[]);
 const kind=definition.id.startsWith('bridge-')?'bridge':definition.id.startsWith('water-')?'garden':'water';
 return <div key={`${definition.id}-${run}`} className={styles.scene} style={{'--duration':`${definition.seconds}s`} as CSSProperties} data-lesson-demo={definition.id} data-kind={kind} data-run={run>0} data-paused={paused||hidden||!ready} data-ready={ready} role="img" aria-label={definition.description}>
  <Image src={definition.background} fill sizes="(max-width:700px) 90vw, 560px" alt="" unoptimized loading="eager" className={styles.background}/>
  {kind==='water'?<>
   <span className={styles.cupShadow}/><Prop name="cup" className={styles.cup}/><span className={styles.cupWater}/>
   <div className={styles.jug}><Prop name="jug"/></div><span className={styles.stream}/><span className={styles.cupFocus}/><span className={styles.jugFocus}/>
  </>:kind==='garden'?<>
   <span className={styles.potShadow}/><Prop name="dry" className={styles.potBase}/><Prop name="dry" className={styles.dry}/><Prop name="bloom" className={styles.bloom}/>
   {definition.id==='water-soil-jug'?<div className={styles.gardenJug}><Prop name="jug"/></div>:<div className={styles.can}><Prop name="can"/></div>}<svg className={styles.rain} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M2 2Q18 35 75 96"/><path d="M8 2Q28 35 86 96"/><path d="M14 2Q38 35 97 96"/></svg><span className={styles.soilFocus}/>
  </>:<>
   <span className={styles.gapFocus}/>{[0,1,2].map(i=><div key={i} className={styles.board} style={{'--i':i} as CSSProperties}><Prop name="board"/><span className={styles.boardCheck}>✓</span></div>)}
  </>}
  <div className={styles.steps} aria-hidden="true"><i/><i/><i/></div>
 </div>;
});
