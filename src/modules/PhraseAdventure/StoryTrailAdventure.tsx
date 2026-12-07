'use client';

import Image from 'next/image';
import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {bilingual,ChineseHintsSwitch,useChineseHints} from '../Adventure/ChineseHints';
import {normalizePhraseProgress,phraseLessonProgress,recordPhraseAnswer} from './content.mjs';
import {earlierReviewShownFrom,earlierReviewStory,firstStory,glowtailStory,lifeStoryWords,phonicsAfterStory,storyById,storyCheckpointAfter,storyLevels,storyQuestionMode,storyStages,storyWords} from './storyTrail.mjs';
import {storyGloss} from './storyTrailGloss.mjs';
import {firstSounds,newWordReads,phonicsArt,phonicsBadgeStories,phonicsLetterSound,phonicsReviewStories,phonicsReviews,phonicsVoice,practiceAnswer,spellLetters,spellRounds,type PhonicsPrompt} from './lanternPhonics.mjs';
import {LegacyTrailAdventure,type TrailProps} from './TrailAdventure';
import {useInsights} from '@/modules/Operations/InsightsContext';
import {useActivityArea} from '@/modules/Operations/ActivityPing';
import {PhraseAdventure} from './PhraseAdventure';
import spiritAudio from '../../../outputs/sky-island-preview/rig/spiritVocabularyAudio.mjs';
import recordings from './phraseLineAudio.json';
import wordRecordings from './trailWordAudio.json';
import extraRecordings from './trailExtraAudio.json';
import existingAudio from './storyTrailExistingAudio.json';
import marinAudio from './storyTrailMarinAudio.json';
import reviewedAudio from './storyTrailReviewedAudio.json';
import curriculumAudio from './storyTrailCurriculumAudio.json';
import lifeAudio from './storyTrailLifeAudio.json';
import wordTimings from './storyTrailWordTimings.json';
import styles from './TrailAdventure.module.css';

type Cue={url:string;start:number;end:number};
const cues:Record<string,Cue>={...extraRecordings,...wordRecordings};
const clips:Record<string,string>={...existingAudio,...recordings,...reviewedAudio};
const marinWords:Record<string,string>={...marinAudio.words,...curriculumAudio.words,...lifeAudio.words};
const marinLines:Record<string,string>={...marinAudio.lines,...curriculumAudio.lines,...lifeAudio.lines};
const vowelRounds=[
 {target:'cat',choices:['cat','car']},
 {target:'cup',choices:['cap','cup']},
 {target:'pen',choices:['pen','pin']},
 {target:'pan',choices:['pen','pan']},
 {target:'hat',choices:['hat','hot']},
 {target:'sheep',choices:['ship','sheep']},
 {target:'car',choices:['cat','car']},
 {target:'cap',choices:['cap','cup']},
 {target:'pin',choices:['pen','pin']},
 {target:'pen',choices:['pen','pan']},
 {target:'hot',choices:['hat','hot']},
 {target:'ship',choices:['ship','sheep']},
] as const;
type VowelWord=(typeof vowelRounds)[number]['target'];
// Keep both options in each listening pair in the same Marin voice.
const vowelClips:Record<VowelWord,string>={
 cat:marinWords.cat,car:marinWords.car,
 cap:phonicsVoice.cap,cup:phonicsVoice.cup,pin:phonicsVoice.pin,pen:phonicsVoice.pen,
 pan:phonicsVoice.pan,hat:phonicsVoice.hat,hot:phonicsVoice.hot,ship:phonicsVoice.ship,sheep:phonicsVoice.sheep,
};
// Fixed story IDs keep labels tied to the recorded content when levels move.
const wordReviewStories=new Set([
 'story-trail-1','story-trail-2','story-trail-3','story-trail-31',
 'story-trail-41','story-trail-42','story-trail-43','story-trail-44',
 'story-trail-45','story-trail-46','story-trail-47','story-trail-48','story-trail-49','story-trail-50',
]);
const sentenceReviewStories=new Set([
 'story-trail-32','story-trail-33','story-trail-5','story-trail-34','story-trail-35',
 'story-trail-36','story-trail-37','story-trail-38','story-trail-39','story-trail-40',
]);
const playbackLabels:Record<'words'|'sentences'|'story',{title:readonly [string,string];replay:readonly [string,string]}>={
 words:{title:['Listen to the words','聽聽這關的單字'],replay:['Listen to the words again','重聽單字']},
 sentences:{title:['Listen to the sentences','聽聽這關的短句'],replay:['Listen to the sentences again','重聽短句']},
 story:{title:['Story time','故事時間'],replay:['Listen to the story','重聽故事']},
};
function playbackKind(id:string){
 if(wordReviewStories.has(id))return 'words';
 if(sentenceReviewStories.has(id))return 'sentences';
 return 'story';
}
type PracticeState={chapter:string|null;returnTo:'map'|'finish'|'phonics';index:number;answer:string;retry:boolean};
const emptyBadgeSnapshot=()=>'';
function getBadgeSnapshot(key:string){
 try{return key?localStorage.getItem(key)??'':'';}catch{return '';}
}
function subscribePhonicsBadges(notify:()=>void){
 window.addEventListener('storage',notify);
 return ()=>window.removeEventListener('storage',notify);
}
const storyTimings:Record<string,{url:string;times:number[][]}>=wordTimings;
const groups=[
 ['story-trail-1','First words','認識生活單字'],
 ['story-trail-4','Small sentences','讀懂短句'],
 ['story-trail-34','Everyday questions','生活問句'],
 [earlierReviewShownFrom,'Help a friend','幫朋友解決問題'],
 ['story-trail-18','Around the island','探索雲島'],
 ['story-trail-38','Find the clues','聽懂線索'],
 [glowtailStory,'Lantern stories','情境故事'],
] as const;
const ranges=groups.map(([id,en,zh],index)=>{
 const first=storyById.get(id)!.level;
 const next=groups[index+1];
 const last=next?storyById.get(next[0])!.level-1:storyLevels.length;
 return {en,zh,first,last,levels:storyLevels.slice(first-1,last)};
});
const groupFor=(index:number)=>ranges.findIndex(range=>range.last>index);
const glowtailIndex=storyById.get(glowtailStory)!.level-1;
const earlierReview=storyById.get(earlierReviewStory)!;
const readingStart=storyLevels.find(chapter=>chapter.readingHelp)!.level;
const labels=[['Listen. Pick a picture.','聽一聽，選圖片。'],['Look. Pick the word.','看圖片，選單字。'],['Fill in the blank.','看圖，選字補句。'],['Pick a picture for the marked word.','讀句子，為畫線的字選圖片。'],['Listen to the clues. Pick a picture.','聽兩句線索，選一張圖。'],['Listen to the sentence. Pick a picture.','聽完整短句，選圖片。']];
const messages={
 correct:['You found it!','答對了！'],retry:['Look at the picture or listen again.','再看看圖片，或聽一次。'],
 connection:['Not saved yet. Check your connection and try again.','這次作答尚未確認。請確認連線再試一次。'],
 sound:['The recording did not play. Tap to try again.','音檔沒有播出，再點一次試試。'],
} as const;
type ExampleLine={label:[string,string];text:string;zh:string;word:string;surface?:string};
const readingExamples:Record<string,ExampleLine[]>={
 'story-trail-38':[
  {label:['First','先做什麼？'],text:'Put a seed in the soil.',zh:'把種子放進土裡。',word:'seed'},
  {label:['Then','再做什麼？'],text:'Give it some water.',zh:'再幫它澆點水。',word:'water'},
 ],
 'story-trail-39':[
  {label:['Why?','為什麼？'],text:'I am thirsty.',zh:'我口渴了。',word:'fox'},
  {label:['What helps?','需要什麼？'],text:'Water, please.',zh:'請給我水。',word:'water'},
 ],
 'story-trail-40':[
  {label:['Where is the book?','書在哪裡？'],text:'The book is on the table.',zh:'書在桌子上。',word:'book',surface:'table'},
 ],
};
const independentClozes=new Set(["story-trail-30-12", "story-trail-30-13", "story-trail-30-15", "story-trail-22-12"]);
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
function preSizedLanternArt(src:string){
 return /^\/assets\/cultivation\/lantern-(?:starter-v1|starter-jade-v2|phonics-v1|life-v1)\/[a-z0-9-]+\.webp$/.test(src);
}
function practicePicture(word:string,label=''){
 const src=phonicsArt[word]??storyWords[word].image;
 return <Image className={styles.lessonPicture} src={src} alt={label} width={112} height={112} sizes="112px" unoptimized={preSizedLanternArt(src)}/>;
}
function PhonicsMedal(){
 return <svg aria-hidden="true" viewBox="0 0 32 34" width="26" height="28">
  <path d="m9 17-4 14 7-3 4 4 3-12m4-3 4 14-7-3-4 4-3-12" fill="#a56645" stroke="#d59d67" strokeWidth="1.5"/>
  <circle cx="16" cy="13" r="10" fill="#d6aa63" stroke="#f6d798" strokeWidth="2"/>
  <path d="M16 6l2.1 4.6 5 .5-3.7 3.2 1.1 4.8-4.5-2.4-4.5 2.4 1.1-4.8-3.7-3.2 5-.5z" fill="#fff0ba"/>
 </svg>;
}
const phonicsChoiceClass=(length:number)=>`${styles.pictureChoices} ${length===3?styles.phonicsThreeChoices:styles.vowelChoices}`;
function OnsetPrompt({row,selected,zh,onChoose,onListen}:{row:PhonicsPrompt;selected:string;zh:boolean;onChoose:(word:string)=>void;onListen:(word:string)=>void}){
 const t=(en:string,cn:string)=>bilingual(zh,en,cn);
 return <>
  <p>{t('Listen. Which word starts the same way?','聽一聽，哪個字的開頭一樣？')}</p>
  <button type="button" className={styles.listen} data-action-icon="listen" onClick={()=>onListen(row.word)}>{t('Listen to the first word','聽第一個字')}</button>
  <div className={phonicsChoiceClass(row.choices.length)}>
   {row.choices.map(choice=><div className={styles.listenChoice} key={choice}>
    <button type="button" onClick={()=>onListen(choice)} aria-label={'Listen: '+choice}>{practicePicture(choice)}{selected===choice?<><mark>{choice[0]}</mark>{choice.slice(1)}</>:choice}</button>
    <button type="button" disabled={!!selected} data-result={selected===choice?'yes':undefined} onClick={()=>onChoose(choice)}>{t('Choose','選這個')}</button>
   </div>)}
  </div>
 </>;
}
export function StoryTrailAdventure(props:TrailProps){
 useActivityArea('story');
 const insights=useInsights();
 const [preference,setPreference]=useChineseHints();
 const zh=props.chinese??preference;
 const t=(en:string,cn:string)=>bilingual(zh,en,cn);
 const [group,setGroup]=useState(0),[level,setLevel]=useState(0),[step,setStep]=useState(0);
 const [reviewStep,setReviewStep]=useState<number|null>(null);
 const [page,setPage]=useState<'map'|'learn'|'quiz'|'break'|'finish'|'glowtail'|'earlier'|'phonics'|'phonicsPractice'|'story'|'readingExample'|'sentenceReview'>('map');
 const introducedReading=useRef(new Set<string>());
 const [resumedClozes,setResumedClozes]=useState(false),[sentenceIndex,setSentenceIndex]=useState(0);
 const [storyLine,setStoryLine]=useState(0),[storyCharacter,setStoryCharacter]=useState(-1);
 const storyTimer=useRef<ReturnType<typeof setTimeout>|null>(null),storyFrame=useRef<number|null>(null);
 const [phonics,setPhonics]=useState<'6A'|'6B'>('6A'),[round,setRound]=useState(0);
 const [phonicsAnswer,setPhonicsAnswer]=useState(''),[placed,setPlaced]=useState<number[]>([]);
 const [phonicsRetry,setPhonicsRetry]=useState(false),[phonicsDone,setPhonicsDone]=useState(false);
 const [heardVowel,setHeardVowel]=useState(false);
 const [practice,setPractice]=useState<PracticeState|null>(null);
 const badgeKey=props.phonicsSaveKey?'skysprig.lantern-phonics-badges.v2:'+props.phonicsSaveKey:'';
 const legacyBadgeKey=props.phonicsSaveKey?'skysprig.lantern-phonics-badges.v1:'+props.phonicsSaveKey:'';
 const legacyBadgeSnapshot=useSyncExternalStore(subscribePhonicsBadges,()=>getBadgeSnapshot(legacyBadgeKey),emptyBadgeSnapshot);
 const badgeSnapshot=useSyncExternalStore(subscribePhonicsBadges,()=>getBadgeSnapshot(badgeKey),emptyBadgeSnapshot);
 const [sessionBadges,setSessionBadges]=useState<{key:string;levels:string[]}>({key:'',levels:[]});
 const badgeLevels=new Set([...phonicsBadgeStories(legacyBadgeSnapshot,{legacy:true}),...phonicsBadgeStories(badgeSnapshot),...(sessionBadges.key===badgeKey?sessionBadges.levels:[])]);
 const [lookup,setLookup]=useState(''),[answer,setAnswer]=useState('');
 const [notice,setNotice]=useState<''|'correct'|'retry'|'connection'>(''),[audioNote,setAudioNote]=useState<''|'sound'>('');
 const [correct,setCorrect]=useState(false),[busy,setBusy]=useState(false);
 const lock=useRef(false),playId=useRef(0),audio=useRef<HTMLAudioElement|null>(null);
 const attempts=useRef(new Map<number,{step:number;answer:string}>());
 const ctx=useRef<AudioContext|null>(null),source=useRef<AudioBufferSourceNode|null>(null),buffers=useRef(new Map<string,AudioBuffer>());
 const position=reviewStep??step;
 const reviewing=reviewStep!==null;
 const progress=normalizePhraseProgress(props.progress),chapter=storyLevels[level],question=chapter.questions[position];
 const displayedCorrect=reviewing||correct;
 const displayedAnswer=reviewing?question.answer:answer;
 const displayedNotice=reviewing?'correct':notice;
 const starter=!chapter.readingHelp,mode=storyQuestionMode(chapter.id,question.stage);
 const pictureOptions=mode===0||mode>=3, halfway=starter&&step===10&&page==='break';
 // Teach the exact sentence the child will fill in, including revised and bridge stories.
 const sentenceModel=mode===2?question.beat:mode===1?chapter.questions.find(row=>
  storyQuestionMode(chapter.id,row.stage)===2&&row.beat.word===question.beat.word
 )?.beat:undefined;
 const example=readingExamples[chapter.id];
 const reviewSentences=chapter.questions.filter(row=>storyQuestionMode(chapter.id,row.stage)===2);
 const listeningSentence=mode===5?question.listeningSentence:undefined;
 const isListening=mode===0||mode===4||mode===5;
 const word=storyGloss[lookup],contextImage=word?.image||storyWords[question.beat.word].image;
 const finished=(index:number)=>storyLevels[index].questions.filter(row=>progress.questions[row.id]?.correct).length;
 const advancedOpen=earlierReview.questions.every(row=>progress.questions[row.id]?.correct===true);
 const lastComplete=storyLevels.findLastIndex((story,index)=>finished(index)===story.questions.length);
 const recommended=storyLevels[lastComplete+1];
 const visibleRange=ranges[group];
 const vowelRound=phonics==='6A'&&!phonicsDone?vowelRounds[round]:undefined;
 const firstSound=phonics==='6A'&&!phonicsDone?firstSounds[round-vowelRounds.length]:undefined;
 const practiceRows=practice?.chapter==null?newWordReads:phonicsReviews[practice.chapter]??[];
 const practiceRow=practice?practiceRows[practice.index]:undefined;
 const levelPractice=phonicsReviews[chapter.id];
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
 async function play(text:string,single=false,followingLine?:string,exactClip?:string,rate=1,followingClipOverride?:string){
  stop();setAudioNote('');const id=playId.current;
  const key=wordKey(text);
  const clip=exactClip??(single?(marinWords[key]??clips[key]??clips[text]):(marinLines[text]??clips[text]));
  const cue=single&&!exactClip?cues[key]:undefined;
  if(clip){
   try{
    const player=new Audio(clip);player.playbackRate=rate;audio.current=player;
    if(followingLine)player.onended=()=>{
     if(id!==playId.current)return;
     const followingClip=followingClipOverride??marinLines[followingLine]??clips[followingLine];
     if(!followingClip){setAudioNote('sound');return;}
     player.onended=null;
     player.src=followingClip;
     void player.play().catch(()=>{if(id===playId.current)setAudioNote('sound');});
    };
    await player.play();return id===playId.current;
   }catch{if(id!==playId.current)return;}
  }
  if(cue){
   try{const ac=ctx.current??(ctx.current=new AudioContext());await ac.resume();let buffer=buffers.current.get(cue.url);
    if(!buffer){const res=await fetch(cue.url);if(!res.ok)throw Error();buffer=await ac.decodeAudioData(await res.arrayBuffer());if(buffers.current.size>=10)buffers.current.delete(buffers.current.keys().next().value!);buffers.current.set(cue.url,buffer);}
    if(id!==playId.current)return;
    const node=ac.createBufferSource();node.buffer=buffer;node.playbackRate.value=rate;node.connect(ac.destination);source.current=node;node.start(0,cue.start,cue.end-cue.start);return true;
   }catch{if(id!==playId.current)return;}
  }
  if(id!==playId.current)return;
  setAudioNote('sound');
 }
 async function openPhonics(kind:'6A'|'6B'){
  reset();setPhonics(kind);setRound(0);setPhonicsAnswer('');setPlaced([]);setPhonicsRetry(false);setPhonicsDone(false);setHeardVowel(false);setPage('phonics');
  await playPhonicsPrompt(kind,0);
 }
 async function nextPhonics(){
  stop();setAudioNote('');setHeardVowel(false);
  if(round+1===(phonics==='6A'?vowelRounds.length+firstSounds.length:spellRounds.length)){
   if(props.phonicsSaveKey)try{localStorage.setItem('skysprig.lantern-phonics.v1:'+props.phonicsSaveKey+':'+phonics,'done');}catch{/* Local practice continues when storage is disabled. */}
   setPhonicsDone(true);return;
  }
  setRound(round+1);setPlaced([]);setPhonicsAnswer('');setPhonicsRetry(false);
  await playPhonicsPrompt(phonics,round+1);
 }
 async function playPhonicsPrompt(kind:'6A'|'6B',index:number){
  if(kind==='6B')return playPhonicsWord(spellRounds[index]);
  const vowel=vowelRounds[index];
  if(vowel)return listenForVowel(vowel.target);
  return playPhonicsWord(firstSounds[index-vowelRounds.length].word);
 }
 async function listenForVowel(target:VowelWord){
  const playback=play(target,true,undefined,vowelClips[target]),id=playId.current;
  if(await playback&&id===playId.current)setHeardVowel(true);
 }
 function chooseVowel(choice:VowelWord){
  if(!vowelRound||!heardVowel||phonicsAnswer)return;
  if(choice!==vowelRound.target){setPhonicsRetry(true);return;}
  setPhonicsRetry(false);setPhonicsAnswer(choice);void play(choice,true,undefined,vowelClips[choice]);
 }
 function playPhonicsWord(word:string,rate=1){return play(word,true,undefined,phonicsVoice[word],rate);}
 function chooseFirstSound(choice:string){
  if(!firstSound||phonicsAnswer)return;
  const matches=choice===practiceAnswer(firstSound);setPhonicsRetry(!matches);
  if(matches){setPhonicsAnswer(choice);void playPhonicsWord(choice);}
 }
 function playLetter(letter:string){
  const clip=phonicsLetterSound(letter);
  if(clip)void play('',false,undefined,clip);
 }
 function openPractice(chapter:string|null,returnTo:PracticeState['returnTo']){
  reset();setPractice({chapter,returnTo,index:0,answer:'',retry:false});setPage('phonicsPractice');
 }
 function finishPractice(){
  if(!practice)return;
  reset();setPage(practice.returnTo);setPractice(null);
 }
 function choosePractice(choice:string){
  if(!practiceRow||!practice||practice.answer)return;
  if(choice!==practiceAnswer(practiceRow)){setPractice({...practice,retry:true});return;}
  setPractice({...practice,answer:choice,retry:false});
  void playPhonicsWord(choice);
 }
 function nextPractice(){
  if(!practice?.answer)return;
  if(practice.chapter!==null&&practice.index+1===practiceRows.length){
   const levels=[...new Set([...badgeLevels,...phonicsBadgeStories(getBadgeSnapshot(badgeKey)),practice.chapter])];
   setSessionBadges({key:badgeKey,levels});
   if(badgeKey)try{localStorage.setItem(badgeKey,JSON.stringify(levels));}catch{/* Keep it for this visit when storage is blocked. */}
  }
  stop();setAudioNote('');setPractice({...practice,index:practice.index+1,answer:'',retry:false});
 }
 function spell(index:number,position=placed.length){
  const word=spellRounds[round],letters=spellLetters(word,round);
  if(placed.includes(index)||position!==placed.length||placed.length===3)return;
  if(letters[index]!==word[position]){setPhonicsRetry(true);return;}
  setPhonicsRetry(false);setPlaced([...placed,index]);
  if(position===2)void playPhonicsWord(word);
 }
 function speaker(text:string,single=false,label?:string,exactClip?:string){return <button type="button" className={styles.linePlay} aria-label={label??'Listen: '+text} onClick={()=>{if(page==='learn'&&single&&chapter.beats.some(beat=>beat.word===text))props.onStudyWords?.([text]);void play(text,single,undefined,exactClip);}}><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13"/></svg></button>;}
 function hearWord(part:string){if(page!=='quiz'||displayedCorrect)setLookup(wordKey(part));void play(part,true);}
 function reset(){stop();setReviewStep(null);setLookup('');setAnswer('');setCorrect(false);setNotice('');setAudioNote('');}
 function showQuestion(index:number,position:number){
  const {id,questions}=storyLevels[index];
  const row=questions[position],kind=storyQuestionMode(id,row.stage);
  setPage('quiz');
  // Start from the navigation click so browsers that require a gesture allow playback.
  if(kind===0)void play(row.beat.word,true);
  if(kind===4)void play(row.beat.text,false,row.beat.prompt,undefined,1,spiritAudio.prompts[row.id]);
  if(kind===5&&row.listeningSentence)void play(row.listeningSentence.text);
 }
 function enterQuestion(index:number,position:number){
  const story=storyLevels[index],lines=readingExamples[story.id];
  if(lines&&storyQuestionMode(story.id,story.questions[position].stage)===3&&!introducedReading.current.has(story.id)){
   setPage('readingExample');void play(lines[0].text,false,lines[1]?.text);
  }else showQuestion(index,position);
 }
 function reviewSentence(index:number){
  setSentenceIndex(index);setPage('sentenceReview');void play(reviewSentences[index].beat.text);
 }
 function browseQuestion(position:number){
  if(lock.current||position<0||position>step)return;
  stop();setLookup('');setAudioNote('');
  setReviewStep(position===step?null:position);
  if(position===step&&!correct)enterQuestion(level,position);else showQuestion(level,position);
 }
 function open(index:number,replay=false){
  reset();const {opening,questions}=storyLevels[index],first=questions.findIndex(q=>!progress.questions[q.id]?.correct);
  // A replay has its own position; lifetime completion cannot tell us where it paused.
  const pending=replay?undefined:attempts.current.get(index)??(
   first>=0&&questions.some(q=>progress.questions[q.id])?{step:first,answer:''}:undefined
  );
  if(!pending)introducedReading.current.delete(storyLevels[index].id);
  setResumedClozes(!!pending&&storyQuestionMode(storyLevels[index].id,questions[pending.step].stage)===2);
  if(pending)insights?.capture('trail_start',storyLevels[index].id);
  setLevel(index);setGroup(groupFor(index));setStep(pending?.step??0);
  if(pending){
   attempts.current.set(index,pending);
   if(pending.answer){setAnswer(pending.answer);setCorrect(true);setNotice('correct');}
  }
  if(!pending){setPage('learn');void play(opening);}
  else if(pending.answer)setPage('quiz');
  else enterQuestion(index,pending.step);
 }
 function beginQuiz(){insights?.capture('trail_start',chapter.id);props.onStudyWords?.(chapter.beats.map(beat=>beat.word));reset();attempts.current.set(level,{step,answer:''});showQuestion(level,step);}
 function map(){reset();setPractice(null);setPage('map');}
 async function choose(id:string){
  if(lock.current||displayedCorrect)return;
  lock.current=true;setBusy(true);stop();
  try{
   let ok:boolean;
   if(props.onAnswer)ok=await props.onAnswer(question.id,id);
   else if(props.onProgress){props.onProgress(recordPhraseAnswer(progress,question.id,id));ok=id===question.answer;}
   else throw Error('missing_progress');
   props.onWordAnswer?.(question.beat.word,ok);
   // Only the level number and a once-per-account stage, never the answer.
   if(!ok)insights?.capture('trail_retry',chapter.id);
   else if(step===chapter.questions.length-1)insights?.capture('trail_done',chapter.id);
   setAnswer(id);setCorrect(ok);setNotice(ok?'correct':'retry');
   if(ok){
    attempts.current.set(level,{step,answer:id});
    if(sentenceModel)void play(sentenceModel.text);
   }
  }catch{setNotice('connection');if(props.onAnswer)insights?.issue('save_failed','story');}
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
  if(storyCheckpointAfter(chapter.id,following))setPage('break');
  else enterQuestion(level,following);
 }
 function picture(name:string,size=128,label=name,art=storyWords[name].image){return <Image className={styles.lessonPicture} src={art} alt={label} width={size} height={size} sizes={size+'px'} unoptimized={preSizedLanternArt(art)}/>;}
 const previousQuestion=position>0&&<button type="button" className={styles.previous} disabled={busy} onClick={()=>browseQuestion(position-1)}>← {t('Previous question','上一題')}</button>;
 const audioStatus=audioNote&&<p className={styles.audioStatus} role="status">{t(...messages[audioNote])}</p>;
 const language=<ChineseHintsSwitch enabled={zh} onChange={setChinese}/>;
 if(page==='earlier'&&advancedOpen)return <LegacyTrailAdventure {...props} chinese={zh} onChineseChange={setChinese} onBack={map}/>;
 if(page==='glowtail')return <div className={styles.classicWrap}>{language}<PhraseAdventure {...props} chinese={zh} listen={speaker} onStop={stop} onBack={()=>open(glowtailIndex)}/>{audioStatus}</div>;
 const selectedDefinition=lookup&&word&&<aside className={styles.card} aria-live="polite" aria-label="Word meaning">
  <Image className={styles.wordPainting} src={contextImage} alt={word.image?lookup:'Example picture'} width={120} height={120} sizes="120px"/>
  <div><small>{word.image?t('WORD PICTURE','單字圖解'):t('EXAMPLE PICTURE','例句配圖')}</small><strong>{lookup}</strong><span>{word.en}</span>{zh&&<span lang="zh-Hant">{word.zh}</span>}</div>{speaker(lookup,true)}
 </aside>;
 return <main className={styles.shell} lang="en">
  <header className={styles.top}><div><small>{t('SKYSPRIG / STORY ATLAS','故事地圖')}</small><h1>Lantern Trail {zh&&<span lang="zh-Hant">燈籠小徑</span>}</h1></div>{language}<button type="button" disabled={busy} data-action-icon={page==='map'?undefined:'map'} onClick={page==='map'?()=>{stop();props.onBack();}:map}>{page==='map'?t('Back to adventure','回冒險首頁'):t('Story map','故事地圖')}</button></header>
  {page==='story'?<section className={styles.panel}>
   <h2>{t(...playbackLabels[playbackKind(chapter.id)].title)}</h2>
   {picture(chapter.beats[storyLine].word,224)}
   <p>{chapter.beats[storyLine].text.split(token).map((part,index,parts)=>{
    const offset=parts.slice(0,index).join('').length;
    return storyCharacter>=offset&&storyCharacter<offset+part.length&&/^[A-Za-z]/.test(part)?<mark key={index}>{part}</mark>:<span key={index}>{part}</span>;
   })}</p>
   <button type="button" onClick={()=>{stop();setPage('finish');}}>{playbackKind(chapter.id)==='story'?t('Skip story','跳過故事'):t('Skip review','跳過複習')}</button>
  </section>:page==='phonicsPractice'&&practice?<section className={styles.panel}>
   <h2>{practice.chapter===null?t('Read a new word','讀讀看'):t('Level '+practice.chapter+' · Sound review','第 '+practice.chapter+' 關 · 拼讀小複習')}</h2>
   {practiceRow?<><small>{`${practice.index+1} / ${practiceRows.length}`}</small>
    {practiceRow.kind==='onset'?<OnsetPrompt row={practiceRow} selected={practice.answer} zh={zh} onChoose={choosePractice} onListen={playPhonicsWord}/>:<>
     <p>{t('Read the word. Pick a picture.','先讀單字，再選圖片。')}</p>
     <div className={styles.exercise}>
      <div className={styles.soundLetters} role="group" aria-label={zh?'讀這個字':'Read the word'}>
       {[...practiceRow.word].map((letter,index)=><button type="button" key={index} aria-label={zh?'聽 '+letter+' 的聲音':'Hear the sound for '+letter} onClick={()=>playLetter(letter)}>{letter}</button>)}
      </div>
      <button type="button" className={styles.listen} data-action-icon="listen" onClick={()=>void playPhonicsWord(practiceRow.word,.7)}>{t('Hear it slowly','慢慢聽')}</button>
     </div>
     <div className={phonicsChoiceClass(practiceRow.choices.length)}>
      {practiceRow.choices.map((choice,index)=><button type="button" key={choice} aria-label={(zh?'圖片 ':'Picture ')+(index+1)} disabled={!!practice.answer} data-result={practice.answer===choice?'yes':undefined} onClick={()=>choosePractice(choice)}>{practicePicture(choice)}</button>)}
     </div>
    </>}
    {practice.retry&&<p role="status">{practiceRow.kind==='read'?t('Tap a letter for a clue. Try again.','可以點字母聽一個音，再試試。'):t('Listen again and try once more.','再聽一次，試試看。')}</p>}
    {practice.answer&&<><p role="status">{t('You found it!','答對了！')}</p><button type="button" className={styles.next} onClick={nextPractice}>{t('Next','下一題')} →</button></>}
    <button type="button" className={styles.practiceBack} onClick={finishPractice}>{t('Back','返回')}</button>
   </>:<><p>{t('Well done!','做得好！')}</p>
    {practice.chapter!==null&&badgeLevels.has(practice.chapter)&&<p className={styles.phonicsBadge} role="status"><PhonicsMedal/>{t('Phonics badge collected!','拼讀徽章已收藏！')}</p>}
    <button type="button" className={styles.next} onClick={finishPractice}>{practice.returnTo==='finish'?t('Back to story summary','回故事結尾'):t('Done','完成')}</button></>}
  </section>:page==='phonics'?<section className={styles.panel}>
   <h2>{vowelRound?t('6A · Vowel sounds','6A · 聽母音'):phonics==='6A'?t('6A · First sounds','6A · 聽開頭的聲音'):t('6B · Build the word','6B · 拼拼看')}</h2>
   {phonicsDone?<><p>{t('Well done!','做得好！')}</p>{phonics==='6B'&&<button type="button" className={styles.listen} onClick={()=>openPractice(null,'phonics')}>{t('Read a new word','讀讀看')}</button>} <button type="button" className={styles.next} onClick={()=>phonics==='6A'?openPhonics('6B'):open(6)}>{phonics==='6A'?'6B':t('Level 7','第 7 關')} →</button></>:
    vowelRound?<>
     <small>{round+1} / {vowelRounds.length}</small>
     <p>{t('Listen. Which word did you hear?','先聽一聽，你聽到哪個字？')}</p>
     <div className={styles.exercise}><button type="button" className={styles.listen} data-action-icon="listen" onClick={()=>void listenForVowel(vowelRound.target)}>{t('Listen to the word','聽題目單字')}</button></div>
     <div className={`${styles.pictureChoices} ${styles.vowelChoices}`}>
      {vowelRound.choices.map(choice=><button type="button" key={choice} disabled={!heardVowel||!!phonicsAnswer} data-result={phonicsAnswer===choice?'yes':undefined} onClick={()=>chooseVowel(choice)}>{practicePicture(choice)}<strong>{choice}</strong></button>)}
     </div>
     {phonicsAnswer&&<><p role="status">{t('You found it!','答對了！')}</p><button type="button" className={styles.next} onClick={nextPhonics}>{round+1===vowelRounds.length?t('First sounds','接著練開頭音'):t('Next','下一題')} →</button></>}
    </>:firstSound?<>
     <OnsetPrompt row={firstSound} selected={phonicsAnswer} zh={zh} onChoose={chooseFirstSound} onListen={playPhonicsWord}/>
     {phonicsAnswer&&<button type="button" className={styles.next} onClick={nextPhonics}>{t('Next','下一題')} →</button>}
    </>:<>
     <small>{`${round+1} / ${spellRounds.length}`}</small>
     <p>{t('Put the letters in order.','把字母排好。')}</p>
     {practicePicture(spellRounds[round],zh?'單字圖片':'Word picture')}<button type="button" className={styles.listen} data-action-icon="listen" onClick={()=>void playPhonicsWord(spellRounds[round])}>{t('Listen to the word','聽完整單字')}</button>
     <div className={`${styles.textChoices} ${styles.spellChoices}`}>{[0,1,2].map(position=><span key={position} onDragOver={event=>event.preventDefault()} onDrop={event=>{
      event.preventDefault();const tile=event.dataTransfer.getData('text/plain');if(/^[0-2]$/.test(tile))spell(Number(tile),position);
     }} className={styles.phonicsSlot}>{position<placed.length?spellRounds[round][position]:'_'}</span>)}</div>
     <div className={`${styles.textChoices} ${styles.spellChoices}`}>{spellLetters(spellRounds[round],round).map((letter,index)=><button type="button" key={index} disabled={placed.includes(index)} draggable={!placed.includes(index)} data-result={phonicsRetry&&letter===spellRounds[round][placed.length]?'yes':undefined} onDragStart={event=>event.dataTransfer.setData('text/plain',String(index))} onClick={()=>spell(index)}>{letter}</button>)}</div>
     {placed.length===3&&<button type="button" className={styles.next} onClick={nextPhonics}>{t('Next','下一題')} →</button>}
    </>}
   {phonicsRetry&&<p role="status">{vowelRound?t('Listen again and try once more.','再聽一次，試試看。'):t('Try another one.','換一個試試看。')}</p>}
  </section>:page==='map'?<>
   {recommended&&<div className={styles.sideStory}>
    <div><small>{t('SUGGESTED NEXT','建議下一關')}</small><strong>{t(recommended.title,recommended.zh)}</strong></div>
    <button type="button" onClick={()=>open(recommended.level-1)}>{t('Play Level '+recommended.level,'玩第 '+recommended.level+' 關')} →</button>
   </div>}
   <nav className={styles.groupTabs} aria-label={zh?'Story level ranges · 故事分級':'Story level ranges'}>{ranges.map(({en,zh:cn,first,last},i)=><button key={en} type="button" aria-pressed={i===group} onClick={()=>setGroup(i)}><small>{first}–{last}</small>{t(en,cn)}</button>)}</nav>
   <div className={styles.grid}>{visibleRange.levels.map(story=><article key={story.id} data-story-id={story.id}>
    <button type="button" className={styles.tile} onClick={()=>open(story.level-1)}>
     <span className={styles.tilePictures}>{story.beats.slice(0,3).map(beat=><Image key={beat.word} src={lifeStoryWords.includes(beat.word)?storyWords[beat.word].image:`/assets/cultivation/lantern-map-v1/${beat.word}.webp`} alt="" width={96} height={96} unoptimized/>)}</span>
     <span className={styles.tileBody}>
      <small>{t('LEVEL '+String(story.level).padStart(2,'0'),'第 '+story.level+' 級')}{story.id===firstStory&&<> · {t('START HERE','零基礎起點')}</>}{story.bridge&&<> · {t('BRIDGE','銜接關')}</>}</small>
      <strong>{t(story.title,story.zh)}</strong><b>{finished(story.level-1)} / {story.questions.length}</b>
      {story.id===recommended?.id&&<span>{t('Suggested next','建議下一關')}</span>}
      {story.id===glowtailStory&&<span>{t('Side story: Help Glowtail Get Home','延伸故事：幫亮尾巴回家')}</span>}
     </span>
    </button>
    {finished(story.level-1)===story.questions.length&&<>
     <button type="button" data-action-icon="listen" onClick={()=>{setLevel(story.level-1);playStory(story.level-1);}}>{t(...playbackLabels[playbackKind(story.id)].replay)}</button>
     {phonicsReviews[story.id]&&<button type="button" className={styles.listen} onClick={()=>openPractice(story.id,'map')}>{t('Level '+story.level+' · Sound review','第 '+story.level+' 關 · 拼讀小複習')}</button>}
    </>}
   </article>)}</div>
   {visibleRange.last>=storyById.get(earlierReviewShownFrom)!.level&&<div className={styles.sideStory}><div><small>{t('ADVANCED','進階')}</small><strong>{t('Earlier story review','早期故事回顧')}</strong>{!advancedOpen&&<span>{t(`Finish Level ${earlierReview.level} to open this review.`,`完成第 ${earlierReview.level} 關後開放。`)}</span>}</div><button type="button" disabled={!advancedOpen} onClick={()=>{if(advancedOpen){reset();setPage('earlier');}}}>{t('Revisit','重訪')} →</button></div>}
   {visibleRange.levels.some(story=>story.id===phonicsAfterStory)&&<div className={styles.sideStory}><button type="button" onClick={()=>openPhonics('6A')}>{t('6A · Vowels and first sounds','6A · 聽母音和開頭音')}</button><button type="button" onClick={()=>openPhonics('6B')}>{t('6B · Build the word','6B · 拼拼看')}</button><button type="button" onClick={()=>openPractice(null,'map')}>{t('Read a new word','讀讀看')}</button></div>}
   <footer className={styles.mapExtras}>
    <details>
     <summary>{t('How to play','玩法說明')}</summary>
     <p className={styles.lead}>{t('Start with your first words. Each story has 20 questions. Take a break whenever you like.','從第一個單字開始。每級一個故事，共 20 題。想休息時，可以先回地圖。')}</p>
     <p className={styles.lead}>{t(`From Level ${readingStart}, you will also read short sentences.`,`第 ${readingStart} 關起會讀短句。可以先練第 1–${readingStart-1} 關。`)}</p>
    </details>
    <details className={styles.phonicsAlbum}>
     <summary>{t('Phonics badge album','拼讀徽章圖鑑')} <span>{badgeLevels.size} / {phonicsReviewStories.length}</span></summary>
     <p>{t('Finish a sound review to collect its badge.','完成各關的拼讀小複習，就能收集徽章。')}</p>
     <ul>{phonicsReviewStories.map(id=><li className={styles.phonicsBadge} key={id} data-collected={badgeLevels.has(id)}>
      <PhonicsMedal/><span>{t('Level '+storyById.get(id)!.level,'第 '+storyById.get(id)!.level+' 關')}<small>{badgeLevels.has(id)?t('Collected','已收藏'):t('Not yet','未收藏')}</small></span>
     </li>)}</ul>
    </details>
   </footer>
  </>:<>
   <div className={styles.strip}><strong>{t('Level '+chapter.level+' · '+chapter.title,'第 '+chapter.level+' 級 · '+chapter.zh)}</strong><span>{finished(level)} / 20</span></div>
   {page==='learn'&&chapter.id===firstStory?<section className={styles.panel}>
    <h2>{t('Tap a picture','點圖片聽英文')}</h2>
    <div className={styles.firstActions}>
     <button type="button" className={styles.next} onClick={beginQuiz}>{t('Start the story','開始故事')} →</button>
     <button type="button" aria-label="聽中文操作說明" onClick={()=>void play('',false,undefined,'/assets/cultivation/first-steps-v1/words-zh.mp3')}>🔊 中文</button>
     <button type="button" aria-label="Hear the English guide" onClick={()=>void play('',false,undefined,'/assets/cultivation/first-steps-v1/words-en.mp3')}>🔊 English</button>
    </div>
    <div className={styles.firstWords}>{chapter.beats.map(beat=><button key={beat.word} type="button" aria-label={'Listen: '+beat.word} onClick={()=>{props.onStudyWords?.([beat.word]);void play(beat.word,true);}}>
     {picture(beat.word,104,'')}<strong>{beat.word}</strong><span aria-hidden="true">🔊</span>
    </button>)}</div>
    <details><summary>{t('Story & word meanings','故事與字義')}</summary>
     <p>{chapter.opening} {speaker(chapter.opening)}</p>{zh&&<p lang="zh-Hant">{chapter.openingZh}</p>}
     <dl>{chapter.beats.map(beat=><div key={beat.word}><dt>{beat.word}</dt><dd>{storyWords[beat.word].en}{zh&&' · '+storyWords[beat.word].zh}</dd></div>)}</dl>
     <a href="/assets/cultivation/lantern-level1-voice-v1/CREDITS.txt">{t('Pronunciation credits','發音來源')}</a>
    </details>
   </section>:page==='learn'?<section className={styles.panel}>
    <h2>{chapter.bridge?t('Review five familiar words','先複習五個熟悉的字'):t('Meet five words before the story','故事開始前，先認識五個字')}</h2><p>{<WordText text={chapter.opening} onWord={hearWord}/>} {speaker(chapter.opening)}</p>{zh&&<p lang="zh-Hant">{chapter.openingZh}</p>}{selectedDefinition}
    <div className={styles.studyGrid}>{chapter.beats.map(beat=><article key={beat.word}>{picture(beat.word,112)}<strong>{beat.word}</strong><span>{storyWords[beat.word].en}</span>{zh&&<span lang="zh-Hant">{storyWords[beat.word].zh}</span>}{speaker(beat.word,true)}</article>)}</div>
    <button type="button" className={styles.next} onClick={beginQuiz}>{t('Start the story','開始故事')} →</button>
    {starter&&<small className={styles.audioCredits}><a href="/assets/cultivation/lantern-level1-voice-v1/CREDITS.txt" target="_blank" rel="noreferrer">{t('Pronunciation credits','發音來源')}</a></small>}
    {chapter.id===glowtailStory&&<div className={styles.sideStory}><div><small>{t('SIDE STORY','延伸故事')}</small><strong>{t('Help Glowtail Get Home','幫亮尾巴回家')}</strong><span>{phraseLessonProgress(progress).correct} / 30</span></div><button type="button" onClick={()=>{reset();setPage('glowtail');}}>{t('Open story','進入故事')} →</button></div>}

   </section>:page==='readingExample'&&example?<section className={styles.panel}>
    <h2>{t('Listen to an example','先聽例句')}</h2>
    <div className={styles.studyGrid}>{example.map(line=><article key={line.text}>
     <strong>{t(...line.label)}</strong>
     {line.surface?<div className={styles.onSurface}>{picture(line.word,48,'')}{picture(line.surface,100,'')}</div>:picture(line.word,100,'')}
     <p>{line.text} {speaker(line.text)}</p>{zh&&<span lang="zh-Hant">{line.zh}</span>}
    </article>)}</div>
    <button type="button" className={styles.next} onClick={()=>{stop();setAudioNote('');introducedReading.current.add(chapter.id);showQuestion(level,step);}}>{t('Try it','換我試試')} →</button>
   </section>:page==='sentenceReview'?<section className={styles.panel}>
    <small>{t('Sentence review','句子複習')} · {sentenceIndex+1} / {reviewSentences.length}</small>
    <h2>{reviewSentences[sentenceIndex].beat.text} {speaker(reviewSentences[sentenceIndex].beat.text)}</h2>
    {picture(reviewSentences[sentenceIndex].beat.word,120,'')}
    {zh&&<p lang="zh-Hant">{reviewSentences[sentenceIndex].beat.zh}</p>}
    <div className={styles.firstActions}>
     {sentenceIndex+1<reviewSentences.length&&<button type="button" className={styles.next} onClick={()=>reviewSentence(sentenceIndex+1)}>{t('Next sentence','下一句')} →</button>}
     <button type="button" className={styles.listen} onClick={()=>{stop();setAudioNote('');setPage('quiz');}}>{t('Back to my question','回到原題')}</button>
    </div>
   </section>:page==='quiz'?<section data-story-quiz data-copy-skip className={styles.panel} aria-busy={busy}>
    <small>{t(storyStages[mode][0],storyStages[mode][1])} · {starter&&mode===0?`${position+1} / 10`:`${position%5+1} / 5`}</small>
    <h2>{t(question.instruction??labels[mode][0],question.instruction&&mode===3?'讀句子，選圖片。':mode===2&&independentClozes.has(question.id)?'讀句子，選字補句。':labels[mode][1])}</h2>
    {resumedClozes&&mode===2&&!displayedCorrect&&<button type="button" className={styles.listen} disabled={busy} onClick={()=>reviewSentence(0)}>{t('Review these sentences first','先複習這組句子')}</button>}
    {listeningSentence?<div className={styles.exercise} data-listen-sentence>{speaker(listeningSentence.text,false,zh?'播放題目短句':'Play the sentence')}</div>
     :mode===0?<div className={styles.exercise}>{speaker(question.beat.word,true,zh?'播放題目單字':'Play the word')}</div>
     :mode===4?<div className={styles.exercise}>
      <span className={styles.clueControl}>{speaker(question.beat.text,false,zh?'播放線索 1':'Play clue 1')}<span aria-hidden="true">1</span></span>
      {question.beat.prompt&&<span className={styles.clueControl}>{speaker(question.beat.prompt,false,zh?'播放線索 2':'Play clue 2',spiritAudio.prompts[question.id])}<span aria-hidden="true">2</span></span>}
     </div>
     :mode<3?<div className={styles.exercise}>{(mode!==2||!independentClozes.has(question.id))&&picture(question.beat.word,160,zh?'Question picture · 題目圖片':'Question picture')}{displayedCorrect&&sentenceModel?<p>{sentenceModel.text} {speaker(sentenceModel.text,false,zh?'重聽完整句子':'Hear the sentence again')}</p>:mode===2&&<p>{chapter.readingHelp?<WordText text={question.beat.gap} onWord={hearWord}/>:question.beat.gap}</p>}</div>
     :<div className={styles.exercise}><p>{chapter.readingHelp?<WordText text={question.beat.text} focus={question.choices.some(choice=>choice.image)?undefined:question.beat.word} onWord={hearWord}/>:question.beat.text.split(token).map((part,i)=>wordKey(part)===question.beat.word?<mark className={styles.quizMark} key={i}>{part}</mark>:part)}</p></div>}
    <div className={pictureOptions?styles.pictureChoices:styles.textChoices} aria-label="Answer choices">{question.choices.map((choice,index)=>
     <button key={choice.id} type="button" data-answer-choice aria-label={choice.image?(zh?'Picture '+(index+1)+' · 圖片 '+(index+1):'Picture '+(index+1)):undefined} disabled={busy||displayedCorrect} data-result={displayedAnswer===choice.id?(displayedCorrect?'yes':'retry'):''} onClick={()=>void choose(choice.id)}>{pictureOptions?picture(choice.word,128,choice.image?'':choice.word,choice.image):choice.word}</button>
    )}</div>
    <p role="status" className={styles.quizFeedback}>{busy?t('Checking…','正在確認…'):displayedNotice==='retry'&&!isListening?t('Take another look and try again.','再看仔細一點，試一次。'):displayedNotice?t(messages[displayedNotice][0],messages[displayedNotice][1]):null}</p>
    {displayedCorrect&&zh&&<p lang="zh-Hant">{sentenceModel?.zh??listeningSentence?.zh??(mode===0?storyWords[question.beat.word].zh:question.beat.zh)}</p>}
    {(position>0||displayedCorrect)&&<div className={styles.quizNavigation}>
     {previousQuestion}
     {displayedCorrect&&<button type="button" className={styles.next} onClick={reviewing?()=>browseQuestion(position+1):next}>{!reviewing&&step===chapter.questions.length-1?t('Finish the story','完成故事'):t('Next','下一題')} →</button>}
    </div>}
   </section>:<section className={styles.end}>
    <h2>{page==='finish'?t('Story complete!','故事完成！'):halfway?t('You finished 10 listening questions!','聽完 10 題了！'):t('Nice work!','完成一小段！')}</h2>
    <p>{page==='finish'?t('Play again or start the next story.','你可以重玩，也可以去下一級。'):halfway?t('Take a break. Come back to question 11 to read the words.','可以先回地圖休息。準備好了，再從第 11 題開始認單字。'):t('Take a break, or keep going.','你可以休息一下，也可以繼續。')}</p>
    {page==='break'?<>{previousQuestion}<button type="button" className={styles.next} onClick={()=>enterQuestion(level,step)}>{t('Continue the story','繼續故事')} →</button></>:<><button type="button" data-action-icon="replay" onClick={()=>open(level,true)}>{t('Play again','再玩一次')}</button>{level<storyLevels.length-1&&<button type="button" className={styles.next} onClick={()=>chapter.id===phonicsAfterStory?openPhonics('6A'):open(level+1)}>{t('Next level','下一級')} →</button>}</>}
    <button type="button" data-action-icon="map" onClick={map}>{t('Back to story map','回故事地圖')}</button>
    {page==='finish'&&levelPractice&&<div className={styles.sideStory}>
     <div><strong>{t('Sound review','拼讀小複習')}</strong><span>{t(levelPractice.length+' quick questions',levelPractice.length+' 題小複習')}</span><span className={styles.phonicsBadge}><PhonicsMedal/>{badgeLevels.has(chapter.id)?t('Badge collected','已收藏徽章'):t('Earn a phonics badge','完成可收集拼讀徽章')}</span></div>
     <button type="button" onClick={()=>openPractice(chapter.id,'finish')}>{t('Try the sound review','開始拼讀複習')}</button>
    </div>}
    {page==='finish'&&<details className={styles.answerReview} onToggle={event=>{if(!event.currentTarget.open)stop();}}>
     <summary>{t('Review the answers','複習答案與發音')}</summary>
     <ol>{chapter.questions.map(row=>{
      const kind=storyQuestionMode(chapter.id,row.stage),entry=storyWords[row.beat.word];
      const line=row.listeningSentence?.text??row.beat.text;
      return <li key={row.id}>
       <div><strong>{row.beat.word}</strong>{speaker(row.beat.word,true)}</div>
       {kind===0||kind===1?<p>{entry.en}{zh&&<> · <span lang="zh-Hant">{entry.zh}</span></>}</p>:<>
        <p>{line} {speaker(line)}</p>
        {kind===4&&row.beat.prompt&&<p>{row.beat.prompt} {speaker(row.beat.prompt,false,undefined,spiritAudio.prompts[row.id])}</p>}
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
