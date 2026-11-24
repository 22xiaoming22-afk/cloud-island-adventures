// Only bounded operational signals. No answer IDs, raw durations, device
// fingerprint, browser storage writes, or game state are sent to the backend.
const endpoint='/api/operations/insights';
const trail=new Set(['trail_start','trail_done','trail_retry']);
const journey=new Set(['journey_lobby','journey_island','journey_task']);
const health=new Set(['load_slow','load_failed','disconnect','save_failed']);
const scenes=new Set(['lobby','story','room','island','cave','speaking']);
const devices=new Set(['keyboard','small-touch','large-touch']);
export const slowLoadMs=8000;
export function validOpsMetric(kind,subject,device){
 if(trail.has(kind))return device==='none'&&/^(?:[1-9]|[1-3][0-9]|40|story-trail-(?:[1-9]|[1-4][0-9]|50))$/.test(subject);
 if(journey.has(kind))return subject==='first'&&device==='none';
 return health.has(kind)&&scenes.has(subject)&&devices.has(device);
}
export function metricDevice(win){
 return !win.matchMedia?.('(any-pointer: coarse)')?.matches?'keyboard':
  Math.min(win.screen?.width||win.innerWidth,win.screen?.height||win.innerHeight)<600?'small-touch':'large-touch';
}
export function createOpsReporter(win,enabled,request=win.fetch.bind(win),accountStorage=()=>win.localStorage){
 const pending=new Set(),reported=new Set();let blocked=false;
 const currentAuth=()=>{try{return accountStorage().getItem('cloud-island-parent-auth-change-v1');}catch{return undefined;}};
 const generation=enabled?currentAuth():undefined;
 function capture(kind,subject,device='none'){
  const key=[kind,subject,device].join(':');
  if(!enabled||blocked||generation===undefined||generation!==currentAuth()||pending.has(key)||reported.has(key)||!validOpsMetric(kind,subject,device))return;
  pending.add(key);
  void request(endpoint,{method:'POST',credentials:'same-origin',cache:'no-store',keepalive:true,
   headers:{'x-skysprig-event':key}}).then(response=>{
   if(response.ok)reported.add(key);
   else if([401,403,404].includes(response.status))blocked=true;
  }).catch(()=>{/* Telemetry never interrupts play. */}).finally(()=>pending.delete(key));
 }
 return {capture,issue:(kind,area)=>capture(kind,area,metricDevice(win))};
}
let islandReporter,queuedDisconnect;
export function islandMetrics(){
 if(!islandReporter)islandReporter=createOpsReporter(window,document.documentElement.dataset.opsInsights==='true');
 return islandReporter;
}
export function islandConnectionLost(area){
 if(document.documentElement?.dataset?.opsInsights!=='true')return;
 // A truly offline event can be reported once on return, but the reporter
 // discards it if the game's account marker changed in the meantime.
 const reporter=islandMetrics();
 if(navigator.onLine===false){
  if(!queuedDisconnect){queuedDisconnect=area;window.addEventListener('online',()=>{
   const scene=queuedDisconnect;queuedDisconnect=undefined;reporter.issue('disconnect',scene);
  },{once:true});}
 }else reporter.issue('disconnect',area);
}
