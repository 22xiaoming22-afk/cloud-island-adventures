"use client";

import {UiText} from "@/modules/UI/GameIcon";
import type {useMissionRealtime} from '@/modules/Speaking/useMissionRealtime';
import styles from './rescue.module.css';
import {useBeginnerSupport} from '@/modules/Speaking/useBeginnerSupport';
import {CoinVoiceConsent} from '@/modules/Speaking/CoinVoiceConsent';
type Voice=ReturnType<typeof useMissionRealtime>;
export function VoiceControls({voice,friend}:{voice:Voice;friend:string}){
 const beginner=useBeginnerSupport();
 const labels={idle:'Microphone off',ready:voice.replayReady?'Microphone off · Ready to answer':'Microphone off · Ready to hear the question',connecting:'Connecting · Microphone off',speaking:'Listen to your friend · Microphone off',listening:'Your turn · Microphone on',thinking:'Checking your answer · Microphone off',complete:'Finished · Microphone off',error:'Microphone off · Try this question again'};
 return <div className={styles.voiceControls} data-state={voice.state} aria-busy={voice.state==='connecting'||voice.state==='thinking'}>
  <p className={styles.voiceStatus} role="status" aria-live="polite">{labels[voice.state]}</p>
  {voice.coin?.balance!=null&&<p role="status">Speaking coins: {voice.coin.balance}</p>}
  {voice.probing?<p role="status">Checking speaking access…</p>:
  voice.coin?.needsConsent?<CoinVoiceConsent pending={voice.state==='connecting'} onAgree={()=>void voice.coin?.consent()}/>:
  voice.state==='idle'||voice.state==='error'?<button onClick={()=>void voice.connect()}><UiText text={voice.coin?.label??(beginner?'🎙 Talk':`🎙 Talk to ${friend}`)}/></button>:voice.state==='ready'?<button onClick={voice.continueToPrompt}><UiText text={voice.replayReady?(beginner?'🎙 Your turn':'Answer now'):(beginner?'🔊 Listen':'Hear the next question')}/></button>:voice.state==='listening'?<><progress aria-label="Microphone level" max={1} value={voice.inputLevel}/><button className={styles.listening} onClick={voice.stopListening}>{beginner?'✓ Done':'Finish answer'}</button></>:voice.state==='speaking'?<button onClick={voice.startListeningNow}><UiText text={beginner?'🎙 My turn':'Start answering'}/></button>:voice.state==='connecting'||voice.state==='thinking'?<button className={styles.secondary} onClick={voice.cancelAttempt}>{beginner?'↻ Try again':'Cancel and retry this question'}</button>:null}
  {(voice.error||voice.feedback&&!voice.retryHelp)&&<p className={styles.feedback} role="status">{voice.error||voice.feedback}</p>}
 </div>;
}
