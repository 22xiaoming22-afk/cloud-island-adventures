'use client';
import {useEffect,useRef,useState} from 'react';
import type {useMissionRealtime} from '@/modules/Speaking/useMissionRealtime';
import {SpeakingWordStudy} from '@/modules/Speaking/SpeakingWordStudy';
import {CoinVoiceConsent} from '@/modules/Speaking/CoinVoiceConsent';
import {loadFixedSpeech,playFixedSpeech} from '@/modules/Speaking/fixedSpeech';
import {guidedIcon,guidedProp} from './guidedPresentation';
import {GuidedScene} from './GuidedScene';
import type {GuidedLesson} from './guidedAdventure';
import './guidedAdventure.css';
import {ChineseMissionHelp} from './ChineseMissionHelp';
import {MissionStoryArtwork} from './MissionStoryArtwork';
import {hasMissionStoryArt} from './missionStoryArt';
import {SavedSpeakingHealthProgress,SpeakingHealthProgress} from '@/modules/UI/SpeakingHealthProgress';
import storyStyles from './GuidedStorySpeaking.module.css';
const BANK='/assets/cultivation/speech-mini-v1/manifest.json';
type Props={slot?:string;lesson:GuidedLesson;voice:ReturnType<typeof useMissionRealtime>;done:boolean;preview:boolean;volume:number;back:()=>void;onModel:()=>void;error:string};
export function GuidedSpeaking({slot,lesson,voice,done,preview,volume,back,onModel,error}:Props){
 const [audio,setAudio]=useState<'off'|'playing'|'error'>('off'),[heardExample,setHeardExample]=useState(false);
 const markSupport=voice.markSupport;
 // This beginner screen always shows the written model. It is supported play,
 // never evidence of independent mastery, even if the child skips replay later.
 useEffect(()=>{if(!preview){markSupport('model');onModel();}},[preview,markSupport,onModel]);
 const stop=useRef<(()=>void)|null>(null),generation=useRef(0);
 useEffect(()=>{const cancel=()=>{generation.current++;stop.current?.();stop.current=null;};const hide=()=>{if(document.hidden){cancel();setAudio('off');}};document.addEventListener('visibilitychange',hide);return()=>{cancel();document.removeEventListener('visibilitychange',hide);};},[]);
 useEffect(()=>{if(!done||preview||!window.opener)return;const timer=setTimeout(back,1700);return()=>clearTimeout(timer);},[done,preview,back]);
 const icon=(name:string)=> <span aria-hidden="true" dangerouslySetInnerHTML={{__html:guidedIcon(name)}}/>;
 const canModel=preview||voice.state!=='complete';
 async function playLocal(text:string,example=false){if(typeof document!=='undefined'&&typeof document.dispatchEvent==='function')document.dispatchEvent(new Event('game-narration-interrupt'));generation.current++;const current=generation.current;stop.current?.();setAudio('playing');if(example){voice.markSupport('model');onModel();}try{await loadFixedSpeech(BANK);if(current!==generation.current)return;stop.current=playFixedSpeech(text,()=>{if(current!==generation.current)return;stop.current=null;setAudio('off');if(example)setHeardExample(true);},()=>{if(current!==generation.current)return;stop.current=null;setAudio('error');},volume,BANK);if(!stop.current)setAudio('error');}catch{if(current===generation.current){stop.current=null;setAudio('error');}}}
 function model(){if(canModel){if(!preview&&!['idle','error'].includes(voice.state))voice.cancelAttempt();void playLocal(lesson.phrase,true);}}
 function replay(){if(!preview&&['ready','listening'].includes(voice.state)){voice.replayPrompt();return;}if(canModel)void playLocal(lesson.prompt);}
 const state=preview?'idle':voice.state,working=['connecting','thinking'].includes(state),listening=state==='listening';
 const storyIllustrated=hasMissionStoryArt(lesson.id);
 const healthSlot=slot==='test'?'test':slot==='1'||slot==='2'||slot==='3'?Number(slot) as 1|2|3:null;
 const label=audio==='playing'?'Listen.':!heardExample?'Listen first.':state==='connecting'?'Getting ready…':state==='thinking'?'Checking your answer…':listening?'Your turn.':state==='speaking'?'Listen to your friend.':voice.retryHelp?'Try it together.':'Your turn.';
 function act(){if(preview)return;if(!heardExample){model();return;}voice.markSupport('model');onModel();if(['idle','error'].includes(state)){void voice.connect();return;}if(state==='ready'){voice.continueToPrompt();return;}if(listening){voice.stopListening();return;}if(state==='speaking'){voice.startListeningNow();return;}if(working)voice.cancelAttempt();}
 return <main className="guided-speaking"><section className="guided-shell">
  <header className="guided-top"><div><small>PLAY TOGETHER</small><h2>{lesson.name}</h2></div><button className="guided-round" onClick={back} aria-label="Back to island">{icon('close')}</button></header>
  <div className={storyIllustrated?storyStyles.layout:undefined}>
  <div className={storyIllustrated?storyStyles.scene:undefined}>{storyIllustrated&&!done?<MissionStoryArtwork sceneId={lesson.id} priority/>:<GuidedScene lesson={lesson} phase={done?'celebrate':'speak'}/>}</div>
  <div className={storyIllustrated?storyStyles.controls:undefined}>
  {healthSlot?<SavedSpeakingHealthProgress slot={healthSlot} level={1} preview={preview}/>:<SpeakingHealthProgress level={1}/>}
  {done?<div className="guided-finish-card">{icon('check')}<h2>Let&apos;s help your friend!</h2><button className="guided-primary" onClick={back}>{icon('arrow')} Back to island</button></div>:<SpeakingWordStudy turnId={voice.currentTurn?.id??("help-"+lesson.id+"-g1-1")} slot={healthSlot??"test"} preview={preview||!healthSlot}>
   <p className="guided-caption">{lesson.prompt}</p>
   <ChineseMissionHelp slot={slot} preview={preview} prompt={lesson.prompt} opening={lesson.opening} voiceState={preview?undefined:voice.state} onPause={voice.cancelAttempt} onSupport={voice.markSupport} volume={volume}/>
   <button className="guided-model-card" disabled={!canModel||audio==='playing'} onClick={model} aria-label="Listen to an example">
    {!storyIllustrated&&<span className="guided-model-picture" aria-hidden="true" dangerouslySetInnerHTML={{__html:lesson.kind==='hello'?guidedIcon('wave'):guidedProp(lesson.kind==='snack'?'apple':'jug')}}/>}
    <span><small>1 · Listen</small><strong>{lesson.phrase}</strong><span>Listen. Then try together.</span></span>{icon('sound')}
   </button>
   <div className="guided-voice-state" data-state={state} role="status"><span className="guided-mic-light"/>{label}</div>
   {listening&&<progress aria-label="Microphone level" max={1} value={voice.inputLevel}/>}
   {!preview&&voice.coin?.balance!=null&&<p role="status">Speaking coins: {voice.coin.balance}</p>}
   {!preview&&voice.coin?.needsConsent&&<CoinVoiceConsent pending={state==='connecting'} onAgree={()=>void voice.coin?.consent()}/>}
   <div className="guided-controls"><button className="guided-task-replay" disabled={audio==='playing'||['connecting','speaking','thinking','complete'].includes(state)} onClick={replay} aria-label="Listen to the question again">{icon('sound')} Hear the task</button><button className="guided-primary" disabled={preview||voice.probing||voice.coin?.needsConsent||!heardExample||audio==='playing'||state==='complete'} onClick={act}>{icon(listening?'check':working?'close':'mic')} {working?'Cancel':listening?"I’m done":state==='idle'||state==='error'?voice.coin?.label??'2 · Talk':'2 · Talk'}</button></div>
   {voice.retryHelp&&<p className="guided-caption">{lesson.clue} <strong>{lesson.phrase}</strong></p>}
   {(error||voice.error||audio==='error')&&<p className="guided-error" role="alert">{error||voice.error||'Sound did not play. Tap the speaker to try again.'}</p>}
   {preview&&<p className="guided-preview">Preview only · no microphone or saved progress.</p>}
   <details><summary>For parents</summary><p>A short greeting, offer, or request is enough. Clear meaning matters more than perfect words. Listening to the example counts as help, not independent speech.</p></details>
  </SpeakingWordStudy>}
  </div></div>
 </section></main>;
}
