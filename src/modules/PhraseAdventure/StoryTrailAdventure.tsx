'use client';

import Image from 'next/image';
import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {normalizePhraseProgress,phraseLessonProgress,recordPhraseAnswer} from './content.mjs';
import {storyCheckpointAfter,storyLevels,storyQuestionMode,storyStages,storyWords} from './storyTrail.mjs';
import {storyGloss} from './storyTrailGloss.mjs';
import {LegacyTrailAdventure,type TrailProps} from './TrailAdventure';
import {PhraseAdventure} from './PhraseAdventure';
import recordings from './phraseLineAudio.json';
import wordRecordings from './trailWordAudio.json';
import extraRecordings from './trailExtraAudio.json';
import existingAudio from './storyTrailExistingAudio.json';
import styles from './TrailAdventure.module.css';

type Cue={url:string;start:number;end:number};
const cues:Record<string,Cue>={...extraRecordings,...wordRecordings};
const clips:Record<string,string>={...existingAudio,...recordings};
const languageKey='skysprig.phrase.chinese';
const levelsPerGroup=6;
const ranges=[['First words','認識生活單字'],['Small sentences','讀懂短句'],['Everyday questions','生活問句'],['Help a friend','幫朋友解決問題'],['Around the island','探索雲島'],['Find the clues','聽懂線索'],['Lantern stories','情境故事']];
const glowtailIndex=storyLevels.findIndex(l=>l.catalogLevel===27);
const labels=[['Listen. Pick a picture.','聽一聽，選圖片。'],['Look. Pick the word.','看圖片，選單字。'],['Fill in the blank.','看圖，選字補句。'],['Pick a picture for the marked word.','讀句子，為畫線的字選圖片。'],['Listen to the clues. Pick a picture.','聽兩句線索，選一張圖。']];
const messages={
 correct:['You found it!','答對了！'],retry:['Look at the picture or listen again.','再看看圖片，或聽一次。'],
 connection:['Not saved yet. Check your connection and try again.','這次作答尚未確認。請確認連線再試一次。'],
 voice:['No offline English voice is available. You can still read the words.','這台裝置沒有可用的離線英文語音。你可以先看文字。'],
 sound:['Sound did not play. Try again.','目前無法播放，請再試一次。'],
} as const;
const token=/([A-Za-z]+(?:['’][A-Za-z]+)*)/g;
const readLanguage=()=>{try{return sessionStorage.getItem(languageKey)!=='off';}catch{return true;}};
function subscribe(notify:()=>void){window.addEventListener('phrase-language',notify);return()=>window.removeEventListener('phrase-language',notify);}

export function StoryTrailAdventure(props:TrailProps){
 const preference=useSyncExternalStore(subscribe,readLanguage,()=>true);
 const [override,setOverride]=useState<boolean|null>(null);
 const zh=props.chinese??override??preference;
 const [group,setGroup]=useState(0),[level,setLevel]=useState(0),[step,setStep]=useState(0);
 const [page,setPage]=useState<'map'|'learn'|'quiz'|'break'|'finish'|'glowtail'|'earlier'>('map');
 const [lookup,setLookup]=useState(''),[answer,setAnswer]=useState('');
 const [notice,setNotice]=useState<''|'correct'|'retry'|'connection'>(''),[audioNote,setAudioNote]=useState<''|'voice'|'sound'>('');
 const [correct,setCorrect]=useState(false),[busy,setBusy]=useState(false);
 const lock=useRef(false),playId=useRef(0),audio=useRef<HTMLAudioElement|null>(null);
 const ctx=useRef<AudioContext|null>(null),source=useRef<AudioBufferSourceNode|null>(null),buffers=useRef(new Map<string,AudioBuffer>());
 const progress=normalizePhraseProgress(props.progress),chapter=storyLevels[level],question=chapter.questions[step];
 const bridge=chapter.catalogLevel>30,starter=storyQuestionMode(chapter.catalogLevel,1)===0,mode=storyQuestionMode(chapter.catalogLevel,question.stage);
 const pictureOptions=mode===0||mode>=3, halfway=starter&&step===10&&page==='break';
 const word=storyGloss[lookup],contextImage=word?.image||storyWords[question.beat.word].image;
 const finished=(index:number)=>storyLevels[index].questions.filter(row=>progress.questions[row.id]?.correct).length;
 function setChinese(value:boolean){
  if(props.onChineseChange)props.onChineseChange(value);
  else {try{sessionStorage.setItem(languageKey,value?'on':'off');setOverride(null);window.dispatchEvent(new Event('phrase-language'));}catch{setOverride(value);}}
 }
 function stop(){
  playId.current++;
  audio.current?.pause();audio.current=null;
  if(source.current){try{source.current.stop();}catch{}source.current=null;}
  if(typeof window!=='undefined')window.speechSynthesis?.cancel();
 }
 useEffect(()=>{window.speechSynthesis?.getVoices();return()=>{stop();void ctx.current?.close().catch(()=>{});ctx.current=null;};},[]);
 function speak(text:string,id:number){
  if(id!==playId.current)return;
  const voice=window.speechSynthesis?.getVoices().find(v=>v.localService&&v.lang.toLowerCase()==='en-us')??window.speechSynthesis?.getVoices().find(v=>v.localService&&v.lang.toLowerCase().startsWith('en'));
  if(!voice){setAudioNote('voice');return;}
  const utterance=new SpeechSynthesisUtterance(text);utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=.82;
  utterance.onerror=()=>{if(id===playId.current)setAudioNote('sound');};
  window.speechSynthesis.speak(utterance);
 }
 async function play(text:string,single=false){
  stop();setAudioNote('');const id=playId.current;
  const clip=clips[text]||(single?clips[text.toLowerCase()]:undefined),cue=single?cues[text.toLowerCase()]:undefined;
  if(clip){try{const player=new Audio(clip);audio.current=player;await player.play();return;}catch{if(id!==playId.current)return;}}
  if(cue){
   try{const ac=ctx.current??(ctx.current=new AudioContext());await ac.resume();let buffer=buffers.current.get(cue.url);
    if(!buffer){const res=await fetch(cue.url);if(!res.ok)throw Error();buffer=await ac.decodeAudioData(await res.arrayBuffer());if(buffers.current.size>=10)buffers.current.delete(buffers.current.keys().next().value!);buffers.current.set(cue.url,buffer);}
    if(id!==playId.current)return;
    const node=ac.createBufferSource();node.buffer=buffer;node.connect(ac.destination);source.current=node;node.start(0,cue.start,cue.end-cue.start);return;
   }catch{if(id!==playId.current)return;}
  }
  speak(text,id);
 }
 function speaker(text:string,single=false,hideText=false){return <button type="button" className={styles.linePlay} aria-label={hideText?'Play the word':'Listen: '+text} onClick={()=>void play(text,single)}><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13"/></svg></button>;}
 function read(text:string,focus?:string){return text.split(token).map((part,i)=>/^[A-Za-z]/.test(part)?<button type="button" key={i} className={styles.word} data-focus={focus===part.toLowerCase()} aria-label={(focus===part.toLowerCase()?'Marked word: ':'Look up ')+part} onClick={()=>{setLookup(part.toLowerCase().replaceAll('’',"'"));void play(part,true);}}>{part}</button>:<span key={i}>{part}</span>);}
 function reset(){stop();setLookup('');setAnswer('');setCorrect(false);setNotice('');setAudioNote('');}
 function open(index:number,replay=false){
  reset();const first=storyLevels[index].questions.findIndex(q=>!progress.questions[q.id]?.correct);
  setLevel(index);setGroup(Math.floor(index/levelsPerGroup));setStep(replay||first<0?0:first);setPage('learn');
 }
 function map(){reset();setPage('map');}
 async function choose(id:string){
  if(lock.current||correct)return;
  lock.current=true;setBusy(true);stop();
  try{
   let ok:boolean;
   if(props.onAnswer)ok=await props.onAnswer(question.id,id);
   else if(props.onProgress){props.onProgress(recordPhraseAnswer(progress,question.id,id));ok=id===question.answer;}
   else throw Error('missing_progress');
   setAnswer(id);setCorrect(ok);setNotice(ok?'correct':'retry');
  }catch{setNotice('connection');}
  finally{lock.current=false;setBusy(false);}
 }
 function next(){reset();if(step===19)setPage('finish');else{setStep(step+1);if(storyCheckpointAfter(chapter.catalogLevel,step+1))setPage('break');}}
 function picture(name:string,size=128,label=name){return <Image className={styles.lessonPicture} src={storyWords[name].image} alt={label} width={size} height={size} sizes={size+'px'}/>;}
 const audioStatus=audioNote&&<p className={styles.audioStatus} role="status">{messages[audioNote][zh?1:0]}</p>;
 const language=<button type="button" role="switch" aria-checked={zh} onClick={()=>setChinese(!zh)}>{zh?'中文提示：開':'Chinese hints: off'}</button>;
 if(page==='earlier')return <LegacyTrailAdventure {...props} chinese={zh} onChineseChange={setChinese} onBack={map}/>;
 if(page==='glowtail')return <div className={styles.classicWrap}>{language}<PhraseAdventure {...props} chinese={zh} listen={speaker} onStop={stop} onBack={()=>open(glowtailIndex)}/>{audioStatus}</div>;
 const selectedDefinition=lookup&&word&&<aside className={styles.card} aria-live="polite" aria-label="Word meaning">
  <Image className={styles.wordPainting} src={contextImage} alt={word.image?lookup:'Example picture'} width={120} height={120} sizes="120px"/>
  <div><small>{word.image?(zh?'單字圖解':'WORD PICTURE'):(zh?'例句配圖':'EXAMPLE PICTURE')}</small><strong>{lookup}</strong><span>{word.en}</span>{zh&&<span lang="zh-Hant">{word.zh}</span>}</div>{speaker(lookup,true)}
 </aside>;
 return <main className={styles.shell} lang="en">
  <header className={styles.top}><div><small>SKYSPRIG / STORY ATLAS</small><h1>Lantern Trail {zh&&<span lang="zh-Hant">燈籠小徑</span>}</h1></div>{language}<button type="button" disabled={busy} onClick={page==='map'?()=>{stop();props.onBack();}:map}>{page==='map'?(zh?'回冒險首頁':'Back to adventure'):(zh?'故事地圖':'Story map')}</button></header>
  {page==='map'?<>
   <p className={styles.lead}>{zh?'從第一個單字開始。每級一個故事，共 20 題。想休息時，可以先回地圖。':'Start with your first words. Each story has 20 questions. Take a break whenever you like.'}</p>
   <nav className={styles.groupTabs} aria-label="Story level ranges">{ranges.map(([en,cn],i)=><button key={en} type="button" aria-pressed={i===group} onClick={()=>setGroup(i)}><small>{i*levelsPerGroup+1}–{Math.min((i+1)*levelsPerGroup,storyLevels.length)}</small>{zh?cn:en}</button>)}</nav>
   <div className={styles.grid}>{storyLevels.slice(group*levelsPerGroup,(group+1)*levelsPerGroup).map(l=><button type="button" className={styles.tile} key={l.catalogLevel} onClick={()=>open(l.level-1)}><span className={styles.tilePictures}>{l.beats.slice(0,3).map(beat=><Image key={beat.word} src={storyWords[beat.word].image} alt="" width={96} height={96} sizes="96px"/>)}</span><span className={styles.tileBody}><small>LEVEL {String(l.level).padStart(2,'0')}{l.level===1&&(zh?' · 零基礎起點':' · START HERE')}{l.catalogLevel>30&&(zh?' · 銜接關':' · BRIDGE')}</small><strong>{zh?l.zh:l.title}</strong><b>{finished(l.level-1)} / 20</b>{l.catalogLevel===27&&<span>{zh?'延伸故事：幫 Glowtail 回家':'Side story: Help Glowtail Get Home'}</span>}</span></button>)}</div>
  </>:<>
   <div className={styles.strip}><strong>Level {chapter.level} · {zh?chapter.zh:chapter.title}</strong><span>{finished(level)} / 20</span></div>
   {page==='learn'?<section className={styles.panel}>
    <h2>{bridge?(zh?'先複習五個熟悉的字':'Review five familiar words'):(zh?'故事開始前，先認識五個字':'Meet five words before the story')}</h2><p>{read(chapter.opening)} {speaker(chapter.opening)}</p>{zh&&<p lang="zh-Hant">{chapter.intro}</p>}{selectedDefinition}
    <div className={styles.studyGrid}>{chapter.beats.map(beat=><article key={beat.word}>{picture(beat.word,112)}<strong>{beat.word}</strong><span>{storyWords[beat.word].en}</span>{zh&&<span lang="zh-Hant">{storyWords[beat.word].zh}</span>}{speaker(beat.word,true)}</article>)}</div>
    <button type="button" className={styles.next} onClick={()=>{reset();setPage('quiz');}}>{step?(zh?'繼續答題':'Continue'):(zh?'開始故事':'Start the story')} →</button>
    {starter&&<small className={styles.audioCredits}><a href="/assets/cultivation/lantern-level1-voice-v1/CREDITS.txt" target="_blank" rel="noreferrer">{zh?'發音來源':'Pronunciation credits'}</a></small>}
    {chapter.catalogLevel===27&&<div className={styles.sideStory}><div><small>{zh?'延伸故事':'SIDE STORY'}</small><strong>{zh?'幫 Glowtail 回家':'Help Glowtail Get Home'}</strong><span>{phraseLessonProgress(progress).correct} / 30</span></div><button type="button" onClick={()=>{reset();setPage('glowtail');}}>{zh?'進入故事':'Open story'} →</button></div>}
    {chapter.catalogLevel===30&&<div className={styles.sideStory}><div><small>{zh?'故事回顧':'STORY REVIEW'}</small><strong>{zh?'重訪早期的十段旅程':'Revisit the earlier chapters'}</strong></div><button type="button" onClick={()=>{reset();setPage('earlier');}}>{zh?'重訪':'Revisit'} →</button></div>}
   </section>:page==='quiz'?<section className={styles.panel} aria-busy={busy}>
    <small>{storyStages[mode][zh?1:0]} · {starter&&mode===0?`${step+1} / 10`:`${step%5+1} / 5`}</small>
    <h2>{labels[mode][zh?1:0]}</h2>
    {mode===0?<div className={styles.exercise}>{speaker(question.beat.word,true,true)}<details><summary>{zh?'需要文字提示？':'Need a word hint?'}</summary>{read(question.beat.word)}</details></div>:mode<3?<div className={styles.exercise}>{picture(question.beat.word,160,zh?'題目圖片':'Question picture')}{mode===2&&<p>{read(question.beat.gap)}</p>}</div>:<div className={styles.exercise}><p>{read(question.beat.text,mode===3?question.beat.word:undefined)} {speaker(question.beat.text)}</p>{mode===4&&question.beat.prompt&&<p><strong>{read(question.beat.prompt)}</strong> {speaker(question.beat.prompt)}</p>}</div>}
    {selectedDefinition}
    <div className={pictureOptions?styles.pictureChoices:styles.textChoices} aria-label="Answer choices">{question.choices.map(choice=>{
     const select=<button type="button" key={choice.id} data-answer-choice disabled={busy||correct} data-result={answer===choice.id?(correct?'yes':'retry'):''} onClick={()=>void choose(choice.id)}>{pictureOptions?picture(choice.word):choice.word}</button>;
     return starter||bridge?<div className={styles.listenChoice} key={choice.id}>{select}{speaker(choice.word,true)}</div>:select;
    })}</div>
    <p role="status" className={styles.quizFeedback}>{busy?(zh?'正在確認…':'Checking…'):notice?messages[notice][zh?1:0]:null}</p>
    {correct&&<div className={styles.storyBeat}>{mode<3&&<p>{read(starter&&mode===0?question.beat.word:question.beat.text)} {speaker(starter&&mode===0?question.beat.word:question.beat.text,starter&&mode===0)}</p>}{zh&&<p lang="zh-Hant">{starter&&mode===0?storyWords[question.beat.word].zh:question.beat.zh}</p>}<button type="button" className={styles.next} onClick={next}>{step===19?(zh?'完成故事':'Finish the story'):(zh?'下一題':'Next')} →</button></div>}
    {!correct&&<button type="button" className={styles.reviewButton} disabled={busy} onClick={()=>{reset();setPage('learn');}}>{zh?'複習五個字':'Review the five words'}</button>}
   </section>:<section className={styles.end}>
    <h2>{page==='finish'?(zh?'故事完成！':'Story complete!'):halfway?(zh?'聽完 10 題了！':'You finished 10 listening questions!'):(zh?'完成一小段！':'Nice work!')}</h2>
    <p>{page==='finish'?(zh?'你可以重玩，也可以去下一級。':'Play again or start the next story.'):halfway?(zh?'可以先回地圖休息。準備好了，再從第 11 題開始認單字。':'Take a break. Come back to question 11 to read the words.'):(zh?'你可以休息一下，也可以繼續。':'Take a break, or keep going.')}</p>
    {page==='break'?<button type="button" className={styles.next} onClick={()=>setPage('quiz')}>{zh?'繼續故事':'Continue the story'} →</button>:<><button type="button" onClick={()=>open(level,true)}>{zh?'再玩一次':'Play again'}</button>{level<storyLevels.length-1&&<button type="button" className={styles.next} onClick={()=>open(level+1)}>{zh?'下一級':'Next level'} →</button>}</>}
    <button type="button" onClick={map}>{zh?'回故事地圖':'Back to story map'}</button>
   </section>}
  </>}
  {audioStatus}
 </main>;
}
