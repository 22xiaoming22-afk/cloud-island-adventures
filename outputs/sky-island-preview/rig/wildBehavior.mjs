import {collisionSnapshot} from '../world.mjs';
import {encounterFor} from './encounters.mjs';
import {homeGatheringSpot} from './homeAdventure.mjs';
import {combatParticipants,pursuitGoal} from './combatPressure.mjs';
import {nearHome,wildRestricted} from './homeSafety.mjs';
import {stepWildRespawns} from './wildRespawn.mjs';
const brains=new WeakMap();
export const ordinaryWild=o=>o.type==='slime'&&!o.raid&&!encounterFor(o)&&!!o.home;
function brain(o){let b=o.cloudChase||brains.get(o);if(!b){b={aware:false,returning:false,path:[],repath:0};if(Object.hasOwn(o,'cloudChase'))o.cloudChase=b;else brains.set(o,b);}return b;}
export function isChasing(o){const b=o.cloudChase||brains.get(o);return !!(b?.aware||b?.returning);}
function pathTo(s,o,goal,isBlocked){
 const start={x:Math.round(o.x),y:Math.round(o.y)},q=[start],prev=new Map([[`${start.x},${start.y}`,null]]);let end=null;
 for(let i=0;i<q.length&&i<220;i++){const a=q[i];if(Math.hypot(a.x-goal.x,a.y-goal.y)<1.2){end=a;break;}
  for(const[dx,dy]of [[1,0],[0,1],[-1,0],[0,-1]]){const p={x:a.x+dx,y:a.y+dy},k=`${p.x},${p.y}`;if(prev.has(k)||wildRestricted(s,p.x,p.y)||Math.hypot(p.x-o.home.x,p.y-o.home.y)>10||isBlocked(p.x,p.y))continue;prev.set(k,a);q.push(p);}
 }
 const path=[];while(end){path.unshift(end);end=prev.get(`${end.x},${end.y}`);}return path.slice(1);
}
export function stepWildBehavior(s,d,dt){
 if(d.paused||d.phase!=='day'||s.creative||!Number.isFinite(dt)||dt<=0)return;dt=Math.min(dt,.1);
 const revived=stepWildRespawns(s,d,dt);if(revived){brains.delete(revived);if(Object.hasOwn(revived,'cloudChase'))revived.cloudChase=null;}
 let snapshot;const isBlocked=(x,y)=>(snapshot??=collisionSnapshot(s))(x,y);
 const participants=combatParticipants(s,encounterFor);
 for(const o of s.objects){if(!ordinaryWild(o))continue;const b=brain(o);
  if(o.hp<=0){b.aware=false;b.returning=false;b.path=[];b.repath=0;continue;}
  // The encounter engine owns wake/lifetime timers and mother cleanup. An
  // emerging or orphaned ally must not move on an old returning/chase path.
  if(o.isSummoned===true&&(o.summonedWake>0||!s.objects.some(parent=>parent.id===o.summonedBy&&parent.hp>0&&!parent.raid))){b.aware=false;b.returning=false;b.path=[];b.repath=0;o.windup=0;o.moving=false;continue;}
  const dist=Math.hypot(o.x-s.hero.x,o.y-s.hero.y),homeDistance=Math.hypot(o.x-o.home.x,o.y-o.home.y);
  if(!participants.has(o)){b.returning=(b.aware||b.returning)&&homeDistance>1.2;b.aware=false;o.windup=0;if(!b.returning){b.path=[];continue;}}
  // An idle patrol may leave its exact spawn. Only disengaging combat or
  // leaving the leash starts a return trip; distance from the player alone
  // must not continually cancel peaceful roaming.
  if(nearHome(s,s.hero.x,s.hero.y)||homeGatheringSpot(s,d)||homeDistance>9||dist>10){const disengaging=b.aware||b.returning||homeDistance>9;b.aware=false;b.returning=disengaging&&homeDistance>1.2;}
  else if(!b.returning&&(o.isSummoned!==true||participants.has(o))&&(dist<6||o.hitTime>0||o.isSummoned===true))b.aware=true;
  if(b.returning&&homeDistance<1.2){b.returning=false;b.path=[];}
  if(!b.aware&&!b.returning)continue;
  if(o.windup||o.rest>0||o.spiritStun>0)continue;
  if(b.aware&&dist<1.2)continue;
  const approach=b.returning?o.home:pursuitGoal(s,o,participants),goal=!b.returning&&isBlocked(Math.round(approach.x),Math.round(approach.y))?s.hero:approach;b.repath-=dt;
  if(b.repath<=0){b.path=pathTo(s,o,goal,isBlocked);b.repath=.65;}
  const p=b.path[0];if(!p)continue;if(isBlocked(p.x,p.y)){b.path=[];b.repath=0;continue;}
  const dx=p.x-o.x,dy=p.y-o.y,len=Math.hypot(dx,dy),speed=o.kind==='runner'?3.15:o.kind==='stone'?1.65:2.45,step=Math.min(len,dt*speed*(o.slow>0?.65:1));
  if(len>0){o.x+=dx/len*step;o.y+=dy/len*step;}if(len<=step)b.path.shift();
 }
}
