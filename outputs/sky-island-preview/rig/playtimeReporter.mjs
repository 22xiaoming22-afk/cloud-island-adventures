import {PARENT_AUTH_CHANGE_KEY} from './parentSession.mjs';

// Only coarse active seconds leave the browser. Never persist individual inputs.
export function createPlaytimeReporter(win,getArea){
  const doc=win.document;
  const controller=new AbortController();
  const options={credentials:'same-origin',cache:'no-store',signal:controller.signal};
  const now=()=>win.performance.now();
  const readGeneration=()=>{try{return win.localStorage.getItem(PARENT_AUTH_CHANGE_KEY);}catch{return undefined;}};
  const generation=readGeneration();
  let allowed=false,pending=false,preferenceVersion=0,away=false;
  let lastInput=now(),lastCheck=-Infinity,previous=now(),previousArea=null,elapsed=0;
  function reset(){previous=now();previousArea=null;elapsed=0;}
  async function refresh(){
    lastCheck=now();
    const version=++preferenceVersion;
    try{
      const response=await win.fetch('/api/playtime',options);
      const next=response.ok&&(await response.json()).enabled===true;
      if(version!==preferenceVersion||controller.signal.aborted)return;
      if(next!==allowed)reset();
      allowed=next;
    }catch{if(version===preferenceVersion){allowed=false;reset();}}
  }
  function tick(){
    const time=now(),gap=time-previous;previous=time;
    if(generation===undefined||generation!==readGeneration()){controller.abort();return;}
    if(controller.signal.aborted)return;
    if(!away&&doc.visibilityState==='visible'&&time-lastCheck>=60000)void refresh();
    const flags=doc.documentElement.dataset;
    const area=(!allowed||away||doc.visibilityState!=='visible'||flags.parentSessionPaused==='true'||
      flags.cloudSyncPaused==='true'||time-lastInput>90000)?null:getArea();
    const region=area?(['story','room','island'].includes(area)?area:'other'):null;
    const lastRegion=previousArea;
    const changedArea=region!==lastRegion;
    if(lastRegion&&gap>=0&&gap<=5000)elapsed+=gap;
    previousArea=region;
    const sendRegion=lastRegion||region;
    const due=elapsed>=10000||(changedArea&&elapsed>=1000)||(!lastRegion&&region);
    if(!due||pending||!sendRegion){if(changedArea)elapsed=0;return;}
    const seconds=Math.min(20,Math.floor(elapsed/1000));
    elapsed=0;pending=true;
    win.fetch('/api/playtime',{...options,method:'POST',headers:{'x-playtime-area':sendRegion,'x-playtime-seconds':String(seconds)}})
      .then(async r=>{if(r.ok&&(await r.json()).enabled===false){allowed=false;reset();}})
      .catch(()=>{}).finally(()=>{pending=false;});
  }
  const input=e=>{if(e.isTrusted)lastInput=now();};
  const changed=()=>{allowed=false;reset();void refresh();};
  const storage=e=>{if(e.key==='skysprig.playtime.changed')changed();};
  const suspend=()=>{away=true;tick();reset();};
  const resume=()=>{away=false;reset();tick();};
  const events=[['pointerdown',input],['pointermove',input],['keydown',input],['touchmove',input],['pagehide',suspend],['pageshow',resume],['storage',storage],['playtimechange',changed]];
  for(const [name,fn] of events)win.addEventListener(name,fn,{passive:true});
  doc.addEventListener('visibilitychange',tick);
  const timer=win.setInterval(tick,1000);
  tick();
  return {destroy(){
    controller.abort();win.clearInterval(timer);
    for(const [name,fn] of events)win.removeEventListener(name,fn);
    doc.removeEventListener('visibilitychange',tick);
  }};
}
