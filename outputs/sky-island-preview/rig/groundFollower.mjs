import {blocked,collisionSnapshot,routeToAny} from '../world.mjs';

// Transient navigation only: no pet ownership, home, equipment or save changes.
export function createGroundFollower(){
 let owner=null,path=[],goal='',retry=0;
 return function step(state,dt,resting=false){
  if(owner!==state){owner=state;path=[];goal='';retry=0;}
  if(resting||!(dt>0))return;
  const pet=state.fox,hero=state.hero,distanceBefore=Math.hypot(hero.x-pet.x,hero.y-pet.y);
  if(distanceBefore<=1.45&&!blocked(state,Math.round(pet.x),Math.round(pet.y))){path=[];return;}
  const isBlocked=collisionSnapshot(state);
  const blockedAt=(x,y)=>isBlocked(Math.round(x),Math.round(y));
  const clear=(a,b)=>{const count=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.08));for(let i=0;i<=count;i++)if(blockedAt(a.x+(b.x-a.x)*i/count,a.y+(b.y-a.y)*i/count))return false;return true;};
  if(blockedAt(pet.x,pet.y)){
   // Old saves can leave a follower in a wall or lake. Move only that actor
   // to the nearest safe cell; never remove it or alter its held records.
   let safe=null,best=Infinity;
   for(let r=1;r<=5&&!safe;r++)for(let x=Math.round(pet.x)-r;x<=Math.round(pet.x)+r;x++)for(let y=Math.round(pet.y)-r;y<=Math.round(pet.y)+r;y++)if(!isBlocked(x,y)){const d=Math.hypot(x-pet.x,y-pet.y);if(d<best){best=d;safe={x,y};}}
   if(!safe)return;Object.assign(pet,safe);path=[];goal='';
  }
  const distance=Math.hypot(hero.x-pet.x,hero.y-pet.y);
  if(distance<=1.45){path=[];return;}
  let budget=Math.min(.1,dt)*3.2;
  if(!path.length&&clear(pet,hero)){
   path=[];const amount=Math.min(distance-1.45,budget);pet.x+=(hero.x-pet.x)/distance*amount;pet.y+=(hero.y-pet.y)/distance*amount;return;
  }
  retry-=dt;const nextGoal=`${Math.round(hero.x)},${Math.round(hero.y)}`;
  if(!path.length||retry<=0&&goal!==nextGoal){
   const center={x:Math.round(pet.x),y:Math.round(pet.y)};
   const result=routeToAny(state,center,[{x:Math.round(hero.x),y:Math.round(hero.y)}],isBlocked);
   path=result.found?[center,...result.path]:[];goal=nextGoal;retry=.3;
  }
  while(path.length&&budget>0){
   const next=path[0];if(!clear(pet,next)){path=[];goal='';break;}
   const d=Math.hypot(next.x-pet.x,next.y-pet.y);if(d<.001){path.shift();continue;}
   const amount=Math.min(d,budget);pet.x+=(next.x-pet.x)/d*amount;pet.y+=(next.y-pet.y)/d*amount;budget-=amount;if(amount===d)path.shift();
  }
 };
}
