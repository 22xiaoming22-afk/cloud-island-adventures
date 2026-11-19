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
import styles from './TrailAdventure.module.css';

type Cue={url:string;start:number;end:number};
const cues:Record<string,Cue>={...extraRecordings,...wordRecordings};
const clips:Record<string,string>={...existingAudio,...recordings,...reviewedAudio};
const marinWords:Record<string,string>=marinAudio.words;
const marinLines:Record<string,string>=marinAudio.lines;
const levelsPerGroup=6;
const ranges=[['First words','認識生活單字'],['Small sentences','讀懂短句'],['Everyday questions','生活問句'],['Help a friend','幫朋友解決問題'],['Around the island','探索雲島'],['Find the clues','聽懂線索'],['Lantern stories','情境故事']];
const glowtailIndex=storyLevels.findIndex(l=>l.catalogLevel===27);
const labels=[['Listen. Pick a picture.','聽一聽，選圖片。'],['Look. Pick the word.','看圖片，選單字。'],['Fill in the blank.','看圖，選字補句。'],['Pick a picture for the marked word.','讀句子，為畫線的字選圖片。'],['Listen to the clues. Pick a picture.','聽兩句線索，選一張圖。'],['Listen to the sentence. Pick a picture.','聽完整短句，選圖片。']];
const firstClueHelp:Readonly<Record<number,readonly string[]>>={
 31:['接下來要打開什麼？','接下來要拿什麼？','接下來要拿起什麼？','接下來要走到哪裡？','要把它放進哪裡？'],
 32:['用什麼可以不被淋濕？','狐狸可以喝什麼？','什麼能讓小狗暖和？','什麼能幫我們找路？','什麼能照亮四周？'],
 33:['椅子下面有什麼？','大門旁邊有什麼？','桌上有什麼？','牆邊有什麼？','樹旁邊有什麼？'],
};
const messages={
 correct:['You found it!','答對了！'],retry:['Look at the picture or listen again.','再看看圖片，或聽一次。'],
 connection:['Not saved yet. Check your connection and try again.','這次作答尚未確認。請確認連線再試一次。'],
 sound:['The recording did not play. Tap to try again.','音檔沒有播出，再點一次試試。'],
} as const;
const token=/([A-Za-z]+(?:['’][A-Za-z]+)*)/g;
const wordKey=(value:string)=>value.toLowerCase().replaceAll('’',"'");
export function StoryTrailAdventure(props:TrailProps){
 const [preference,setPreference]=useChineseHints();
 const zh=props.chinese??preference;
 const t=(en:string,cn:string)=>bilingual(zh,en,cn);
 const [group,setGroup]=useState(0),[level,setLevel]=useState(0),[step,setStep]=useState(0);
 const [page,setPage]=useState<'map'|'learn'|'quiz'|'break'|'finish'|'glowtail'|'earlier'>('map');
 const [lookup,setLookup]=useState(''),[answer,setAnswer]=useState('');
 const [notice,setNotice]=useState<''|'correct'|'retry'|'connection'>(''),[audioNote,setAudioNote]=useState<''|'sound'>('');
 const [correct,setCorrect]=useState(false),[busy,setBusy]=useState(false);
 const lock=useRef(false),playId=useRef(0),audio=useRef<HTMLAudioElement|null>(null);
 const ctx=useRef<AudioContext|null>(null),source=useRef<AudioBufferSourceNode|null>(null),buffers=useRef(new Map<string,AudioBuffer>());
 const progress=normalizePhraseProgress(props.progress),chapter=storyLevels[level],question=chapter.questions[step];
 const bridge=chapter.catalogLevel>30,starter=storyQuestionMode(chapter.catalogLevel,1)===0,mode=storyQuestionMode(chapter.catalogLevel,question.stage);
 const pictureOptions=mode===0||mode>=3, halfway=starter&&step===10&&page==='break';
 const listeningSentence=mode===5?question.listeningSentence:undefined;
 const clueHelp=mode===4?firstClueHelp[chapter.level]?.[step%5]:undefined;
 const word=storyGloss[lookup],contextImage=word?.image||storyWords[question.beat.word].image;
 const finished=(index:number)=>storyLevels[index].questions.filter(row=>progress.questions[row.id]?.correct).length;
 function setChinese(value:boolean){
  if(props.onChineseChange)props.onChineseChange(value);
  else setPreference(value);
 }
 function stop(){
  playId.current++;
  audio.current?.pause();audio.current=null;
  if(source.current){try{source.current.stop();}catch{}source.current=null;}
 }
 useEffect(()=>()=>{stop();void ctx.current?.close().catch(()=>{});ctx.current=null;},[]);
 async function play(text:string,single=false){
  stop();setAudioNote('');const id=playId.current;
  const key=wordKey(text);
  const clip=single?(marinWords[key]??clips[key]??clips[text]):(marinLines[text]??clips[text]);
  const cue=single?cues[key]:undefined;
  if(clip){try{const player=new Audio(clip);audio.current=player;await player.play();return;}catch{if(id!==playId.current)return;}}
  if(cue){
   try{const ac=ctx.current??(ctx.current=new AudioContext());await ac.resume();let buffer=buffers.current.get(cue.url);
    if(!buffer){const res=await fetch(cue.url);if(!res.ok)throw Error();buffer=await ac.decodeAudioData(await res.arrayBuffer());if(buffers.current.size>=10)buffers.current.delete(buffers.current.keys().next().value!);buffers.current.set(cue.url,buffer);}
    if(id!==playId.current)return;
    const node=ac.createBufferSource();node.buffer=buffer;node.connect(ac.destination);source.current=node;node.start(0,cue.start,cue.end-cue.start);return;
   }catch{if(id!==playId.current)return;}
  }
  if(id===playId.current)setAudioNote('sound');
 }
 function speaker(text:string,single=false,hideText=false){return <button type="button" className={styles.linePlay} aria-label={hideText?(single?'Play the word':'Play the sentence'):'Listen: '+text} onClick={()=>void play(text,single)}><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13"/></svg></button>;}
 function read(text:string,focus?:string){return text.split(token).map((part,i)=>/^[A-Za-z]/.test(part)?<button type="button" key={i} className={styles.word} data-focus={focus===wordKey(part)} aria-label={(focus===wordKey(part)?'Marked word: ':'Look up ')+part} onClick={()=>{setLookup(wordKey(part));void play(part,true);}}>{part}</button>:<span key={i}>{part}</span>);}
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
 const audioStatus=audioNote&&<p className={styles.audioStatus} role="status">{t(...messages[audioNote])}</p>;
 const language=<ChineseHintsSwitch enabled={zh} onChange={setChinese}/>;
 if(page==='earlier')return <LegacyTrailAdventure {...props} chinese={zh} onChineseChange={setChinese} onBack={map}/>;
 if(page==='glowtail')return <div className={styles.classicWrap}>{language}<PhraseAdventure {...props} chinese={zh} listen={speaker} onStop={stop} onBack={()=>open(glowtailIndex)}/>{audioStatus}</div>;
 const selectedDefinition=lookup&&word&&<aside className={styles.card} aria-live="polite" aria-label="Word meaning">
  <Image className={styles.wordPainting} src={contextImage} alt={word.image?lookup:'Example picture'} width={120} height={120} sizes="120px"/>
  <div><small>{word.image?t('WORD PICTURE','單字圖解'):t('EXAMPLE PICTURE','例句配圖')}</small><strong>{lookup}</strong><span>{word.en}</span>{zh&&(page!=='quiz'||correct)&&<span lang="zh-Hant">{word.zh}</span>}</div>{speaker(lookup,true)}
 </aside>;
 return <main className={styles.shell} lang="en">
  <header className={styles.top}><div><small>{t('SKYSPRIG / STORY ATLAS','故事地圖')}</small><h1>Lantern Trail {zh&&<span lang="zh-Hant">燈籠小徑</span>}</h1></div>{language}<button type="button" disabled={busy} onClick={page==='map'?()=>{stop();props.onBack();}:map}>{page==='map'?t('Back to adventure','回冒險首頁'):t('Story map','故事地圖')}</button></header>
  {page==='map'?<>
   <p className={styles.lead}>{t('Start with your first words. Each story has 20 questions. Take a break whenever you like.','從第一個單字開始。每級一個故事，共 20 題。想休息時，可以先回地圖。')}</p>
   <p className={styles.lead}>{t('From Level 7, you will also read words and short sentences.','第 7 關起會讀單字和短句。還不會認字，可以先練第 1–6 關。')}</p>
   <small className={styles.audioCredits}>{t('English recordings include AI-generated audio.','英文配音含 AI 生成音檔。')}</small>
   <nav className={styles.groupTabs} aria-label={zh?'Story level ranges · 故事分級':'Story level ranges'}>{ranges.map(([en,cn],i)=><button key={en} type="button" aria-pressed={i===group} onClick={()=>setGroup(i)}><small>{i*levelsPerGroup+1}–{Math.min((i+1)*levelsPerGroup,storyLevels.length)}</small>{t(en,cn)}</button>)}</nav>
   <div className={styles.grid}>{storyLevels.slice(group*levelsPerGroup,(group+1)*levelsPerGroup).map(l=><button type="button" className={styles.tile} key={l.catalogLevel} onClick={()=>open(l.level-1)}><span className={styles.tilePictures}>{l.beats.slice(0,3).map(beat=><Image key={beat.word} src={storyWords[beat.word].image} alt="" width={96} height={96} sizes="96px"/>)}</span><span className={styles.tileBody}><small>{t('LEVEL '+String(l.level).padStart(2,'0'),'第 '+l.level+' 級')}{l.level===1&&<> · {t('START HERE','零基礎起點')}</>}{l.catalogLevel>30&&<> · {t('BRIDGE','銜接關')}</>}</small><strong>{t(l.title,l.zh)}</strong><b>{finished(l.level-1)} / 20</b>{l.catalogLevel===27&&<span>{t('Side story: Help Glowtail Get Home','延伸故事：幫 Glowtail 回家')}</span>}</span></button>)}</div>
  </>:<>
   <div className={styles.strip}><strong>{t('Level '+chapter.level+' · '+chapter.title,'第 '+chapter.level+' 級 · '+chapter.zh)}</strong><span>{finished(level)} / 20</span></div>
   {page==='learn'?<section className={styles.panel}>
    <h2>{bridge?t('Review five familiar words','先複習五個熟悉的字'):t('Meet five words before the story','故事開始前，先認識五個字')}</h2><p>{read(chapter.opening)} {speaker(chapter.opening)}</p>{zh&&<p lang="zh-Hant">{chapter.intro}</p>}{selectedDefinition}
    <div className={styles.studyGrid}>{chapter.beats.map(beat=><article key={beat.word}>{picture(beat.word,112)}<strong>{beat.word}</strong><span>{storyWords[beat.word].en}</span>{zh&&<span lang="zh-Hant">{storyWords[beat.word].zh}</span>}{speaker(beat.word,true)}</article>)}</div>
    <button type="button" className={styles.next} onClick={()=>{reset();setPage('quiz');}}>{step?t('Continue','繼續答題'):t('Start the story','開始故事')} →</button>
    {starter&&<small className={styles.audioCredits}><a href="/assets/cultivation/lantern-level1-voice-v1/CREDITS.txt" target="_blank" rel="noreferrer">{t('Pronunciation credits','發音來源')}</a></small>}
    {chapter.catalogLevel===27&&<div className={styles.sideStory}><div><small>{t('SIDE STORY','延伸故事')}</small><strong>{t('Help Glowtail Get Home','幫 Glowtail 回家')}</strong><span>{phraseLessonProgress(progress).correct} / 30</span></div><button type="button" onClick={()=>{reset();setPage('glowtail');}}>{t('Open story','進入故事')} →</button></div>}
    {chapter.catalogLevel===30&&<div className={styles.sideStory}><div><small>{t('ADVANCED STORY REVIEW','進階故事回顧')}</small><strong>{t('Revisit the earlier chapters','重訪早期的十段旅程')}</strong></div><button type="button" onClick={()=>{reset();setPage('earlier');}}>{t('Revisit','重訪')} →</button></div>}
   </section>:page==='quiz'?<section className={styles.panel} aria-busy={busy}>
    <small>{t(storyStages[mode][0],storyStages[mode][1])} · {starter&&mode===0?`${step+1} / 10`:`${step%5+1} / 5`}</small>
    <h2>{t(labels[mode][0],labels[mode][1])}</h2>
    {listeningSentence?<div className={styles.exercise} data-listen-sentence>{speaker(listeningSentence.text,false,true)}<details><summary>{t('Show the sentence','顯示短句')}</summary><p>{read(listeningSentence.text)}</p></details></div>:mode===0?<div className={styles.exercise}>{speaker(question.beat.word,true,true)}<details><summary>{t('Need a word hint?','需要文字提示？')}</summary>{read(question.beat.word)}</details></div>:mode<3?<div className={styles.exercise}>{picture(question.beat.word,160,zh?'Question picture · 題目圖片':'Question picture')}{mode===2&&<p>{read(question.beat.gap)}</p>}</div>:<div className={styles.exercise}><p>{read(question.beat.text,mode===3?question.beat.word:undefined)} {speaker(question.beat.text)}</p>{mode===4&&question.beat.prompt&&<p><strong>{read(question.beat.prompt)}</strong> {speaker(question.beat.prompt)}</p>}</div>}
    {clueHelp&&<details lang="zh-Hant"><summary>中文聽力提示</summary><p>先聽兩句線索，再想想：{clueHelp}</p></details>}
    {selectedDefinition}
    <div className={pictureOptions?styles.pictureChoices:styles.textChoices} aria-label="Answer choices">{question.choices.map(choice=>{
     const select=<button type="button" key={choice.id} data-answer-choice disabled={busy||correct} data-result={answer===choice.id?(correct?'yes':'retry'):''} onClick={()=>void choose(choice.id)}>{pictureOptions?picture(choice.word):choice.word}</button>;
     return <div className={styles.listenChoice} key={choice.id}>{select}{speaker(choice.word,true)}</div>;
    })}</div>
    <p role="status" className={styles.quizFeedback}>{busy?t('Checking…','正在確認…'):notice?t(messages[notice][0],messages[notice][1]):null}</p>
    {correct&&<div className={styles.storyBeat}>{listeningSentence?<p>{read(listeningSentence.text)} {speaker(listeningSentence.text)}</p>:mode<3&&<p>{read(starter&&mode===0?question.beat.word:question.beat.text)} {speaker(starter&&mode===0?question.beat.word:question.beat.text,starter&&mode===0)}</p>}{zh&&<p lang="zh-Hant">{starter&&mode===0?storyWords[question.beat.word].zh:listeningSentence?.zh??question.beat.zh}</p>}<button type="button" className={styles.next} onClick={next}>{step===19?t('Finish the story','完成故事'):t('Next','下一題')} →</button></div>}
    {!correct&&<button type="button" className={styles.reviewButton} disabled={busy} onClick={()=>{reset();setPage('learn');}}>{t('Review the five words','複習五個字')}</button>}
   </section>:<section className={styles.end}>
    <h2>{page==='finish'?t('Story complete!','故事完成！'):halfway?t('You finished 10 listening questions!','聽完 10 題了！'):t('Nice work!','完成一小段！')}</h2>
    <p>{page==='finish'?t('Play again or start the next story.','你可以重玩，也可以去下一級。'):halfway?t('Take a break. Come back to question 11 to read the words.','可以先回地圖休息。準備好了，再從第 11 題開始認單字。'):t('Take a break, or keep going.','你可以休息一下，也可以繼續。')}</p>
    {page==='break'?<button type="button" className={styles.next} onClick={()=>setPage('quiz')}>{t('Continue the story','繼續故事')} →</button>:<><button type="button" onClick={()=>open(level,true)}>{t('Play again','再玩一次')}</button>{level<storyLevels.length-1&&<button type="button" className={styles.next} onClick={()=>open(level+1)}>{t('Next level','下一級')} →</button>}</>}
    <button type="button" onClick={map}>{t('Back to story map','回故事地圖')}</button>
   </section>}
  </>}
  {audioStatus}
 </main>;
}
