import {wildRestricted as nearHome} from './homeSafety.mjs';

export const SUMMON_RULES=Object.freeze({firstDelay:1.25,windup:.8,wake:.8,lifetime:30,perParent:2,total:6,leash:6,parentLeash:5.5,spawnRadius:4,searchRadius:7.5,searchLimit:225,heroClearance:2,actorClearance:1.25});
export const SUMMONERS=Object.freeze({
 'mirage-fox':Object.freeze({kind:'mist-bat',name:'Mist Bat',hp:2,cooldown:14,recovery:2.5,color:'#c6b9ff'}),
 'thorn-knight':Object.freeze({kind:'moss',name:'Moss Imp',hp:2,cooldown:18,recovery:2.6,color:'#b7d78d'}),
});
const threats=new WeakMap();
let sequence=0;
const point=o=>({x:o.x,y:o.y});
const finite=o=>Number.isFinite(o?.x)&&Number.isFinite(o?.y);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const isSummoner=o=>!!SUMMONERS[o?.kind]&&!o?.isSummoned&&!o?.raid;
function clock(o){const v=o.summonClock;if(!v||!Number.isFinite(v.first)||!Number.isFinite(v.cooldown))o.summonClock={first:SUMMON_RULES.firstDelay,cooldown:0};return o.summonClock;}
export function summonerState(o){const state=o.summonClock;return {first:state?.first??SUMMON_RULES.firstDelay,cooldown:state?.cooldown||0,casting:o?.intent?.move==='summon'&&o.windup>0};}
// Store a live getter, not an array snapshot: encounter AI replaces its shot
// list after filtering. Cleanup still removes the currently travelling bolts.
export function bindSummonThreats(s,getShots){threats.set(s,getShots);}
function clearShots(s,owners,parentId,all=false){const shots=threats.get(s)?.();if(!Array.isArray(shots))return;for(let i=shots.length-1;i>=0;i--){const p=shots[i];if(p.isSummoned&&(all||owners.has(p.ownerId)||p.summonedBy===parentId))shots.splice(i,1);}}
function cancel(o){if(o?.intent?.move==='summon'){o.intent=null;o.windup=0;}delete o.summonClock;}
function invalidate(o){o.hp=0;o.windup=0;o.intent=null;o.dash=null;o.moving=false;o.summonedWake=0;o.summonedLife=0;}
export function clearSummons(s,parentId){
 if(!Array.isArray(s?.objects))return 0;
 const owners=new Set();
 for(const o of s.objects){if(o.isSummoned&&(parentId===undefined||o.summonedBy===parentId)){owners.add(o.id);invalidate(o);}else if(isSummoner(o)&&(parentId===undefined||o.id===parentId))cancel(o);}
 if(owners.size)s.objects=s.objects.filter(o=>!owners.has(o.id));
 clearShots(s,owners,parentId,parentId===undefined);return owners.size;
}
function engaged(s,o){return isSummoner(o)&&o.hp>0&&finite(o)&&finite(o.home)&&finite(s.hero)&&distance(s.hero,o.home)<=SUMMON_RULES.leash&&distance(s.hero,o)<=SUMMON_RULES.leash&&distance(o,o.home)<=SUMMON_RULES.parentLeash;}

// One bounded local flood-fill per cast, never a world-wide or per-frame BFS.
// Disconnected clear pockets are not valid spawn sites. Existing floors are
// also excluded as spawn sites, including bridges over water and houses.
function spawnSearch(s,o,isBlocked){
 const origin={x:Math.round(s.hero.x),y:Math.round(s.hero.y)},queue=[origin],seen=new Set(),blocked=new Map();
 const safe=p=>{const key=`${p.x},${p.y}`;if(!blocked.has(key))blocked.set(key,distance(p,o.home)>SUMMON_RULES.searchRadius||nearHome(s,p.x,p.y)||isBlocked(p.x,p.y));return !blocked.get(key);};
 if(!safe(origin))return seen;
 seen.add(`${origin.x},${origin.y}`);
 for(let at=0;at<queue.length&&at<SUMMON_RULES.searchLimit;at++)for(const[dx,dy]of [[1,0],[0,1],[-1,0],[0,-1]]){
  const p={x:queue[at].x+dx,y:queue[at].y+dy},key=`${p.x},${p.y}`;if(seen.has(key)||!safe(p))continue;seen.add(key);queue.push(p);
 }
 return seen.has(`${Math.round(o.x)},${Math.round(o.y)}`)?seen:new Set();
}
function validSpot(s,o,p,isBlocked,reserved=[]){
 return finite(p)&&distance(p,o.home)<=SUMMON_RULES.parentLeash&&!nearHome(s,p.x,p.y)&&!isBlocked(p.x,p.y)&&!s.tiles.has(`${p.x},${p.y}`)&&distance(p,s.hero)>=SUMMON_RULES.heroClearance&&distance(p,s.hero)<10&&
  !s.objects.some(actor=>actor.hp>0&&distance(actor,p)<SUMMON_RULES.actorClearance)&&!reserved.some(q=>distance(q,p)<SUMMON_RULES.actorClearance);
}
function chooseSpots(s,o,count,isBlocked){
 const reachable=spawnSearch(s,o,isBlocked),candidates=[];
 for(let dx=-SUMMON_RULES.spawnRadius;dx<=SUMMON_RULES.spawnRadius;dx++)for(let dy=-SUMMON_RULES.spawnRadius;dy<=SUMMON_RULES.spawnRadius;dy++){
  if(Math.hypot(dx,dy)<1.5||Math.hypot(dx,dy)>SUMMON_RULES.spawnRadius)continue;const p={x:Math.round(o.x)+dx,y:Math.round(o.y)+dy};if(reachable.has(`${p.x},${p.y}`))candidates.push(p);
 }
 candidates.sort((a,b)=>distance(b,s.hero)-distance(a,s.hero)||distance(a,o)-distance(b,o)||a.x-b.x||a.y-b.y);
 const chosen=[];for(const p of candidates){if(validSpot(s,o,p,isBlocked,chosen))chosen.push(p);if(chosen.length===count)break;}return chosen.length===count?chosen:[];
}
function countFor(s,o){return Math.max(0,Math.min(SUMMON_RULES.perParent-s.objects.filter(a=>a.isSummoned&&a.summonedBy===o.id&&a.hp>0).length,SUMMON_RULES.total-s.objects.filter(a=>a.isSummoned&&a.hp>0).length));}
function spawn(s,o,targets){
 const def=SUMMONERS[o.kind];
 for(const p of targets){while(s.objects.some(a=>a.id===`summoned-${o.id}-${sequence+1}`))sequence++;s.objects.push({id:`summoned-${o.id}-${++sequence}`,type:'slime',kind:def.kind,name:def.name,...p,home:{...o.home},hp:def.hp,maxHp:def.hp,facing:o.facing||-1,phase:sequence%4,windup:0,intent:null,dash:null,rest:SUMMON_RULES.wake,isSummoned:true,summonedBy:o.id,summonedWake:SUMMON_RULES.wake,summonedLife:SUMMON_RULES.lifetime,summonedAge:0,rewardClaimed:true,practiceOnly:true});}
}
function prune(s,dt,paused){
 const parents=new Map(s.objects.filter(isSummoner).map(o=>[o.id,o])),remove=new Set(),counts=new Map();let total=0;
 const drop=o=>{remove.add(o.id);invalidate(o);};
 for(const o of s.objects){if(!o.isSummoned)continue;const parent=parents.get(o.summonedBy);
  if(!(o.hp>0)||!parent||!engaged(s,parent)||!finite(o)||distance(o,parent.home)>SUMMON_RULES.leash+.5||nearHome(s,o.x,o.y)){drop(o);continue;}
  const count=counts.get(parent.id)||0;if(count>=SUMMON_RULES.perParent||total>=SUMMON_RULES.total){drop(o);continue;}counts.set(parent.id,count+1);total++;
  if(paused)continue;
  o.summonedWake=Math.max(0,(Number.isFinite(o.summonedWake)?o.summonedWake:SUMMON_RULES.wake)-dt);o.summonedAge=Math.max(0,(Number.isFinite(o.summonedAge)?o.summonedAge:0)+dt);o.summonedLife=Math.max(0,(Number.isFinite(o.summonedLife)?o.summonedLife:SUMMON_RULES.lifetime)-dt);
  if(o.summonedLife<=0)drop(o);
 }
 if(remove.size){s.objects=s.objects.filter(o=>!remove.has(o.id));clearShots(s,remove);}
 for(const parent of parents.values())if(!engaged(s,parent)){cancel(parent);clearShots(s,remove,parent.id);}
}

// Returns actors whose summon anticipation/release owns this tick; ordinary
// attack AI must skip them so two moves can never release simultaneously.
export function stepSummoners(s,d={},dt,isBlocked=()=>true,context={}){
 const handled=new Set();if(!Array.isArray(s?.objects)||!(s.tiles instanceof Map)||!finite(s.hero)||!Number.isFinite(dt)||dt<=0)return handled;
 dt=Math.min(dt,.1);
 if(s.creative||s.hp<=0||context.safe||nearHome(s,s.hero.x,s.hero.y)||d.phase!=='day'){clearSummons(s);return handled;}
 prune(s,dt,!!d.paused);if(d.paused)return handled;
 for(const o of [...s.objects]){
  if(!isSummoner(o)||!engaged(s,o))continue;const def=SUMMONERS[o.kind],state=clock(o);
  if(o.spiritStun>0){if(o.intent?.move==='summon'){o.intent=null;o.windup=0;state.cooldown=def.cooldown;handled.add(o);}continue;}
  if(o.intent?.move==='summon'){
   handled.add(o);o.windup=Math.max(0,o.windup-dt);if(o.windup>0)continue;
   const targets=o.intent.targets||[];o.intent=null;o.rest=def.recovery;state.cooldown=def.cooldown;
   const count=countFor(s,o),reachable=spawnSearch(s,o,isBlocked);
   if(targets.length&&targets.length<=count&&targets.every((p,i)=>reachable.has(`${p.x},${p.y}`)&&validSpot(s,o,p,isBlocked,targets.slice(0,i))))spawn(s,o,targets);
   continue;
  }
  state.first=Math.max(0,state.first-dt);state.cooldown=Math.max(0,state.cooldown-dt);
  if(state.first>0||state.cooldown>0||o.windup>0||o.intent||o.dash)continue;
  const count=countFor(s,o);if(!count)continue;const targets=chooseSpots(s,o,count,isBlocked);
  if(!targets.length){state.cooldown=def.cooldown;continue;}
  o.windup=SUMMON_RULES.windup;o.rest=0;o.intent={move:'summon',duration:SUMMON_RULES.windup,total:SUMMON_RULES.windup,origin:point(o),...point(o),targets,summonKind:def.kind,text:'Calling allies!'};handled.add(o);
 }
 return handled;
}
