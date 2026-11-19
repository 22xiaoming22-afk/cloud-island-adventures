// Loopback-only test orchestration. Reuses the bounded adult voice judge, not
// the game's client-authoritative Realtime data channel or any player saves.
import WebSocket from 'ws';
import {readFile} from 'node:fs/promises';
import {parseEnv} from 'node:util';
import {judge} from '../src/modules/AdultTrial/judge.mjs';
import {audible} from '../src/modules/AdultTrial/trial.mjs';
const model='gpt-realtime-2.1-mini';

export async function localOpenAITransport(){
 let key='';
 try{key=parseEnv(await readFile(new URL('../.env',import.meta.url),'utf8')).OPENAI_API_KEY?.trim()||'';}catch{/* Fail closed without logging env. */}
 return {
  ready:!!key,
  // A readiness handshake only: no response.create, prompt, or audio. This
  // runs on deliberate Start, before the database transaction spends a coin.
  probe:signal=>new Promise((resolve,reject)=>{
   if(!key||signal.aborted){reject(Error('unavailable'));return;}
   const socket=new WebSocket('wss://api.openai.com/v1/realtime?model='+encodeURIComponent(model),{
    headers:{Authorization:'Bearer '+key},handshakeTimeout:6000,followRedirects:false,maxPayload:131072,perMessageDeflate:false,
   });
   let done=false;
   const abort=()=>end(false),timer=setTimeout(abort,7000);
   function end(ready){
    if(done)return;done=true;clearTimeout(timer);signal.removeEventListener('abort',abort);
    if(socket.readyState!==WebSocket.CLOSED)socket.terminate();
    if(ready)resolve(true);else reject(Error('unavailable'));
   }
   signal.addEventListener('abort',abort,{once:true});
   socket.on('error',abort);socket.on('close',abort);
   socket.on('message',data=>{try{const e=JSON.parse(data.toString());if(e.type==='session.created')end(true);else if(e.type==='error')abort();}catch{abort();}});
   if(signal.aborted)abort();
  }),
  evaluate:({question,pcm,signal})=>judge({key,model,question,pcm,signal,budgetMs:17000}),
 };
}

export function createLiveCoinService({db,transport,now=Date.now}){
 const starting=new Set(),evaluating=new Set(),attempts=new Map(),probes=new Map();
 const error=(status,message)=>({status,error:message});
 function available(slots,actor,cap,window){
  const current=now(),stamps=(slots.get(actor)||[]).filter(t=>current-t<window);
  if(stamps.length>=cap)return false;
  slots.set(actor,[...stamps,current]);return true;
 }
 return {
  async open({actor,mission,nonce,seen,signal}){
   if(!actor||actor.operator||signal.aborted)return error(403,'denied');
   const s=await db.status(actor,mission.id);
   const open=()=>db.open(actor,mission.id,mission.turns.length,nonce,seen);
   // Resuming and duplicate receipts are database reads/aliases only. They
   // work even if the provider happens to be unavailable right now.
   if(s.run||s.lastCompleted!==seen)return {status:200,...await open()};
   if(s.balance===0)return {status:200,state:'insufficient',balance:0};
   if(!transport.ready)return error(503,'unavailable');
   if(starting.has(actor.id)||!available(probes,actor.id,8,60000))return error(429,'busy');
   starting.add(actor.id);
   try{
    if(!await transport.probe(signal)||signal.aborted)return error(503,'unavailable');
    return {status:200,...await open()};
   }catch{return error(503,'unavailable');}
   finally{starting.delete(actor.id);}
  },
  async answer({actor,mission,run,turn,pcm,signal}){
   if(!actor||actor.operator||signal.aborted)return error(403,'denied');
   if(!audible(pcm))return error(422,'no_audio');
   if(!Number.isInteger(turn)||turn<0||turn>=mission.turns.length)return error(400,'invalid');
   if(evaluating.has(actor.id))return error(409,'busy');
   evaluating.add(actor.id);
   try{
    const s=await db.status(actor,mission.id);
    if(!s.run||s.run.id!==run||s.run.nextTurn!==turn)return error(409,'changed');
    if(!transport.ready)return error(503,'unavailable');
    if(!available(attempts,actor.id,18,600000))return error(429,'limited');
    const question=mission.turns[turn];
    // Audio is held only for this request; a speaker's live result is the
    // only input that can advance the database. No retry of a paid request.
    const correct=await transport.evaluate({question,pcm,signal});
    if(signal.aborted||typeof correct!=='boolean')return error(503,'unavailable');
    const result=await db.answer(actor,run,turn,correct);
    return {status:200,state:result.state};
   }catch{return error(503,'unavailable');}
   finally{evaluating.delete(actor.id);}
  },
 };
}
