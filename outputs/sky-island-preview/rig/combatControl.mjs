// Transient controls only: never written to island saves.
export function attackMovement(remaining,hurt,family='sword'){
 if(hurt>1.6)return 0;
 if(remaining<=0)return 1;
 // Contact must not instantly accelerate a travelling strike from .35 to .85.
 // The same curve is used before/after damage, with a continuous heavy release.
 const planted=family==='heavy'?0:.35;
 const recovery=Math.max(0,Math.min(1,(.34-remaining)/.34));
 return planted+(1-planted)*recovery*recovery*(3-2*recovery);
}
// Cancel a not-yet-landed swing, not its already-earned hit or recovery cost.
export function interruptAttack(strike,cooldown){
 return !strike||strike.resolved?{cancel:false,cooldown}:{cancel:true,cooldown:Math.min(cooldown,.12)};
}
// Spend the whole movement budget across waypoints instead of losing one frame
// at every tile boundary. Collision remains checked before each segment.
export function advancePath(hero,path,distance,isBlocked){
 const from={x:hero.x,y:hero.y};let stopped=false;
 while(path.length&&distance>0){const p=path[0];if(isBlocked(p.x,p.y)){path.length=0;stopped=true;break;}
  const dx=p.x-hero.x,dy=p.y-hero.y,len=Math.hypot(dx,dy);
  if(len<.00001){path.shift();continue;}
  const step=Math.min(len,distance);hero.x+=dx/len*step;hero.y+=dy/len*step;distance-=step;if(step>=len)path.shift();
 }
 return {dx:hero.x-from.x,dy:hero.y-from.y,stopped};
}
export function createAttackBuffer(){
 let pending=null;
 return {
  clear(){pending=null;},
  request(kind,obj,cooldown,now){
   if(cooldown<=0||cooldown>.15)return false;
   pending={kind,obj,until:now+.18};return true;
  },
  take(cooldown,now,allowed=true){
   if(!allowed||pending&&now>pending.until){pending=null;return null;}
   if(!pending||cooldown>0)return null;
   const next=pending;pending=null;
   return next.obj&&next.obj.hp<=0?null:next;
  },
 };
}
