import {drawPlayerOverhead} from './playerOverhead.mjs';
import {ISLAND_HERO_BASE_SIZE} from './heroSize.mjs';
const recoils=new WeakMap();
export function startRecoil(actor,dx,dy,distance=.7){
 const length=Math.hypot(dx,dy)||1;
 recoils.set(actor,{dx:dx/length*distance,dy:dy/length*distance,time:0});
}
export function stepRecoil(actor,dt,isBlocked){
 const recoil=recoils.get(actor);if(!recoil)return;
 const before=recoil.time/.16;recoil.time=Math.min(.16,recoil.time+Math.max(0,dt));
 const after=recoil.time/.16,amount=(1-before)**3-(1-after)**3;
 const x=actor.x+recoil.dx*amount,y=actor.y+recoil.dy*amount;
 if(isBlocked(Math.round(x),Math.round(y))){recoils.delete(actor);return;}
 actor.x=x;actor.y=y;
 if(recoil.time>=.16)recoils.delete(actor);
}
export function drawHeroVitals(ctx,p,zoom,hp,creative,hurt,maxHp=5,heroName,viewport){
 // Body placement follows world zoom; labels stay 18 CSS-screen pixels.
 return drawPlayerOverhead(ctx,{x:p.x,y:p.y-(ISLAND_HERO_BASE_SIZE+7)*zoom-8},{name:heroName,hp,maxHp,creative,hurt:hurt>1.6,viewport});
}
