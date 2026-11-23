export type CombatFacing='front'|'back'|'left'|'right';
type Point={x:number;y:number};
const directions:Record<CombatFacing,Point>={front:{x:1,y:1},back:{x:-1,y:-1},left:{x:-1,y:1},right:{x:1,y:-1}};
// Aim belongs to one strike, not to the character's independent walking route.
export function attackAim(from:Point,target:Point|null|undefined,previous:CombatFacing='front',previousFace=1){
 const fallback=directions[previous]||directions.front;
 let dx=target?target.x-from.x:fallback.x,dy=target?target.y-from.y:fallback.y;
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx,dy)<.00001){dx=fallback.x;dy=fallback.y;}
 const length=Math.hypot(dx,dy);dx/=length;dy/=length;
 const sx=(dx-dy)*35,sy=(dx+dy)*18;
 const facing:CombatFacing=Math.abs(sy)>Math.abs(sx)*.75?(sy>0?'front':'back'):(sx>0?'right':'left');
 return {dx,dy,facing,face:Math.abs(sx)<.00001?(previousFace<0?-1:1):sx>0?1:-1,screenAngle:Math.atan2(sy,sx)};
}
// The contact point may move, but a registered sword swing must not change
// the painted direction/hand halfway through. Projectile vectors still track.
export function updateStrikeAim(from:Point,target:Point,initial:ReturnType<typeof attackAim>,weapon?:string){
 const next=attackAim(from,target,initial.facing,initial.face);
 return weapon==='practice'||weapon==='wooden-spirit-sword'||weapon==='bamboo-sheath-sword'||weapon==='mist-flower-sword'||weapon==='sky-seal-sword'
  ?{...next,facing:initial.facing,face:initial.face,screenAngle:initial.screenAngle}:next;
}
export function chooseAttackTarget<T extends Point&{hp:number}>(from:Point,selected:T|null|undefined,candidates:T[],range:number){
 const distance=(p:Point)=>Math.hypot(p.x-from.x,p.y-from.y),valid=(p:T|null|undefined):p is T=>!!p&&p.hp>0&&distance(p)<=range;
 if(valid(selected))return selected;
 let nearest:T|null=null,best=range;
 for(const candidate of candidates){if(!valid(candidate))continue;const d=distance(candidate);if(nearest===null||d<best){nearest=candidate;best=d;}}
 return nearest;
}
