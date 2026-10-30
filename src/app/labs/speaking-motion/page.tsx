'use client';

import {UiText} from "@/modules/UI/GameIcon";
import {useEffect,useState} from 'react';
import {LessonDemonstration} from '@/modules/Cultivation/LessonDemonstration';
import {LESSON_DEMONSTRATIONS,type LessonMotion} from '@/modules/Cultivation/lessonDemonstrations';
import {QuestionReplay} from '@/modules/Speaking/QuestionReplay';
import styles from './review.module.css';
const examples:Record<LessonMotion,string>={
 'pour-cup':'Pour water from the jug into a cup.','stop-pour':'Stop pouring before the water spills.',
 'show-cup':'A cup.','show-jug':'From the jug.',
 'water-soil':'Water the soil near the flowers.','water-grow':'Water helps the dry flowers grow again.',
 'water-soil-jug':'On the flowers.',
 'bridge-wood':'Some wood.','bridge-repair':'Across the broken part.','bridge-check':'Check that the boards are safe.','bridge-wait':'No. Fix it first.',
};
export default function SpeakingMotionReview(){
 const [selected,setSelected]=useState<LessonMotion>('pour-cup'),[run,setRun]=useState(0),[paused,setPaused]=useState(false);
 const [metrics,setMetrics]=useState<{frames:number;averageMs:number;maxMs:number;over100ms:number}|null>(null);
 const seconds=LESSON_DEMONSTRATIONS[selected].seconds;
 useEffect(()=>{if(!run||paused)return;let frame=0,last=0,total=0,count=0,max=0,slow=0;const start=performance.now();const sample=(now:number)=>{if(document.hidden)return;if(last){const delta=now-last;total+=delta;count++;max=Math.max(max,delta);if(delta>100)slow++;}last=now;if(now-start<seconds*1000){frame=requestAnimationFrame(sample);}else if(count)setMetrics({frames:count,averageMs:total/count,maxMs:max,over100ms:slow});};frame=requestAnimationFrame(sample);return()=>cancelAnimationFrame(frame);},[run,paused,seconds,selected]);
 function select(value:LessonMotion){setSelected(value);setRun(0);setPaused(false);setMetrics(null);}
 return <main className={styles.page}>
  <nav><a href="/labs/speaking-questions">← 查看所有任務與 Level 1–10 題目</a></nav>
  <h1>Picture practice</h1><p>Local preview only. No microphone or saved progress.</p>
  <label>Picture <select value={selected} onChange={e=>select(e.target.value as LessonMotion)}>{Object.keys(LESSON_DEMONSTRATIONS).map(id=><option key={id} value={id}>{id}</option>)}</select></label>
  <section style={{marginTop:16}}><LessonDemonstration key={selected} definition={LESSON_DEMONSTRATIONS[selected]} run={run} paused={paused}/></section>
  <p>{examples[selected]}</p>
  <div className={styles.buttons}><button onClick={()=>{setRun(n=>n+1);setPaused(false);setMetrics(null);}}><UiText text={"▶ Play picture"}/></button><button onClick={()=>setPaused(p=>!p)}>{paused?'Resume':'Pause'}</button><button onClick={()=>{setRun(0);setPaused(false);setMetrics(null);}}>Reset</button></div>
  <QuestionReplay key={selected} text={examples[selected]} manifest="/assets/cultivation/speech-mini-v1/manifest.json" recordedOnly label="▶ Watch & listen" onPlay={()=>{setRun(n=>n+1);setPaused(true);}} onPlaybackEvent={event=>{if(event==='start')setPaused(false);if(event==='stop'||event==='error')setPaused(true);}}/>
  <details className={styles.metrics}><summary>For parents · playback check</summary><p>One local desktop sample. Not an iPad test.</p><output data-motion-metrics>{metrics?JSON.stringify(metrics):'Play the picture and keep this preview active to measure it.'}</output></details>
 </main>;
}
