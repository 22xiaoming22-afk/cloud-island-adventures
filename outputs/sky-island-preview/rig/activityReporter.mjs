import {PARENT_AUTH_CHANGE_KEY} from './parentSession.mjs';

const areas=new Set(['lobby','story','room','island','cave','speaking']);
const sceneWait=9000,heartbeatWait=50000,idleAfter=90000;

export function islandActivityArea({ready,preview,returning,cave,caveReady}){
 if(!ready||preview||returning)return null;
 return cave?(caveReady?'cave':null):'island';
}

// Only send the coarse area. The authenticated server supplies identity and time.
export function createActivityReporter(win,getArea,{enabled=true}={}){
 if(!enabled)return {destroy(){}};
 const doc=win.document,controller=new AbortController();
 const inputs=['pointerdown','keydown','touchstart'];
 const readGeneration=()=>{try{return win.localStorage.getItem(PARENT_AUTH_CHANGE_KEY);}catch{return undefined;}};
 const generation=readGeneration();
 let lastInput=win.performance.now(),lastSent=-Infinity,lastArea=null,confirmArea=false;
 let pending=false,blocked=generation===undefined,away=false;
 async function pulse(){
  if(blocked||pending||away||doc.visibilityState!=='visible'||controller.signal.aborted)return;
  if(generation!==readGeneration()){blocked=true;return;}
  const flags=doc.documentElement?.dataset;
  if(flags?.parentSessionPaused==='true'||flags?.cloudSyncPaused==='true')return;
  const area=getArea(),now=win.performance.now(),changed=area!==lastArea;
  if(!areas.has(area)||now-lastInput>idleAfter||now-lastSent<(changed||confirmArea?sceneWait:heartbeatWait))return;
  pending=true;lastSent=now;lastArea=area;
  // A previous document may have just reported a different area. One retry
  // after the server's 8-second area throttle lets the actual new scene win.
  confirmArea=changed;
  try{
   const r=await win.fetch('/api/operations/activity',{method:'POST',credentials:'same-origin',headers:{'x-skysprig-area':area},signal:controller.signal,cache:'no-store'});
   if([401,403,404].includes(r.status))blocked=true;
  }catch{/* An unavailable activity endpoint must never interrupt play. */}
  finally{pending=false;}
 }
 const input=event=>{if(event.isTrusted){lastInput=win.performance.now();void pulse();}};
 const refresh=()=>void pulse();
 const pagehide=()=>{away=true;};
 const pageshow=()=>{away=false;refresh();};
 for(const type of inputs)win.addEventListener(type,input,{passive:true});
 win.addEventListener('pagehide',pagehide);win.addEventListener('pageshow',pageshow);
 doc.addEventListener('visibilitychange',refresh);
 const timer=win.setInterval(refresh,2000);
 refresh();
 return {destroy(){
  controller.abort();win.clearInterval(timer);
  for(const type of inputs)win.removeEventListener(type,input);
  win.removeEventListener('pagehide',pagehide);win.removeEventListener('pageshow',pageshow);
  doc.removeEventListener('visibilitychange',refresh);
 }};
}
