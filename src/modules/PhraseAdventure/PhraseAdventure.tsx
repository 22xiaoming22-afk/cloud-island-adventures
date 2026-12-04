'use client';
import Image from 'next/image';
import {useRef,useState} from 'react';
import {QuestionReplay} from '@/modules/Speaking/QuestionReplay';
import {PHRASE_LESSONS,PHRASE_MANIFEST,normalizePhraseProgress,recordPhraseAnswer,phraseLessonProgress,orderedPhraseChoices,type PhraseProgress,type PhraseChunk} from './content.mjs';
import styles from './PhraseAdventure.module.css';

type Props={chinese?:boolean;listen?:(line:string)=>React.ReactNode;onStop?:()=>void;progress?:unknown;onProgress?:(next:PhraseProgress)=>void;onAnswer?:(questionId:string,answerId:string)=>Promise<boolean>;onBack:()=>void};
type Phase='learn'|'listen'|'apply'|'complete';
const lesson=PHRASE_LESSONS[0];
function firstStep(value:unknown):{index:number;phase:Phase}{
 const progress=normalizePhraseProgress(value);
 for(let index=0;index<lesson.phrases.length;index++){
  const phrase=lesson.phrases[index];
  if(!progress.questions[phrase.questions[0].id]?.correct)return{index,phase:'learn'};
  if(!progress.questions[phrase.questions[1].id]?.correct)return{index,phase:'apply'};
 }
 return{index:lesson.phrases.length-1,phase:'complete'};
}
function sentence(phrase:PhraseChunk){const start=phrase.sentence.indexOf(phrase.focus);return start<0?phrase.sentence:<>{phrase.sentence.slice(0,start)}<mark>{phrase.focus}</mark>{phrase.sentence.slice(start+phrase.focus.length)}</>;}

export function PhraseAdventure({progress,onProgress,onAnswer,onBack,chinese=true,listen,onStop}:Props){
 const [step,setStep]=useState(()=>firstStep(progress));
 const [answer,setAnswer]=useState(''),[solved,setSolved]=useState(false),[feedback,setFeedback]=useState('');
 const inFlight=useRef(false),[checking,setChecking]=useState(false);
 const safe=normalizePhraseProgress(progress),summary=phraseLessonProgress(safe),phrase=lesson.phrases[step.index],question=phrase.questions[step.phase==='apply'?1:0];
 const complete=step.phase==='complete',learning=step.phase==='learn';
 const result=answer?(solved?'correct':'incorrect'):undefined;
 function change(index:number,phase:Phase){onStop?.();setStep({index,phase});setAnswer('');setSolved(false);setFeedback('');}
 async function choose(id:string){
  if(solved||learning||complete||inFlight.current)return;
  onStop?.();inFlight.current=true;setChecking(true);setAnswer('');setFeedback('');
  try{
   // Online mode receives the result, not a locally calculated score/snapshot.
   let correct:boolean;
   if(onAnswer)correct=await onAnswer(question.id,id);
   else{if(!onProgress)throw Error('missing_progress');onProgress(recordPhraseAnswer(safe,question.id,id));correct=id===question.answer;}
   setAnswer(id);setSolved(correct);setFeedback(correct?question.feedback:question.clue);
  }catch{setFeedback('Your answer is not confirmed yet. Please check your connection and try again.');}
  finally{inFlight.current=false;setChecking(false);}
 }
 function next(){
  if(learning){change(step.index,'listen');return;}
  if(!solved)return;
  if(step.phase==='listen'){change(step.index,'apply');return;}
  if(step.index<lesson.phrases.length-1)change(step.index+1,'learn');else change(step.index,'complete');
 }
 return <main className={styles.shell} lang="en">
  <header className={styles.header}><div><p className={styles.eyebrow}>LANTERN TRAIL · SIDE STORY</p><h1>Help Glowtail Get Home</h1>{chinese&&<p lang="zh-Hant">幫亮尾巴回家</p>}<p>Listen, understand, and help a friend.</p></div><button disabled={checking} className={styles.secondary} onClick={onBack}>Back to the story map</button></header>
  <section className={styles.trail} aria-label="Story practice progress"><span>{lesson.title}</span><strong>{summary.correct} / {summary.total} practiced</strong><progress max={summary.total} value={summary.correct} aria-label="Phrases and meanings practiced"/></section>
  {complete?<section className={styles.finish}>
   <div className={styles.portrait}><Image src={lesson.phrases.at(-1)!.art.image} alt="Glowtail after reaching safety" width={380} height={380}/></div>
   <div><p className={styles.eyebrow}>STORY COMPLETE</p><h2>You finished Glowtail’s story!</h2><p>You practiced {lesson.phrases.length} useful phrases with Glowtail.</p>{chinese&&<p className={styles.translation} lang="zh-Hant">要邀請靈獸到房間，請到洞穴裡找到牠。</p>}<div className={styles.finishActions}><button className={styles.primary} onClick={()=>change(0,'learn')}>Practice this story again</button><button className={styles.secondary} onClick={onBack}>Back to the story map</button></div></div>
   <div className={styles.review}>{lesson.phrases.map(row=><article key={row.id}><strong>{row.sentence}</strong>{chinese&&<span lang="zh-Hant">{row.meaning}</span>}{listen?listen(row.sentence):<QuestionReplay text={row.sentence} manifest={PHRASE_MANIFEST} recordedOnly label="Listen"/>}</article>)}</div>
  </section>:<section className={styles.story}>
   <figure className={`${styles.art} ${phrase.art.portrait?styles.portrait:''}`}><Image src={phrase.art.image} alt={phrase.art.alt} width={960} height={960} sizes="(max-width: 800px) 94vw, 46vw" priority/><figcaption><span>GLOWTAIL&apos;S STORY</span>{phrase.context} {listen?.(phrase.context)}</figcaption></figure>
   <div className={styles.panel} key={question.id+'|'+step.phase}>
    <p className={styles.eyebrow}>PHRASE {step.index+1} OF {lesson.phrases.length} · {learning?'DISCOVER':step.phase==='listen'?'LISTEN FOR MEANING':'USE IT IN THE STORY'}</p>
    {learning?<><h2 className={styles.sentence}>{sentence(phrase)}</h2>{chinese&&<p className={styles.translation} lang="zh-Hant">{phrase.meaning}</p>}{listen?listen(phrase.sentence):<QuestionReplay text={phrase.sentence} manifest={PHRASE_MANIFEST} recordedOnly label="Listen to the sentence"/>}<p className={styles.focus}>Notice the phrase <strong>{phrase.focus}</strong>{chinese&&<span lang="zh-Hant">{phrase.focusMeaning}</span>}</p><p>Hear the whole sentence. Then use it to help your friend.</p><button className={styles.primary} onClick={next}>Try the story</button></>:<>
     <div className={styles.promptRow}>
      <h2>{question.prompt}</h2>
      {listen?.(question.prompt)}
     </div>
     <details className={styles.help}><summary>Need a reading clue?</summary><p>{phrase.sentence} {listen?listen(phrase.sentence):<QuestionReplay text={phrase.sentence} manifest={PHRASE_MANIFEST} recordedOnly label="Listen again"/>}</p>{chinese&&<p lang="zh-Hant">{phrase.meaning}</p>}</details>
     <div className={styles.options} aria-label="Choose an answer" aria-busy={checking}>
      {orderedPhraseChoices(question).map(option=>{
       const optionResult=answer===option.id?result:undefined;
       return <div className={styles.optionRow} key={option.id}>
        <button data-copy-skip className={styles.answerButton} data-result={optionResult} disabled={solved||checking} onClick={()=>void choose(option.id)}>
         <span>{option.label}</span>
         {optionResult&&<span className={styles.resultIcon} aria-hidden="true">{solved?'✓':'×'}</span>}
        </button>
        {listen?.(option.label)}
       </div>;
      })}
     </div>
     <div className={styles.feedbackRow} data-result={result}>
      <p data-reviewed-answer={solved?true:undefined} className={styles.feedback} role="status">
       {result&&<strong>{solved?'Correct!':'Try again.'}{chinese&&<span lang="zh-Hant"> {solved?'答對了！':'再試一次。'}</span>}</strong>}
       {checking?'Checking your answer…':feedback||'Choose the idea that fits this story.'}
      </p>
      {feedback&&listen?.(feedback)}
     </div>
     {solved&&<button className={styles.primary} onClick={next}>{step.phase==='listen'?'Use the phrase':step.index===lesson.phrases.length-1?'Finish the story':'Continue the story'}</button>}
    </>}
   </div>
  </section>}
 </main>;
}
