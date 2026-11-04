// Smooth the display between confirmed poses without inventing attacks, hits or paths.
export function actorFrames(){
 let previous=new Map(),at=null,duration=0;
 const mix=(a,b,t)=>a+(b-a)*t;
 function pose(actor,now){
  const from=previous.get(actor.id);
  if(!from||from.to!==actor||!duration)return actor;
  const t=Math.max(0,Math.min(1,(now-at)/duration));if(t===1)return actor;
  const v=from.view;v.x=mix(from.x,actor.x,t);v.y=mix(from.y,actor.y,t);v.walk=mix(from.walk,actor.walk??from.walk,t);return v;
 }
 function accept(actors,now){
  const next=new Map();
  for(const actor of actors){const last=previous.get(actor.id)?.to;const p=last&&pose(last,now);
   const continuous=p&&p.hp>0&&actor.hp>0&&Math.hypot(actor.x-p.x,actor.y-p.y)<3;
   next.set(actor.id,{to:actor,x:continuous?p.x:actor.x,y:continuous?p.y:actor.y,walk:continuous?p.walk||0:actor.walk||0,view:{...actor}});
  }
  // Match a delayed snapshot cadence without extrapolating past a wall, hit or death.
  duration=at===null?0:Math.min(1250,Math.max(50,now-at));at=now;previous=next;
 }
 return {accept,pose,reset(){previous.clear();at=null;duration=0;}};
}
// Bounded visual prediction. The command journal, rewards and authoritative
// position are separate. Unacknowledged tiles are never a source of rewards.
import {heading,steerPoint,STEP_MS} from './steering.mjs';
export function createGroundMotion({start,blocked,animate}){
 let base={x:start.x,y:start.y},queue=[],due=0,retryAt=0,flight=null,lastSent=-Infinity;
 const end=()=>queue.at(-1)?.end||base;
 const pos=p=>({x:p.x,y:p.y});
 const same=(a,b)=>a.x===b.x&&a.y===b.y;
 function clear(p){queue=[];base=pos(p);flight=null;retryAt=0;}
 return {end,base:()=>base,pending:()=>queue.length,mark:()=>queue.at(-1),through:mark=>queue.indexOf(mark)+1,microPending:()=>!!queue[0]?.micro,tilesPending:()=>queue.length&&!queue[0].micro,active:()=>!!flight,
  steer(x,y,ms){
   if(!x&&!y||queue.length>=32||ms<due||queue.some(i=>!i.micro))return false;
   const code=heading(x,y),next=steerPoint(end(),code,blocked);if(!next)return false;
   queue.push({end:next,dir:String(code),ms,micro:true});animate(next,STEP_MS);due=Math.max(ms-STEP_MS/2,due)+STEP_MS;return true;
  },
  predict(dx,dy,ms){
   if(queue.length>=6||ms<due||!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return false;
   if(queue.some(i=>i.micro))return false;
   const p=end(),next={x:Math.round(p.x)+dx,y:Math.round(p.y)+dy};if(blocked(next.x,next.y))return false;
   queue.push({end:next,dir:dx===1?'E':dx===-1?'W':dy===1?'S':'N',ms});animate(next);due=ms+310;return true;
  },next(ms,flush,limit=Infinity){
   const micro=queue[0]?.micro;
   const firstBurst=micro&&ms-lastSent>1200;
   if(flight||!queue.length||ms<retryAt||(!flush&&queue.length<(micro?8:3)&&ms-queue[0].ms<(firstBurst?100:micro?400:650)))return null;
   const n=Math.min(micro?16:4,queue.length,limit);if(!n)return null;flight={n,end:queue[n-1].end};
   lastSent=ms;return {kind:micro?'steer_path':'walk_path',fromX:micro?base.x:Math.round(base.x),fromY:micro?base.y:Math.round(base.y),dirs:queue.slice(0,n).map(i=>i.dir).join('')};
  },ack(p){
   if(!flight||!same(flight.end,p)){clear(p);return false;}
   queue.splice(0,flight.n);flight=null;base=pos(p);return true;
  },cooldown(ms){flight=null;retryAt=ms+320;},clear};
}
