"use client";


import {UiText} from "@/modules/UI/GameIcon";
import {useEffect,useRef,useState} from 'react';
import {loadFixedSpeech,playFixedSpeech} from './fixedSpeech';
import {playDeviceSpeech} from './localNarration';
import styles from './QuestionReplay.module.css';

type Voice={state:string;replayPrompt:()=>void};
export type ReplayEvent='start'|'stop'|'ended'|'error';
type Props={text:string;manifest?:string;voice?:Voice;volume?:number;className?:string;disabled?:boolean;label?:string;recordedOnly?:boolean;onPlay?:()=>void;onPlaybackEvent?:(event:ReplayEvent)=>void};

// Listening to a question is separate from connecting a microphone or earning credit.
export function QuestionReplay({text,manifest,voice,volume=.8,className='',disabled=false,label,recordedOnly=false,onPlay,onPlaybackEvent}:Props){
 const identity=JSON.stringify([text,manifest,voice?.state,disabled,recordedOnly]);
 const [playback,setPlayback]=useState({identity:'',playing:false,status:''});
 const playing=playback.identity===identity&&playback.playing;
 const status=playback.identity===identity?playback.status:'';
 const show=(playing:boolean,status:string)=>setPlayback({identity,playing,status});
 const stopRef=useRef<null|(()=>void)>(null);
 const blocked=disabled||!!voice&&['connecting','speaking','thinking','complete'].includes(voice.state);
 useEffect(()=>{stopRef.current?.();stopRef.current=null;},[identity]);
 useEffect(()=>()=>{stopRef.current?.();stopRef.current=null;},[]);
 useEffect(()=>{if(typeof document==='undefined')return;const stop=()=>{stopRef.current?.();stopRef.current=null;setPlayback({identity,playing:false,status:'Microphone off'});};document.addEventListener('game-narration-interrupt',stop);return()=>document.removeEventListener('game-narration-interrupt',stop);},[identity]);
 useEffect(()=>{if(typeof document==='undefined')return;const hide=()=>{if(document.hidden){stopRef.current?.();stopRef.current=null;setPlayback({identity,playing:false,status:'Microphone off'});}};document.addEventListener('visibilitychange',hide);return()=>document.removeEventListener('visibilitychange',hide);},[identity]);
 function replay(){
  if(stopRef.current){stopRef.current();stopRef.current=null;show(false,'Microphone off');return;}
  if(blocked||!text.trim())return;
  if(typeof document!=='undefined'&&typeof document.dispatchEvent==='function'&&typeof Event==='function')document.dispatchEvent(new Event('game-narration-interrupt'));
  onPlay?.();
  if(voice&&(voice.state==='ready'||voice.state==='listening')){voice.replayPrompt();return;}
  let cancelled=false,stopAudio:null|(()=>void)=null;
  const cancel=()=>{if(cancelled)return;cancelled=true;stopAudio?.();onPlaybackEvent?.('stop');};stopRef.current=cancel;
  show(true,'Playing · Microphone off');
  const done=()=>{if(cancelled)return;cancelled=true;stopRef.current=null;onPlaybackEvent?.('ended');show(false,'Microphone off');};
  const failed=()=>{if(cancelled)return;cancelled=true;stopRef.current=null;onPlaybackEvent?.('error');show(false,'Sound could not play. Try again.');};
  void (manifest?loadFixedSpeech(manifest):Promise.resolve()).then(()=>{
   if(cancelled)return;
   stopAudio=manifest?playFixedSpeech(text,done,failed,volume,manifest,()=>{if(!cancelled)onPlaybackEvent?.('start');}):null;
   if(!stopAudio){if(recordedOnly){failed();return;}show(true,'This device’s voice · Microphone off');stopAudio=playDeviceSpeech(text,done,failed,volume);if(!stopAudio)failed();}
  }).catch(failed);
 }
 return <div className={`${styles.controls} ${className}`} data-question-replay>
  <button type="button" className={styles.button} onClick={replay} disabled={blocked||!text.trim()} aria-label={playing?'Stop reading the question':label||'Listen to the question again'}><UiText text={playing?'■ Stop':label||'🔊 Listen again'}/></button>
  <span className={styles.status} role="status" aria-live="polite">{status}</span>
 </div>;
}
