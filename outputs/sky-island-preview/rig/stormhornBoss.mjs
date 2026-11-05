import {nearHome} from './homeSafety.mjs';
import {enemyPreparation} from '../cave/combatRecovery.mjs';

// An original island guardian. Its fight never touches speaking or save rewards.
export const STORMHORN_BOSS={
 name:'Storm Bull',tier:'Boss',hp:34,size:285,labelHeight:225,bossHUD:true,speed:.95,move:'stormhorn',range:5,windup:1.6,rest:2.8,color:'#b9ebed',
 home:[66,22],reward:{wood:20,stone:20,crystal:15},clue:'Watch the glow. Dodge, then strike!',
};
const KIND='stormhorn-guardian',LEASH=9,CHARGE_RANGE=5.5,CHARGE_SPEED=5;
const point=o=>({x:o.x,y:o.y});
const finitePoint=o=>Number.isFinite(o?.x)&&Number.isFinite(o?.y);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const scale=(n,fallback=1)=>Number.isFinite(n)&&n>0?Math.max(.6,Math.min(2,n)):fallback;

export function resetStormhorn(o){
 if(!o)return;
 o.windup=0;o.intent=null;o.dash=null;o.leap=0;o.moving=false;
}
function clearShots(shots,o){
 for(let i=shots.length-1;i>=0;i--)if(shots[i].sourceKind===KIND&&(!shots[i].ownerId||shots[i].ownerId===o.id))shots.splice(i,1);
}
function allowed(s,o,x,y,isBlocked,returning=false){
 return Number.isFinite(x)&&Number.isFinite(y)&&distance({x,y},o.home)<=(returning?Math.max(LEASH,distance(o,o.home)):LEASH)&&
  !isBlocked(Math.round(x),Math.round(y))&&!nearHome(s,x,y);
}
function face(o,target){
 const screenDirection=(target.x-o.x)-(target.y-o.y);
 if(Math.abs(screenDirection)>.01)o.facing=screenDirection>0?1:-1;
}
// Substeps keep even a capped slow frame from tunnelling through a narrow wall.
function move(s,o,target,amount,isBlocked,returning=false){
 const len=distance(o,target);if(len<.01||amount<=0)return false;
 const count=Math.max(1,Math.ceil(Math.min(len,amount)/.2)),stride=Math.min(len,amount)/count;
 let moved=false;
 for(let i=0;i<count;i++){
  const dx=target.x-o.x,dy=target.y-o.y,left=Math.hypot(dx,dy);if(left<.01)break;
  const n=Math.min(left,stride),x=o.x+dx/left*n,y=o.y+dy/left*n;
  if(!allowed(s,o,x,y,isBlocked,returning))break;
  o.x=x;o.y=y;moved=true;
 }
 if(moved){face(o,target);o.moving=true;}return moved;
}
function returnHome(s,o,dt,isBlocked){
 if(move(s,o,o.home,dt*1.4,isBlocked,true))return;
 // A shallow corner can be rounded without teleporting or walking through it.
 const choices=[{x:o.home.x,y:o.y},{x:o.x,y:o.home.y}].sort((a,b)=>distance(o,b)-distance(o,a));
 for(const target of choices)if(move(s,o,target,dt*1.4,isBlocked,true))break;
}
function chargeTarget(s,o,hero,isBlocked){
 const origin=point(o),dx=hero.x-o.x,dy=hero.y-o.y,len=Math.hypot(dx,dy)||1,total=Math.min(CHARGE_RANGE,len);
 let target=origin;
 for(let n=.2;n<total+.2;n+=.2){
  const step=Math.min(total,n),x=origin.x+dx/len*step,y=origin.y+dy/len*step;
  if(!allowed(s,o,x,y,isBlocked))break;target={x,y};
 }
 return target;
}
function fanTargets(o,hero){
 const angle=Math.atan2(hero.y-o.y,hero.x-o.x),range=Math.max(3,Math.min(6,distance(o,hero)));
 return [-.28,0,.28].map(offset=>({x:o.x+Math.cos(angle+offset)*range,y:o.y+Math.sin(angle+offset)*range}));
}
function segmentDistance(p,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,square=dx*dx+dy*dy;
 const t=square?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/square)):0;
 return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t);
}
export function bossMoveHint(intent){
 return intent?.move==='boss-stomp'?'Leave the glowing circle!':intent?.move==='boss-charge'?'Step off the glowing path!':intent?.move==='boss-thunder'?'Dodge the three storm sparks!':STORMHORN_BOSS.clue;
}

// Rest and hit-flash timers belong to creature-life. This helper owns only its
// warnings and charge; the caller advances travelling bolts and applies hits.
export function stepStormhorn(s,o,dt,isBlocked,events,shots,difficulty={}){
 if(!Number.isFinite(dt)||dt<=0||!o)return;
 dt=Math.min(dt,.1);o.moving=false;
 if(!finitePoint(o)||!finitePoint(o.home)||!finitePoint(s?.hero)||!Number.isFinite(o.hp)||o.hp<=0){resetStormhorn(o);clearShots(shots,o);return;}
 const homeDistance=distance(s.hero,o.home),bossDistance=distance(o,o.home);
 if(homeDistance>LEASH||bossDistance>LEASH){
  resetStormhorn(o);clearShots(shots,o);returnHome(s,o,dt,isBlocked);return;
 }
 if(o.spiritStun>0){resetStormhorn(o);clearShots(shots,o);return;}
 if(o.dash){
  const dash=o.dash,before=point(o),slow=o.slow>0?.65:1;
  const moved=move(s,o,dash,dt*CHARGE_SPEED*slow,isBlocked);
  if(!dash.hit&&segmentDistance(s.hero,before,o)<.85){events.push({kind:KIND,text:bossMoveHint({move:'boss-charge'})});dash.hit=true;}
  dash.life=Math.max(0,(Number.isFinite(dash.life)?dash.life:1.1)-dt);
  if(!moved||dash.life<=0||distance(o,dash)<.15)o.dash=null;
  return;
 }
 if(o.windup>0){
  o.windup=Math.max(0,o.windup-dt);if(o.windup>0)return;
  const intent=o.intent;o.intent=null;if(!intent)return;
  o.castSerial=(o.castSerial||0)+1;o.leap=.45;
  const phase2=o.hp<=((Number.isFinite(o.maxHp)&&o.maxHp>0?o.maxHp:STORMHORN_BOSS.hp)/2);
  o.rest=(phase2?2.2:STORMHORN_BOSS.rest)*scale(difficulty.rest);
  if(intent.move==='boss-stomp'){
   if(finitePoint(intent)&&distance(s.hero,intent)<=intent.radius)events.push({kind:KIND,text:bossMoveHint(intent)});
  }else if(intent.move==='boss-charge'){
   if(finitePoint(intent))o.dash={move:intent.move,x:intent.x,y:intent.y,life:1.1,hit:false,radius:.85};
  }else if(intent.move==='boss-thunder'){
   const origin=finitePoint(intent.origin)?intent.origin:point(o);
   for(const target of intent.targets||[]){
    if(!finitePoint(target))continue;const dx=target.x-origin.x,dy=target.y-origin.y,len=Math.hypot(dx,dy)||1;
    shots.push({x:origin.x,y:origin.y,dx:dx/len,dy:dy/len,life:2.4,color:STORMHORN_BOSS.color,kind:KIND,sourceKind:KIND,ownerId:o.id});
   }
  }
  return;
 }
 if(o.rest>0)return;
 const turn=Number.isFinite(o.turn)?Math.abs(Math.trunc(o.turn))%3:0,moveKind=['boss-stomp','boss-charge','boss-thunder'][turn];
 const range=moveKind==='boss-stomp'?2.8:STORMHORN_BOSS.range;
 if(distance(o,s.hero)>range){move(s,o,s.hero,dt*STORMHORN_BOSS.speed*(o.slow>0?.65:1),isBlocked);return;}
 const phase2=o.hp<=((Number.isFinite(o.maxHp)&&o.maxHp>0?o.maxHp:STORMHORN_BOSS.hp)/2);
 const duration=enemyPreparation((phase2?1.3:STORMHORN_BOSS.windup)*scale(difficulty.windup),.8,1.1);
 const origin=point(o),target=moveKind==='boss-charge'?chargeTarget(s,o,s.hero,isBlocked):point(s.hero);
 o.turn=(turn+1)%3;o.windup=duration;face(o,s.hero);
 o.intent=moveKind==='boss-stomp'?{move:moveKind,...origin,origin,radius:3,duration,phase2}:
  moveKind==='boss-charge'?{move:moveKind,...target,origin,from:origin,radius:.85,duration,phase2}:
  {move:moveKind,...target,origin,targets:fanTargets(o,s.hero),radius:.65,duration,phase2};
}
