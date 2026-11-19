'use client';

import {useCallback,useEffect,useRef,useState} from 'react';
import {capture} from '@/modules/AdultTrial/capture';
import type {LearningAssessment} from '@/modules/Save/storage';
import type {Difficulty,MissionTurn} from './contracts';
import type {AnswerSupport} from './answerSupport';
import {loadFixedSpeech,playFixedSpeech} from './fixedSpeech';
import {sceneClue,type RetrySupport} from './retrySupport';

export type CoinVoiceState='idle'|'connecting'|'speaking'|'ready'|'listening'|'thinking'|'complete'|'error';
const endpoint='/api/speaking-coins';
const bank='/assets/cultivation/speech-mini-v1/manifest.json';
type CoinRun={id:string;nextTurn:number;turnCount:number};
type Wallet={balance:number;run:CoinRun|null;lastCompleted:string|null;ready:boolean;consented:boolean};
type MicPolicy={allowsFeature?:(feature:string)=>boolean};
function microphoneBlocked(){
 const doc=document as Document&{permissionsPolicy?:MicPolicy;featurePolicy?:MicPolicy};
 return (doc.permissionsPolicy??doc.featurePolicy)?.allowsFeature?.('microphone')===false;
}
const statusRequest=(mission:string,signal:AbortSignal)=>fetch(endpoint+'?mission='+encodeURIComponent(mission),{credentials:'same-origin',cache:'no-store',redirect:'error',signal});
const write=(mission:string,action:string,request:string,signal:AbortSignal,headers:Record<string,string>={},body?:ArrayBuffer)=>
 fetch(endpoint,{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',signal,headers:{'x-coin-mission':mission,'x-coin-action':action,'x-coin-request':request,...headers},body});
const receiptKey=(mission:string)=>'skysprig-coin-receipt-v1:'+mission;
function getReceipt(mission:string){try{return sessionStorage.getItem(receiptKey(mission));}catch{return null;}}
function storeReceipt(mission:string,value:string|null){try{if(value)sessionStorage.setItem(receiptKey(mission),value);else sessionStorage.removeItem(receiptKey(mission));}catch{/* wallet persistence is server-side */}}

export function useCoinMission(mission:string|undefined,turns:MissionTurn[],difficulty:Difficulty,volume:number,onAnswer:(turnId:string,assessment:LearningAssessment)=>void,onComplete:()=>void){
 const [checked,setChecked]=useState<string|null>(null),[wallet,setWallet]=useState<Wallet|null>(null);
 const [owned,setOwned]=useState(false),[state,setState]=useState<CoinVoiceState>('idle');
 const [turnIndex,setTurnIndex]=useState(0),[retryHelp,setRetryHelp]=useState<RetrySupport|null>(null);
 const [error,setError]=useState(''),[feedback,setFeedback]=useState('');
 const [claim,setClaim]=useState(false);
 const run=useRef<CoinRun|null>(null),live=useRef<AbortController|null>(null),startingId=useRef<string|null>(null);
 const stopAudio=useRef<(()=>void)|null>(null),stopMic=useRef<(()=>void)|null>(null);
 const support=useRef<AnswerSupport>('independent');
 const callbacks=useRef({onAnswer,onComplete});
 useEffect(()=>{callbacks.current={onAnswer,onComplete};},[onAnswer,onComplete]);
 const abort=useCallback(()=>{live.current?.abort();live.current=null;stopAudio.current?.();stopAudio.current=null;stopMic.current=null;},[]);
 const reset=useCallback(()=>{abort();run.current=null;startingId.current=null;support.current='independent';setTurnIndex(0);setState('idle');setRetryHelp(null);setFeedback('');setError('');},[abort]);
 useEffect(()=>{
  let disposed=false;
  queueMicrotask(()=>{if(!disposed){reset();if(mission)void check();}});
  let probe:AbortController|null=null;
  const check=async()=>{
   if(!mission||disposed)return;
   probe?.abort();const c=new AbortController();probe=c;
   const timer=setTimeout(()=>c.abort(),8000);
   let allowed=false,next:Wallet|null=null;
   try{const res=await statusRequest(mission,c.signal);allowed=res.status!==404;if(res.ok)next=await res.json();}
   catch{allowed=true;} // A failed check never silently falls back to the legacy mic.
   finally{clearTimeout(timer);}
   if(probe!==c)return;
   setOwned(allowed);setWallet(next);setChecked(mission);
   setClaim(!!next?.lastCompleted&&!next?.run&&getReceipt(mission)===next.lastCompleted);
  };
  const hide=()=>{if(document.hidden){abort();setState(s=>s==='complete'?s:'idle');}else void check();};
  if(mission){window.addEventListener('online',check);document.addEventListener('visibilitychange',hide);}
  return()=>{disposed=true;const old=probe;probe=null;old?.abort();abort();window.removeEventListener('online',check);document.removeEventListener('visibilitychange',hide);};
 },[abort,mission,reset]);
 const complete=useCallback(()=>{
  if(!mission)return;
  setState('complete');setClaim(false);run.current=null;
  callbacks.current.onComplete();
  storeReceipt(mission,null);
 },[mission]);
 const consent=async()=>{
  if(!mission||live.current||!wallet?.ready||wallet.consented)return;
  const c=new AbortController();live.current=c;setError('');setState('connecting');
  const timer=setTimeout(()=>c.abort(),8000);
  try{
   const reply=await write(mission,'consent',crypto.randomUUID(),c.signal,{'x-coin-consent':'speech-judging-v1'});
   if(!reply.ok||!(await reply.json()).consented)throw Error();
   if(live.current===c)setWallet(current=>current?{...current,consented:true}:current);
  }catch{if(live.current===c)setError('無法儲存同意，請再勾選一次。沒有扣幣。');}
  finally{clearTimeout(timer);if(live.current===c){live.current=null;setState('idle');}}
 };
 const connect=async()=>{
  if(!mission||live.current)return;
  const c=new AbortController();live.current=c;setError('');setFeedback('');setState('connecting');
  try{
   const check=await statusRequest(mission,c.signal);
   if(!check.ok)throw Error('Unavailable. No new coin was used.');
   const next:Wallet=await check.json();setWallet(next);
   const saved=getReceipt(mission);
   if(!next.run&&saved&&saved===next.lastCompleted){setClaim(true);setState('idle');return;}
   if(!next.ready)throw Error('Voice is not ready. No new coin was used.');
   if(!next.consented){setState('idle');return;}
   // A previously displayed start cannot become an unexpected paid replay
   // after another tab finishes. Refresh the confirmation and ask again.
   if(!next.run&&next.lastCompleted!==wallet?.lastCompleted){setState('idle');setFeedback('This task was updated. Check before starting again.');return;}
   if(!next.run&&next.balance===0)throw Error('No speaking coins. Ask a parent.');
   if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder!=='function'||typeof OfflineAudioContext!=='function')
    throw Error('This browser cannot record. No coin was used.');
   if(microphoneBlocked())throw Error('The microphone is blocked on this page. No coin was used.');
   startingId.current??=crypto.randomUUID();
   const res=await write(mission,'start',startingId.current,c.signal,next.lastCompleted?{'x-coin-last-completed':next.lastCompleted}:{});
   if(!res.ok)throw Error('Could not confirm. Reconnect to continue.');
   const result=await res.json();
   if(c.signal.aborted)return;
   if(result.state==='stale'||result.state==='completed'){startingId.current=null;setState('idle');setFeedback('Refresh to check the finished task.');return;}
   if(result.state==='insufficient')throw Error('No speaking coins. Ask a parent.');
   if(!['opened','resumed'].includes(result.state)||typeof result.id!=='string'||result.turnCount!==turns.length||!Number.isInteger(result.nextTurn)||!turns[result.nextTurn])
    throw Error('This task needs an update. Please check with a parent.');
   const opened={id:result.id,turnCount:result.turnCount,nextTurn:result.nextTurn};
   run.current=opened;storeReceipt(mission,opened.id);setTurnIndex(opened.nextTurn);
   setWallet({...next,balance:result.balance,run:opened});setState('ready');
  }catch(reason){if(!c.signal.aborted){setState('error');setError(reason instanceof Error?reason.message:'Try again. Your task is saved.');}}
  finally{if(live.current===c)live.current=null;}
 };
 const startListening=async()=>{
  if(!mission||!run.current||live.current)return;
  const c=new AbortController();live.current=c;
  const active=run.current,current=turns[active.nextTurn];
  if(!current){live.current=null;return;}
  document.dispatchEvent(new Event('game-narration-interrupt'));
  setError('');setFeedback('');setState('connecting');
  try{
   const pcm=await capture(c.signal,stop=>{stopMic.current=stop;setState('listening');});
   if(c.signal.aborted)return;
   stopMic.current=null;setState('thinking');
   const reply=await write(mission,'answer',crypto.randomUUID(),c.signal,{'x-coin-run':active.id,'x-coin-turn':String(active.nextTurn),'content-type':'application/octet-stream'},pcm);
   const answer=await reply.json();
   if(c.signal.aborted)return;
   if(!reply.ok){
    if(answer.error==='consent_required'){run.current=null;setWallet(current=>current?{...current,consented:false}:current);setState('idle');return;}
    if(answer.error==='no_audio'){setError('I did not hear you. Try again.');setState('ready');return;}
    if(answer.error==='limited'){setError('Speaking is at today’s limit. Your task is saved.');setState('idle');return;}
    throw Error('Tap Resume to continue. No extra coin.');
   }
   const correct=answer.state==='next'||answer.state==='completed';
   if(!correct&&answer.state!=='retry')throw Error('Tap Resume to continue. No extra coin.');
   callbacks.current.onAnswer(current.id,{correct,answerLevel:1,speakingSupport:support.current,durationSeconds:pcm.byteLength/48000});
   if(!correct){setRetryHelp({turnId:current.id,message:sceneClue(current.prompt,current.hints[1]).caption});setState('ready');return;}
   setRetryHelp(null);support.current='independent';
   if(answer.state==='completed'){complete();return;}
   if(answer.nextTurn!==active.nextTurn+1||!turns[answer.nextTurn])throw Error('Tap Resume to continue. No extra coin.');
   run.current={...active,nextTurn:answer.nextTurn};setTurnIndex(answer.nextTurn);setState('ready');
  }catch(reason){if(!c.signal.aborted){setState('error');setError(reason instanceof Error&&reason.message.startsWith('Tap Resume')?reason.message:'Could not finish this answer. Resume without spending another coin.');}}
  finally{if(live.current===c)live.current=null;}
 };
 const replayPrompt=()=>{
  if(!turns[turnIndex])return;abort();setState('speaking');
  const c=new AbortController();live.current=c;
  const next=()=>{if(!c.signal.aborted){live.current=null;setState(run.current?'ready':'idle');}};
  void loadFixedSpeech(bank).then(()=>{if(c.signal.aborted)return;stopAudio.current=playFixedSpeech(turns[turnIndex].prompt,next,next,volume,bank);if(!stopAudio.current)next();},next);
 };
 const cancelAttempt=()=>{abort();setState(run.current?'ready':'idle');};
 const stopListening=()=>stopMic.current?.();
 const markSupport=useCallback((value:AnswerSupport)=>{if(value==='model'||support.current==='independent')support.current=value;},[]);
 const startListeningNow=()=>{abort();void startListening();};
 const probing=!!mission&&checked!==mission;
 const coin=owned&&checked===mission?{balance:wallet?.balance??null,ready:wallet?.ready===true,needsConsent:!claim&&wallet?.ready===true&&wallet.consented!==true,consent,label:claim?'Finish saved task':wallet?.run?'Resume · no extra coin':wallet?.lastCompleted?'Replay · 1 coin':'Unlock whole task · 1 coin',claim}:null;
 return {probing,coin,state,turnIndex,feedback,retryHelp,error,adaptiveLevel:difficulty,inputLevel:0,speechActionLabel:'Answer now',
  currentTurn:turns[turnIndex]??null,markSupport,cancelAttempt,connect:claim?async()=>complete():connect,stopListening,startListeningNow,
  continueToPrompt:startListening,replayPrompt,replayReady:state==='ready',reset,close:abort};
}
