'use client';
import {useEffect} from 'react';

export function ActivityPing({area}:{area:'lobby'|'story'|'island'|'cave'|'room'|'speaking'}){
 useEffect(()=>{
  const controller=new AbortController();
  let lastInput=performance.now(),lastSend=-Infinity,pending=false,blocked=false;
  const inputs=['pointerdown','keydown','touchstart'] as const;
  const pulse=async()=>{
   const now=performance.now();
   if(blocked||pending||document.visibilityState!=='visible'||now-lastInput>90000||now-lastSend<50000)return;
   pending=true;lastSend=now;
   try{
    const r=await fetch('/api/operations/activity',{method:'POST',credentials:'same-origin',headers:{'x-skysprig-area':area},signal:controller.signal,cache:'no-store'});
    if([401,403,404].includes(r.status))blocked=true;
   }catch{/* Metrics must not interrupt play. */}finally{pending=false;}
  };
  const noteInput=(event:Event)=>{if(event.isTrusted){lastInput=performance.now();void pulse();}};
  const interval=window.setInterval(pulse,15000);
  for(const type of inputs)window.addEventListener(type,noteInput,{passive:true});
  void pulse();
  return ()=>{controller.abort();clearInterval(interval);for(const type of inputs)window.removeEventListener(type,noteInput);};
 },[area]);
 return null;
}
