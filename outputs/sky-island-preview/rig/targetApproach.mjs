export function clearAttackLine(from,to,isBlocked){
 const length=Math.hypot(to.x-from.x,to.y-from.y),steps=Math.max(1,Math.ceil(length/.2));
 for(let i=1;i<=steps;i++){const t=i/steps;if(isBlocked(Math.round(from.x+(to.x-from.x)*t),Math.round(from.y+(to.y-from.y)*t)))return false;}
 return true;
}
export function canAttackTarget(hero,target,range,isBlocked){return !!target&&target.hp>0&&Math.hypot(hero.x-target.x,hero.y-target.y)<=range&&clearAttackLine(hero,target,isBlocked);}
export function attackPositions(target,range,isBlocked){
 const points=[],radius=Math.ceil(range),cx=Math.round(target.x),cy=Math.round(target.y);
 for(let dx=-radius;dx<=radius;dx++)for(let dy=-radius;dy<=radius;dy++){
  const p={x:cx+dx,y:cy+dy},d=Math.hypot(p.x-target.x,p.y-target.y);
  if(d<.85||d>range-.12||isBlocked(p.x,p.y)||!clearAttackLine(p,target,isBlocked))continue;points.push(p);
 }
 return points;
}
