'use client';

import Image from 'next/image';
import {useEffect,useRef,useState} from 'react';
import {bilingual,ChineseHintsSwitch,useChineseHints} from '../Adventure/ChineseHints';
import {normalizePhraseProgress,phraseLessonProgress,recordPhraseAnswer} from './content.mjs';
import {storyCheckpointAfter,storyLevels,storyQuestionMode,storyStages,storyWords} from './storyTrail.mjs';
import {storyGloss} from './storyTrailGloss.mjs';
import {LegacyTrailAdventure,type TrailProps} from './TrailAdventure';
import {PhraseAdventure} from './PhraseAdventure';
import recordings from './phraseLineAudio.json';
import wordRecordings from './trailWordAudio.json';
import extraRecordings from './trailExtraAudio.json';
import existingAudio from './storyTrailExistingAudio.json';
import marinAudio from './storyTrailMarinAudio.json';
import reviewedAudio from './storyTrailReviewedAudio.json';
import curriculumAudio from './storyTrailCurriculumAudio.json';
import wordTimings from './storyTrailWordTimings.json';
import styles from './TrailAdventure.module.css';

type Cue={url:string;start:number;end:number};
const cues:Record<string,Cue>={...extraRecordings,...wordRecordings};
const clips:Record<string,string>={...existingAudio,...recordings,...reviewedAudio};
const marinWords:Record<string,string>={...marinAudio.words,...curriculumAudio.words};
const marinLines:Record<string,string>={...marinAudio.lines,...curriculumAudio.lines};
const soundRounds=[
 ['cat','cup','dog'],['cup','dog','car'],['car','cat','dog'],['cat','dog','car'],
 ['cup','cat','dog'],['car','dog','cup'],['cat','cup','dog'],['cup','dog','cat'],
];
const spellRounds=['cat','dog','cup','dog','cup','cat'];
const storyTimings:Record<string,{url:string;times:number[][]}>=wordTimings;
const levelsPerGroup=6;
const ranges=[['First words','認識生活單字'],['Small sentences','讀懂短句'],['Everyday questions','生活問句'],['Help a friend','幫朋友解決問題'],['Around the island','探索雲島'],['Find the clues','聽懂線索'],['Lantern stories','情境故事']];
const glowtailIndex=storyLevels.findIndex(l=>l.catalogLevel===27);
const labels=[['Listen. Pick a picture.','聽一聽，選圖片。'],['Look. Pick the word.','看圖片，選單字。'],['Fill in the blank.','看圖，選字補句。'],['Pick a picture for the marked word.','讀句子，為畫線的字選圖片。'],['Listen to the clues. Pick a picture.','聽兩句線索，選一張圖。'],['Listen to the sentence. Pick a picture.','聽完整短句，選圖片。']];
const messages={
 correct:['You found it!','答對了！'],retry:['Look at the picture or listen again.','再看看圖片，或聽一次。'],
 connection:['Not saved yet. Check your connection and try again.','這次作答尚未確認。請確認連線再試一次。'],
 sound:['The recording did not play. Tap to try again.','音檔沒有播出，再點一次試試。'],
} as const;
const token=/([A-Za-z]+(?:['’][A-Za-z]+)*)/g;
const wordKey=(value:string)=>value.toLowerCase().replaceAll('’',"'");
function WordText({text,focus,onWord}:{text:string;focus?:string;onWord:(word:string)=>void}){
 return <>{text.split(token).map((part,i)=>{
  if(!/^[A-Za-z]/.test(part))return <span key={i}>{part}</span>;
  const selected=wordKey(part)===focus;
  const control=<button type="button" className={styles.word} aria-label={'Hear '+part} onClick={()=>onWord(part)}>{part}</button>;
  return selected?<mark className={styles.quizMark} key={i}>{control}</mark>:<span key={i}>{control}</span>;
 })}</>;
}
export function StoryTrailAdventure(props:TrailProps){
 const [preference,setPreference]=useChineseHints();
 const zh=props.chinese??preference;
 const t=(en:string,cn:string)=>bilingual(zh,en,cn);
 const [group,setGroup]=useState(0),[level,setLevel]=useState(0),[step,setStep]=useState(0);
 const [page,setPage]=useState<'map'|'learn'|'quiz'|'break'|'finish'|'glowtail'|'earlier'|'phonics'|'story'>('map');
 const [storyLine,setStoryLine]=useState(0),[storyCharacter,setStoryCharacter]=useState(-1);
 const storyTimer=useRef<ReturnType<typeof setTimeout>|null>(null),storyFrame=useRef<number|null>(null);
 const [phonics,setPhonics]=useState<'6A'|'6B'>('6A'),[round,setRound]=useState(0);
 const [phonicsAnswer,setPhonicsAnswer]=useState(''),[placed,setPlaced]=useState<number[]>([]);
 const [phonicsRetry,setPhonicsRetry]=useState(false),[phonicsDone,setPhonicsDone]=useState(false);
 const [lookup,setLookup]=useState(''),[answer,setAnswer]=useState('');
 const [notice,setNotice]=useState<''|'correct'|'retry'|'connection'>(''),[audioNote,setAudioNote]=useState<''|'sound'>('');
 const [correct,setCorrect]=useState(false),[busy,setBusy]=useState(false);
 const lock=useRef(false),playId=useRef(0),audio=useRef<HTMLAudioElement|null>(null);
 const attempts=useRef(new Map<number,{step:number;answer:string}>());
 const ctx=useRef<AudioContext|null>(null),source=useRef<AudioBufferSourceNode|null>(null),buffers=useRef(new Map<string,AudioBuffer>());
 const progress=normalizePhraseProgress(props.progress),chapter=storyLevels[level],question=chapter.questions[step];
 const bridge=chapter.catalogLevel>30,starter=storyQuestionMode(chapter.catalogLevel,1)===0,mode=storyQuestionMode(chapter.catalogLevel,question.stage);
 const pictureOptions=mode===0||mode>=3, halfway=starter&&step===10&&page==='break';
 const listeningSentence=mode===5?question.listeningSentence:undefined;
 const isListening=mode===0||mode===4||mode===5;
 const word=storyGloss[lookup],contextImage=word?.image||storyWords[question.beat.word].image;
 const finished=(index:number)=>storyLevels[index].questions.filter(row=>progress.questions[row.id]?.correct).length;
 const advancedOpen=finished(19)===storyLevels[19].questions.length;
 function setChinese(value:boolean){
  if(props.onChineseChange)props.onChineseChange(value);
  else setPreference(value);
 }
 function stop(){
  playId.current++;
  if(storyFrame.current!==null){cancelAnimationFrame(storyFrame.current);storyFrame.current=null;}
  if(storyTimer.current!==null){clearTimeout(storyTimer.current);storyTimer.current=null;}
  audio.current?.pause();audio.current=null;
  if(source.current){try{source.current.stop();}catch{}source.current=null;}
 }
 useEffect(()=>()=>{stop();void ctx.current?.close().catch(()=>{});ctx.current=null;},[]);
 async function play(text:string,single=false,followingLine?:string){
  stop();setAudioNote('');const id=playId.current;
  const key=wordKey(text);
  const clip=single?(marinWords[key]??clips[key]??clips[text]):(marinLines[text]??clips[text]);
  const cue=single?cues[key]:undefined;
  if(clip){
   try{
    const player=new Audio(clip);audio.current=player;
    if(followingLine)player.onended=()=>{
     if(id!==playId.current)return;
     const followingClip=marinLines[followingLine]??clips[followingLine];
     if(!followingClip){setAudioNote('sound');return;}
     player.onended=null;
     player.src=followingClip;
     void player.play().catch(()=>{if(id===playId.current)setAudioNote('sound');});
    };
    await player.play();return;
   }catch{if(id!==playId.current)return;}
  }
  if(cue){
   try{const ac=ctx.current??(ctx.current=new AudioContext());await ac.resume();let buffer=buffers.current.get(cue.url);
    if(!buffer){const res=await fetch(cue.url);if(!res.ok)throw Error();buffer=await ac.decodeAudioData(await res.arrayBuffer());if(buffers.current.size>=10)buffers.current.delete(buffers.current.keys().next().value!);buffers.current.set(cue.url,buffer);}
    if(id!==playId.current)return;
    const node=ac.createBufferSource();node.buffer=buffer;node.connect(ac.destination);source.current=node;node.start(0,cue.start,cue.end-cue.start);return;
   }catch{if(id!==playId.current)return;}
  }
  if(id!==playId.current)return;
  setAudioNote('sound');
 }
 function openPhonics(kind:'6A'|'6B'){
  reset();setPhonics(kind);setRound(0);setPhonicsAnswer('');setPlaced([]);setPhonicsRetry(false);setPhonicsDone(false);setPage('phonics');
 }
 function nextPhonics(){
  stop();
  if(round+1===(phonics==='6A'?soundRounds.length:spellRounds.length)){
   if(props.phonicsSaveKey)try{localStorage.setItem('skysprig.lantern-phonics.v1:'+props.phonicsSaveKey+':'+phonics,'done');}catch{/* Local practice continues when storage is disabled. */}
   setPhonicsDone(true);return;
  }
  setRound(round+1);setPlaced([]);setPhonicsAnswer('');setPhonicsRetry(false);
 }
 function spell(index:number,position=placed.length){
  const word=spellRounds[round],letters=[...word.slice(1),word[0]];
  if(placed.includes(index)||position!==placed.length||placed.length===3)return;
  if(letters[index]!==word[position]){setPhonicsRetry(true);return;}
  setPhonicsRetry(false);setPlaced([...placed,index]);
  if(position===2)void play(word,true);
 }
 function speaker(text:string,single=false,label?:string){return <button type="button" className={styles.linePlay} aria-label={label??'Listen: '+text} onClick={()=>{if(page==='learn'&&single&&chapter.beats.some(beat=>beat.word===text))props.onStudyWords?.([text]);void play(text,single);}}><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13"/></svg></button>;}
 function hearWord(part:string){setLookup(wordKey(part));void play(part,true);}
 function reset(){stop();setLookup('');setAnswer('');setCorrect(false);setNotice('');setAudioNote('');}
 function showQuestion(index:number,position:number){
  const {catalogLevel,questions}=storyLevels[index];
  const row=questions[position],kind=storyQuestionMode(catalogLevel,row.stage);
  setPage('quiz');
  // Start from the navigation click so browsers that require a gesture allow playback.
  if(kind===0)void play(row.beat.word,true);
  if(kind===4)void play(row.beat.text,false,row.beat.prompt);
  if(kind===5&&row.listeningSentence)void play(row.listeningSentence.text);
 }
 function open(index:number,replay=false){
  reset();const {questions}=storyLevels[index],first=questions.findIndex(q=>!progress.questions[q.id]?.correct);
  // A replay has its own position; lifetime completion cannot tell us where it paused.
  const pending=replay?undefined:attempts.current.get(index)??(
   first>=0&&questions.some(q=>progress.questions[q.id])?{step:first,answer:''}:undefined
  );
  setLevel(index);setGroup(Math.floor(index/levelsPerGroup));setStep(pending?.step??0);
  if(pending){
   attempts.current.set(index,pending);
   if(pending.answer){setAnswer(pending.answer);setCorrect(true);setNotice('correct');}
  }
  if(!pending)setPage('learn');
  else if(pending.answer)setPage('quiz');
  else showQuestion(index,pending.step);
 }
 function beginQuiz(){props.onStudyWords?.(chapter.beats.map(beat=>beat.word));reset();attempts.current.set(level,{step,answer:''});showQuestion(level,step);}
 function map(){reset();setPage('map');}
 async function choose(id:string){
  if(lock.current||correct)return;
  lock.current=true;setBusy(true);stop();
  try{
   let ok:boolean;
   if(props.onAnswer)ok=await props.onAnswer(question.id,id);
   else if(props.onProgress){props.onProgress(recordPhraseAnswer(progress,question.id,id));ok=id===question.answer;}
   else throw Error('missing_progress');
   props.onWordAnswer?.(question.beat.word,ok);
   setAnswer(id);setCorrect(ok);setNotice(ok?'correct':'retry');
   if(ok)attempts.current.set(level,{step,answer:id});
  }catch{setNotice('connection');}
  finally{lock.current=false;setBusy(false);}
 }
 function playStory(index:number,line=0,previousPlayer?:HTMLAudioElement){
  stop();setPage('story');setStoryLine(line);setStoryCharacter(-1);
  const chapter=storyLevels[index],beat=chapter.beats[line],id=playId.current;
  function advance(duration=0){
   if(id!==playId.current)return;
   storyTimer.current=setTimeout(()=>{
    if(id!==playId.current)return;
    if(line+1>=chapter.beats.length){stop();setPage('finish');}
    else playStory(index,line+1,previousPlayer??audio.current??undefined);
   },Math.max(500,12000-duration*1000));
  }
  if(typeof Audio==='undefined')return;
  const clip=marinLines[beat.text]??clips[beat.text];
  if(!clip){setAudioNote('sound');advance();return;}
  const player=previousPlayer??new Audio();
  player.src=clip;
  audio.current=player;
  const words=[...beat.text.matchAll(/[A-Za-z]+(?:['’][A-Za-z]+)*/g)];
  const timing=storyTimings[beat.text];
  const ranges=timing?.url===clip?timing.times:[];
  let previous=-1;
  function highlight(){
   if(id!==playId.current||player.paused||player.ended){storyFrame.current=null;return;}
   const at=player.currentTime;
   const next=ranges.findIndex(([start,end])=>at>=start&&at<end);
   const offset=words[next]?.index??-1;
   if(offset!==previous){previous=offset;setStoryCharacter(offset);}
   storyFrame.current=requestAnimationFrame(highlight);
  }
  let ended=false;
  function finish(failed=false){
   if(ended||id!==playId.current)return;
   ended=true;setStoryCharacter(-1);
   if(storyFrame.current!==null){cancelAnimationFrame(storyFrame.current);storyFrame.current=null;}
   if(failed)setAudioNote('sound');
   advance(Number.isFinite(player.duration)?player.duration:0);
  }
  player.onplaying=()=>{if(storyFrame.current===null)highlight();};
  player.onended=()=>finish();
  player.onerror=()=>finish(true);
  void player.play().catch(()=>finish(true));
 }
 function next(){
  reset();
  if(step===chapter.questions.length-1){attempts.current.delete(level);playStory(level);return;}
  const following=step+1;
  attempts.current.set(level,{step:following,answer:''});
  setStep(following);
  if(storyCheckpointAfter(chapter.catalogLevel,following))setPage('break');
  else showQuestion(level,following);
 }
 function picture(name:string,size=128,label=name){return <Image className={styles.lessonPicture} src={storyWords[name].image} alt={label} width={size} height={size} sizes={size+'px'}/>;}
 const audioStatus=audioNote&&<p className={styles.audioStatus} role="status">{t(...messages[audioNote])}</p>;
 const language=<ChineseHintsSwitch enabled={zh} onChange={setChinese}/>;
 if(page==='earlier'&&advancedOpen)return <LegacyTrailAdventure {...props} chinese={zh} onChineseChange={setChinese} onBack={map}/>;
 if(page==='glowtail')return <div className={styles.classicWrap}>{language}<PhraseAdventure {...props} chinese={zh} listen={speaker} onStop={stop} onBack={()=>open(glowtailIndex)}/>{audioStatus}</div>;
 const selectedDefinition=lookup&&word&&<aside className={styles.card} aria-live="polite" aria-label="Word meaning">
  <Image className={styles.wordPainting} src={contextImage} alt={word.image?lookup:'Example picture'} width={120} height={120} sizes="120px"/>
  <div><small>{word.image?t('WORD PICTURE','單字圖解'):t('EXAMPLE PICTURE','例句配圖')}</small><strong>{lookup}</strong><span>{word.en}</span>{zh&&<span lang="zh-Hant">{word.zh}</span>}</div>{speaker(lookup,true)}
 </aside>;
 return <main className={styles.shell} lang="en">
  <header className={styles.top}><div><small>{t('SKYSPRIG / STORY ATLAS','故事地圖')}</small><h1>Lantern Trail {zh&&<span lang="zh-Hant">燈籠小徑</span>}</h1></div>{language}<button type="button" disabled={busy} onClick={page==='map'?()=>{stop();props.onBack();}:map}>{page==='map'?t('Back to adventure','回冒險首頁'):t('Story map','故事地圖')}</button></header>
  {page==='story'?<section className={styles.panel}>
   <h2>{t('Story time','故事時間')}</h2>
   {picture(chapter.beats[storyLine].word,224)}
   <p>{chapter.beats[storyLine].text.split(token).map((part,index,parts)=>{
    const offset=parts.slice(0,index).join('').length;
    return storyCharacter>=offset&&storyCharacter<offset+part.length&&/^[A-Za-z]/.test(part)?<mark key={index}>{part}</mark>:<span key={index}>{part}</span>;
   })}</p>
   <button type="button" onClick={()=>{stop();setPage('finish');}}>{t('Skip story','跳過故事')}</button>
  </section>:page==='phonics'?<section className={styles.panel}>
   <h2>{phonics==='6A'?t('6A · First sounds','6A · 聽開頭的聲音'):t('6B · Build the word','6B · 拼拼看')}</h2>
   {phonicsDone?<><p>{t('Well done!','做得好！')}</p><button type="button" className={styles.next} onClick={()=>phonics==='6A'?openPhonics('6B'):open(6)}>{phonics==='6A'?'6B':t('Level 7','第 7 關')} →</button></>:
    phonics==='6A'?<>
     <p>{t('Listen. Which word starts the same way?','聽一聽，哪個字的開頭一樣？')}</p>
     <button type="button" onClick={()=>void play(soundRounds[round][0],true)}>{t('Listen to the first word','聽第一個字')}</button>
     <div className={styles.pictureChoices}>{soundRounds[round].slice(1).map(choice=><div className={styles.listenChoice} key={choice}>
      <button type="button" onClick={()=>void play(choice,true)} aria-label={'Listen: '+choice}>{picture(choice)}{choice===phonicsAnswer?<><mark>{choice[0]}</mark>{choice.slice(1)}</>:choice}</button>
      <button type="button" disabled={!!phonicsAnswer} onClick={()=>{
       const correct=choice[0]===soundRounds[round][0][0];setPhonicsRetry(!correct);
       if(correct){setPhonicsAnswer(choice);void play(choice,true);}
      }}>{t('Choose','選這個')}</button>
     </div>)}</div>
     {phonicsAnswer&&<button type="button" className={styles.next} onClick={nextPhonics}>{t('Next','下一題')} →</button>}
    </>:<>
     <p>{t('Put the letters in order.','把字母排好。')}</p>
     {picture(spellRounds[round])}<button type="button" onClick={()=>void play(spellRounds[round],true)}>{t('Listen to the word','聽完整單字')}</button>
     <div className={styles.textChoices}>{[0,1,2].map(position=><span key={position} onDragOver={event=>event.preventDefault()} onDrop={event=>{
      event.preventDefault();const tile=event.dataTransfer.getData('text/plain');if(/^[0-2]$/.test(tile))spell(Number(tile),position);
     }} className={styles.phonicsSlot}>{position<placed.length?spellRounds[round][position]:'_'}</span>)}</div>
     <div className={styles.textChoices}>{[...spellRounds[round].slice(1),spellRounds[round][0]].map((letter,index)=><button type="button" key={index} disabled={placed.includes(index)} draggable={!placed.includes(index)} data-result={phonicsRetry&&letter===spellRounds[round][placed.length]?'yes':undefined} onDragStart={event=>event.dataTransfer.setData('text/plain',String(index))} onClick={()=>spell(index)}>{letter}</button>)}</div>
     {placed.length===3&&<button type="button" className={styles.next} onClick={nextPhonics}>{t('Next','下一題')} →</button>}
    </>}
   {phonicsRetry&&<p role="status">{t('Try another one.','換一個試試看。')}</p>}
  </section>:page==='map'?<>
   <p className={styles.lead}>{t('Start with your first words. Each story has 20 questions. Take a break whenever you like.','從第一個單字開始。每級一個故事，共 20 題。想休息時，可以先回地圖。')}</p>
   <p className={styles.lead}>{t('From Level 7, you will also read words and short sentences.','第 7 關起會讀單字和短句。還不會認字，可以先練第 1–6 關。')}</p>
   <nav className={styles.groupTabs} aria-label={zh?'Story level ranges · 故事分級':'Story level ranges'}>{ranges.map(([en,cn],i)=><button key={en} type="button" aria-pressed={i===group} onClick={()=>setGroup(i)}><small>{i*levelsPerGroup+1}–{Math.min((i+1)*levelsPerGroup,storyLevels.length)}</small>{t(en,cn)}</button>)}</nav>
   <div className={styles.grid}>{storyLevels.slice(group*levelsPerGroup,(group+1)*levelsPerGroup).map(l=><article key={l.catalogLevel}><button type="button" className={styles.tile} onClick={()=>open(l.level-1)}><span className={styles.tilePictures}>{l.beats.slice(0,3).map(beat=><Image key={beat.word} src={`/assets/cultivation/lantern-map-v1/${beat.word}.webp`} alt="" width={96} height={96} unoptimized/>)}</span><span className={styles.tileBody}><small>{t('LEVEL '+String(l.level).padStart(2,'0'),'第 '+l.level+' 級')}{l.level===1&&<> · {t('START HERE','零基礎起點')}</>}{l.catalogLevel>30&&<> · {t('BRIDGE','銜接關')}</>}</small><strong>{t(l.title,l.zh)}</strong><b>{finished(l.level-1)} / 20</b>{l.catalogLevel===27&&<span>{t('Side story: Help Glowtail Get Home','延伸故事：幫 Glowtail 回家')}</span>}</span></button>{finished(l.level-1)===l.questions.length&&<button type="button" onClick={()=>{setLevel(l.level-1);playStory(l.level-1);}}>{t('Listen to the story','重聽故事')}</button>}</article>)}</div>
   {group>=3&&<div className={styles.sideStory}><div><small>{t('ADVANCED','進階')}</small><strong>{t('Earlier story review','早期故事回顧')}</strong>{!advancedOpen&&<span>{t('Finish Level 20 to open this review.','完成第 20 關後開放。')}</span>}</div><button type="button" disabled={!advancedOpen} onClick={()=>{reset();setPage('earlier');}}>{t('Revisit','重訪')} →</button></div>}
   {group===0&&<div className={styles.sideStory}><button type="button" onClick={()=>openPhonics('6A')}>{t('6A · First sounds','6A · 聽開頭的聲音')}</button><button type="button" onClick={()=>openPhonics('6B')}>{t('6B · Build the word','6B · 拼拼看')}</button></div>}
  </>:<>
   <div className={styles.strip}><strong>{t('Level '+chapter.level+' · '+chapter.title,'第 '+chapter.level+' 級 · '+chapter.zh)}</strong><span>{finished(level)} / 20</span></div>
   {page==='learn'?<section className={styles.panel}>
    <h2>{bridge?t('Review five familiar words','先複習五個熟悉的字'):t('Meet five words before the story','故事開始前，先認識五個字')}</h2><p>{<WordText text={chapter.opening} onWord={hearWord}/>} {speaker(chapter.opening)}</p>{zh&&<p lang="zh-Hant">{chapter.intro}</p>}{selectedDefinition}
    <div className={styles.studyGrid}>{chapter.beats.map(beat=><article key={beat.word}>{picture(beat.word,112)}<strong>{beat.word}</strong><span>{storyWords[beat.word].en}</span>{zh&&<span lang="zh-Hant">{storyWords[beat.word].zh}</span>}{speaker(beat.word,true)}</article>)}</div>
    <button type="button" className={styles.next} onClick={beginQuiz}>{t('Start the story','開始故事')} →</button>
    {starter&&<small className={styles.audioCredits}><a href="/assets/cultivation/lantern-level1-voice-v1/CREDITS.txt" target="_blank" rel="noreferrer">{t('Pronunciation credits','發音來源')}</a></small>}
    {chapter.catalogLevel===27&&<div className={styles.sideStory}><div><small>{t('SIDE STORY','延伸故事')}</small><strong>{t('Help Glowtail Get Home','幫 Glowtail 回家')}</strong><span>{phraseLessonProgress(progress).correct} / 30</span></div><button type="button" onClick={()=>{reset();setPage('glowtail');}}>{t('Open story','進入故事')} →</button></div>}

   </section>:page==='quiz'?<section className={styles.panel} aria-busy={busy}>
    <small>{t(storyStages[mode][0],storyStages[mode][1])} · {starter&&mode===0?`${step+1} / 10`:`${step%5+1} / 5`}</small>
    <h2>{t(labels[mode][0],labels[mode][1])}</h2>
    {listeningSentence?<div className={styles.exercise} data-listen-sentence>{speaker(listeningSentence.text,false,zh?'播放題目短句':'Play the sentence')}</div>
     :mode===0?<div className={styles.exercise}>{speaker(question.beat.word,true,zh?'播放題目單字':'Play the word')}</div>
     :mode===4?<div className={styles.exercise}>
      <span className={styles.clueControl}>{speaker(question.beat.text,false,zh?'播放線索 1':'Play clue 1')}<span aria-hidden="true">1</span></span>
      {question.beat.prompt&&<span className={styles.clueControl}>{speaker(question.beat.prompt,false,zh?'播放線索 2':'Play clue 2')}<span aria-hidden="true">2</span></span>}
     </div>
     :mode<3?<div className={styles.exercise}>{picture(question.beat.word,160,zh?'Question picture · 題目圖片':'Question picture')}{mode===2&&<p>{chapter.level>=7?<WordText text={question.beat.gap} onWord={hearWord}/>:question.beat.gap}</p>}</div>
     :<div className={styles.exercise}><p>{chapter.level>=7?<WordText text={question.beat.text} focus={question.beat.word} onWord={hearWord}/>:question.beat.text.split(token).map((part,i)=>wordKey(part)===question.beat.word?<mark className={styles.quizMark} key={i}>{part}</mark>:part)}</p></div>}
    <div className={pictureOptions?styles.pictureChoices:styles.textChoices} aria-label="Answer choices">{question.choices.map(choice=>
     <div key={choice.id} className={styles.listenChoice}><button type="button" data-answer-choice disabled={busy||correct} data-result={answer===choice.id?(correct?'yes':'retry'):''} onClick={()=>void choose(choice.id)}>{pictureOptions?picture(choice.word):choice.word}</button>{chapter.level>=7&&<button type="button" className={styles.linePlay} aria-label={'Hear '+choice.word} onClick={()=>void play(choice.word,true)}>🔊</button>}</div>
    )}</div>
    <p role="status" className={styles.quizFeedback}>{busy?t('Checking…','正在確認…'):notice==='retry'&&!isListening?t('Take another look and try again.','再看仔細一點，試一次。'):notice?t(messages[notice][0],messages[notice][1]):null}</p>
    {correct&&<div className={styles.storyBeat}><button type="button" className={styles.next} onClick={next}>{step===chapter.questions.length-1?t('Finish the story','完成故事'):t('Next','下一題')} →</button></div>}
   </section>:<section className={styles.end}>
    <h2>{page==='finish'?t('Story complete!','故事完成！'):halfway?t('You finished 10 listening questions!','聽完 10 題了！'):t('Nice work!','完成一小段！')}</h2>
    <p>{page==='finish'?t('Play again or start the next story.','你可以重玩，也可以去下一級。'):halfway?t('Take a break. Come back to question 11 to read the words.','可以先回地圖休息。準備好了，再從第 11 題開始認單字。'):t('Take a break, or keep going.','你可以休息一下，也可以繼續。')}</p>
    {page==='break'?<button type="button" className={styles.next} onClick={()=>showQuestion(level,step)}>{t('Continue the story','繼續故事')} →</button>:<><button type="button" onClick={()=>open(level,true)}>{t('Play again','再玩一次')}</button>{level<storyLevels.length-1&&<button type="button" className={styles.next} onClick={()=>chapter.level===6?openPhonics('6A'):open(level+1)}>{t('Next level','下一級')} →</button>}</>}
    <button type="button" onClick={map}>{t('Back to story map','回故事地圖')}</button>
    {page==='finish'&&<details className={styles.answerReview} onToggle={event=>{if(!event.currentTarget.open)stop();}}>
     <summary>{t('Review the answers','複習答案與發音')}</summary>
     <ol>{chapter.questions.map(row=>{
      const kind=storyQuestionMode(chapter.catalogLevel,row.stage),entry=storyWords[row.beat.word];
      const line=row.listeningSentence?.text??row.beat.text;
      return <li key={row.id}>
       <div><strong>{row.beat.word}</strong>{speaker(row.beat.word,true)}</div>
       {kind===0||kind===1?<p>{entry.en}{zh&&<> · <span lang="zh-Hant">{entry.zh}</span></>}</p>:<>
        <p>{line} {speaker(line)}</p>
        {kind===4&&row.beat.prompt&&<p>{row.beat.prompt} {speaker(row.beat.prompt)}</p>}
        {zh&&<p lang="zh-Hant">{row.listeningSentence?.zh??row.beat.zh}</p>}
       </>}
      </li>;
     })}</ol>
    </details>}
   </section>}
  </>}
  {audioStatus}
 </main>;
}
