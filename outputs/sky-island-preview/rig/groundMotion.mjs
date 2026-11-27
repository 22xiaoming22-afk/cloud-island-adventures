import {transition} from './browserQuestTransition.mjs';
// Smooth the display between confirmed poses without inventing attacks, hits or paths.
export function actorFrames({pace,walkScale=4}={}){
 let previous=new Map(),at=null,duration=0;
 const mix=(a,b,t)=>a+(b-a)*t;
 function pose(actor,now){
  const from=previous.get(actor.id);
  if(!from||from.to!==actor||!duration)return actor;
  if(pace){
   // The size of the last network interval isn't a movement speed. A quick
   // attack receipt after a slow heartbeat must not fast-forward the camera.
   const v=from.view,dx=actor.x-v.x,dy=actor.y-v.y,d=Math.hypot(dx,dy);
   const elapsed=Math.min(50,Math.max(0,now-from.sample));from.sample=Math.max(now,from.sample);
   const step=Math.min(d,elapsed*.001*pace(actor));
   if(step>0){v.x+=dx/d*step;v.y+=dy/d*step;v.walk+=step*walkScale;}
   if(elapsed>0)v.moving=step>.00001;
   return v;
  }
  const t=transition(now,at,duration,0,1);
  const v=from.view;v.x=mix(from.x,actor.x,t);v.y=mix(from.y,actor.y,t);
  // Drive feet with displayed travel, including the final step into an idle pose.
  v.walk=from.walk+t*from.travel*walkScale;v.moving=t<1&&from.travel>.005;return v;
 }
 function accept(actors,now){
  const next=new Map();
  for(const actor of actors){const last=previous.get(actor.id)?.to;const p=last&&pose(last,now);
   const origin=pace?last:p,continuous=p&&p.hp>0&&actor.hp>0&&Math.hypot(actor.x-origin.x,actor.y-origin.y)<3;
   const x=continuous?p.x:actor.x,y=continuous?p.y:actor.y,walk=(continuous?p.walk:actor.walk)||0;
   next.set(actor.id,{to:actor,x,y,walk,travel:continuous?Math.hypot(actor.x-x,actor.y-y):0,sample:now,view:{...actor,x,y,walk}});
  }
  // Match a delayed snapshot cadence without extrapolating past a wall, hit or death.
  // A slow reply must not leave an artificial 1.25s animation ceiling. Retain
  // most of the previous cadence after clustered receipts, instead of racing
  // to the next endpoint in 50ms then waiting for the next network packet.
  duration=at===null?0:Math.min(5000,Math.max(50,now-at,duration*.85));at=now;previous=next;
 }
 return {accept,pose,reset(){previous.clear();at=null;duration=0;}};
}
// Bounded visual prediction. The command journal, rewards and authoritative
// position are separate. Unacknowledged tiles are never a source of rewards.
import {heading,steerPoint,STEP_MS,TILE_STEP_MS,MAX_STEER_BATCH,MAX_STEER_PENDING} from './steering.mjs';
export function createGroundMotion({start,blocked,animate}){
 let base={x:start.x,y:start.y},queue=[],due=0,retryAt=0,flight=null,lastSent=-Infinity;
 const end=()=>queue.at(-1)?.end||base;
 const pos=p=>({x:p.x,y:p.y});
 const same=(a,b)=>a.x===b.x&&a.y===b.y;
 function clear(p){queue=[];base=pos(p);flight=null;retryAt=0;}
 return {end,base:()=>base,pending:()=>queue.length,mark:()=>queue.at(-1),through:mark=>queue.indexOf(mark)+1,microPending:()=>!!queue[0]?.micro,tilesPending:()=>queue.length&&!queue[0].micro,active:()=>!!flight,
  steer(x,y,ms){
   // A confirmed reply for the last tap-to-approach tile can arrive much later
   // than its animation ends. Keep steering from that tile; never reorder it.
   if(!x&&!y||queue.length>=MAX_STEER_PENDING||ms<due)return false;
   const code=heading(x,y),next=steerPoint(end(),code,blocked);if(!next)return false;
   queue.push({end:next,dir:String(code),ms,micro:true});animate(next,STEP_MS);due=Math.max(ms-STEP_MS/2,due)+STEP_MS;return true;
  },
  predict(dx,dy,ms){
   if(queue.length>=6||ms<due||!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return false;
   if(queue.some(i=>i.micro))return false;
   const p=end(),next={x:Math.round(p.x)+dx,y:Math.round(p.y)+dy};if(blocked(next.x,next.y))return false;
   queue.push({end:next,dir:dx===1?'E':dx===-1?'W':dy===1?'S':'N',ms});animate(next,TILE_STEP_MS);due=ms+TILE_STEP_MS;return true;
  },next(ms,flush,limit=Infinity){
   const micro=queue[0]?.micro;
   const firstBurst=micro&&ms-lastSent>1200;
   if(flight||!queue.length||ms<retryAt||(!flush&&queue.length<(micro?8:3)&&ms-queue[0].ms<(firstBurst?100:micro?400:650)))return null;
   const split=queue.findIndex(i=>!!i.micro!==!!micro);
   const n=Math.min(micro?MAX_STEER_BATCH:4,split<0?queue.length:split,limit);if(!n)return null;flight={n,end:queue[n-1].end};
   lastSent=ms;return {kind:micro?'steer_path':'walk_path',fromX:micro?base.x:Math.round(base.x),fromY:micro?base.y:Math.round(base.y),dirs:queue.slice(0,n).map(i=>i.dir).join('')};
  },ack(p){
   if(!flight||!same(flight.end,p)){clear(p);return false;}
   queue.splice(0,flight.n);flight=null;base=pos(p);return true;
  },cooldown(ms){flight=null;retryAt=ms+320;},clear};
}
