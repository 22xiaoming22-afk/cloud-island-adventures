"use client";

import {UiText} from "@/modules/UI/GameIcon";
import Image from 'next/image';
import {useEffect,useState,type ReactNode} from 'react';
import {sceneClue,type RetrySupport} from './retrySupport';
import {useBeginnerSupport} from './useBeginnerSupport';
import {beginnerExampleBlocked,beginnerExampleText,beginnerChoicePicture} from './beginnerPictures';
import {QuestionReplay} from './QuestionReplay';
import {helpWords,wordSupport,type AnswerSupport} from './answerSupport';
import {loadFixedSpeech,matchFixedSpeech} from './fixedSpeech';
import {levelOneReviewWord} from '../Cultivation/questionRevisions';
import styles from './SpeakingHelp.module.css';
type Props={turnId:string;prompt:string;hint:string;context?:string;image?:string;name?:string;retry?:RetrySupport|null;manifest?:string;voiceState?:string;supported?:boolean;options?:readonly [string,string];onSupport?:(kind:AnswerSupport)=>void;onPause?:()=>void;demonstration?:(run:number,paused:boolean)=>ReactNode;sceneVisual?:ReactNode;visualPlacement?:'inline'|'external'};
type Panel='scene'|'words'|'model';
export function SpeakingHelp({turnId,prompt,hint,context='',image,name='',retry,manifest,voiceState,supported=false,options,onSupport,onPause,demonstration,sceneVisual,visualPlacement='inline'}:Props){
 const beginner=useBeginnerSupport()||supported,exampleText=retry?.turnId===turnId&&retry.modelAnswer?retry.modelAnswer:beginner?beginnerExampleText(turnId,hint):hint;
 // A host may present the complete scene beside the dialogue. Keep its local
 // replay/model support here without drawing a second scene or fallback icon.
 const inlineVisual=visualPlacement==='inline';
 const [choice,setChoice]=useState<{turnId:string;open:boolean;panel:Panel}>({turnId:'',open:false,panel:'scene'});
 const [word,setWord]=useState({turnId:'',text:''});
 const [bank,setBank]=useState<{key:string;words:string[]}>({key:'',words:[]});
 const [demo,setDemo]=useState({turnId:'',run:0,stopped:false});
 const demoRun=demo.turnId===turnId?demo.run:0;
 const message=retry?.turnId===turnId?retry.message:'',forcedModel=beginner||!!message&&(retry?.attempts??0)>=2;
 const repeating=retry?.turnId===turnId&&!!retry.modelAnswer;
 const open=repeating|| (choice.turnId===turnId?choice.open:beginner||!!message);
 const panel=repeating?'model':choice.turnId===turnId?choice.panel:forcedModel?'model':'scene';
 const selected=word.turnId===turnId?word.text:'',words=helpWords(prompt+' '+exampleText),key=JSON.stringify([turnId,manifest,exampleText,prompt]);
 const sentence=helpWords(exampleText).includes(selected)?exampleText:prompt;
 const clue=/-level-[12]$/.test(turnId)?{picture:beginnerChoicePicture(hint),caption:'Look at the picture.'}:sceneClue(prompt,hint,context);
 const visualOpen=beginner||!!demonstration&&open;
 const previewWord=levelOneReviewWord(turnId);
 const blocked=beginnerExampleBlocked(voiceState),isolated=bank.key===key&&bank.words.includes(selected);
 useEffect(()=>{let active=true;if(manifest)void loadFixedSpeech(manifest).then(()=>{if(active)setBank({key,words:helpWords(prompt+' '+exampleText).filter(w=>!!matchFixedSpeech(w))});});return()=>{active=false;};},[key,manifest,exampleText,prompt]);
 useEffect(()=>{if(open)onSupport?.(visualOpen||panel==='model'?'model':'hint');},[turnId,open,panel,onSupport,visualOpen]);
 function choose(next:Panel){if(voiceState&&['connecting','speaking','ready','listening','thinking'].includes(voiceState))onPause?.();onSupport?.(next==='model'?'model':'hint');setChoice({turnId,open:true,panel:next});}
 function toggle(){if(open){setChoice({turnId,open:false,panel});return;}choose('scene');}
 const picture=(value:string)=>value==='jug'?<svg width="88" height="88" viewBox="0 0 100 100" role="img" aria-label="A jug of water"><ellipse cx="48" cy="88" rx="30" ry="5" fill="#d8d6b6"/><path d="M68 31h9c18 0 19 34 2 38H67" fill="none" stroke="#718e75" strokeWidth="8"/><path d="M25 20h37l7 8-3 10 6 40c1 10-49 11-48 0l7-40-9-7-7-9Z" fill="#f3dfb1" stroke="#bda36a" strokeWidth="2"/><path d="M32 46h30l5 29c1 6-36 7-37 0Z" fill="#86bbc1"/><path d="M32 46q15 7 30 0" fill="none" stroke="#c8e5dd" strokeWidth="3"/><path d="M37 27h19M34 55l-2 17" stroke="#fff9e9" strokeWidth="4" strokeLinecap="round"/></svg>:value.startsWith('/assets/')?<Image src={value} alt="A picture clue" width={88} height={88}/>:<span role="img" aria-label={clue.caption}>{value}</span>;
 if(visualOpen)return <section className={`${styles.help} ${styles.visualHelp}`} aria-label="Help with this question" data-speaking-help data-beginner={beginner} data-visual-placement={visualPlacement}>
  {message&&<p className={styles.feedback} role="status" aria-live="polite">{message}</p>}
  {previewWord&&<div className={styles.visualCard} data-level-one-word><div className={styles.visualPicture}>{picture(beginnerChoicePicture(previewWord))}</div><div className={styles.visualCopy}><small>MEET A WORD</small><p>{previewWord}</p></div><QuestionReplay text={previewWord} manifest={manifest} disabled={blocked&&!onPause} recordedOnly label="🔊 Hear the word" onPlay={()=>{if(blocked)onPause?.();onSupport?.('hint');}}/></div>}
  {beginner&&options&&<ul className={styles.optionPictures} aria-label="Picture choices" data-beginner-options>{options.map(option=><li key={option}><span className={styles.optionPicture} aria-hidden="true">{picture(beginnerChoicePicture(option))}</span><span>{option}</span></li>)}</ul>}
  <div className={styles.visualCard}>
   {demonstration?<div key={`scene-${turnId}`} className={styles.demonstration}>{demonstration(demoRun,blocked||demo.turnId===turnId&&demo.stopped)}</div>:inlineVisual?(sceneVisual||<div className={styles.visualPicture}>{picture(clue.picture)}</div>):null}
   <div className={styles.visualCopy}><span className={styles.visualSound} aria-hidden="true"><UiText text={"🔊"}/></span><p>{exampleText}</p></div>
   <QuestionReplay key={`replay-${turnId}`} text={exampleText} manifest={manifest} disabled={blocked&&!onPause} recordedOnly label={demonstration?'▶ Watch & listen':'🔊 Listen & try'} onPlay={()=>{if(blocked)onPause?.();onSupport?.('model');setDemo({turnId,run:demoRun+1,stopped:true});}} onPlaybackEvent={event=>{if(event==='ended')return;setDemo(previous=>previous.turnId===turnId?{...previous,stopped:event!=='start'}:previous);}}/>
  </div>
 </section>;
 return <section className={styles.help} aria-label="Help with this question" data-speaking-help data-beginner={beginner} data-visual-placement={visualPlacement}>
  {message&&<p className={styles.feedback} role="status" aria-live="polite">{message}</p>}
  <button type="button" className={styles.helpButton} aria-expanded={open} onClick={toggle}><span aria-hidden="true"><UiText text={"✋"}/></span><span><strong>{open?'Let’s try together':'Help me'}</strong><small>{open?'Pictures · words · an example':'A little help is always OK'}</small></span><b aria-hidden="true">{open?'−':'+'}</b></button>
  {open&&<div className={styles.card}>
   <div className={styles.tabs} role="group" aria-label="Choose your help"><button type="button" aria-pressed={panel==='scene'} onClick={()=>choose('scene')}><span aria-hidden="true"><UiText text={"👀"}/></span> Look</button><button type="button" aria-pressed={panel==='words'} onClick={()=>choose('words')}><span aria-hidden="true"><UiText text={"🧩"}/></span> Words</button><button type="button" aria-pressed={panel==='model'} onClick={()=>choose('model')}><span aria-hidden="true"><UiText text={"🔊"}/></span> Together</button></div>
   {panel==='scene'?!inlineVisual?<div className={styles.authoredPicture}><QuestionReplay text={prompt} manifest={manifest} disabled={blocked} recordedOnly label="Listen again"/></div>:sceneVisual?<div className={styles.authoredPicture}>{sceneVisual}<QuestionReplay text={prompt} manifest={manifest} disabled={blocked} recordedOnly label="Listen again"/></div>:<div className={styles.scene}><div className={styles.picture}>{picture(clue.picture)}</div><div><small>LOOK AT WHAT IS HAPPENING</small><p>{clue.caption}</p>{image&&<Image src={image} alt={name} width={64} height={64}/>}<QuestionReplay text={prompt} manifest={manifest} disabled={blocked} recordedOnly label="Listen again"/></div></div>
   :panel==='words'?<div className={styles.wordPanel}><p>Tap a word. Let’s find its meaning.</p><div className={styles.wordList}>{words.map(text=><button type="button" key={text} aria-pressed={selected===text} onClick={()=>{onSupport?.('hint');setWord({turnId,text});}}>{text}</button>)}</div>{selected?<div className={styles.wordDetail}><div className={styles.picture}>{picture(wordSupport(selected)?.picture||beginnerChoicePicture(selected))}</div><div><strong>{selected}</strong>{wordSupport(selected)&&<p>{wordSupport(selected)!.meaning}</p>}<p>{isolated?'Listen to this word.':'Listen for this word in the sentence.'}</p><QuestionReplay key={selected} text={isolated?selected:sentence} manifest={manifest} disabled={blocked} recordedOnly label={isolated?'Hear this word':'Hear it in a sentence'} onPlay={()=>onSupport?.(isolated||sentence!==exampleText?'hint':'model')}/></div></div>:<small>Choose a word above. You can ask for the whole example too.</small>}</div>
   :<div className={styles.example}>{inlineVisual&&(sceneVisual||<div className={styles.examplePicture}>{picture(clue.picture)}</div>)}<small>YOU CAN SAY</small><p>{exampleText}</p><QuestionReplay text={exampleText} manifest={manifest} disabled={blocked} recordedOnly label="Say it with me" onPlay={()=>onSupport?.('model')}/><small>Your own words are OK. Keep the same meaning.</small></div>}
   {blocked&&<p className={styles.safety}>Tap a help tab to pause your microphone. Then listen.</p>}
  </div>}
 </section>;
}
