import {skyProfile} from './coastalWildlife.mjs';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function beginSkyAttack(o,hero){
 const p=skyProfile(o),move=p.skyMove==='sweep'?((o.skyTurn||0)%2?'pulse':'dash'):p.skyMove;
 o.skyTurn=(o.skyTurn||0)+1;
 o.windup=p.skyWindup;o.rest=p.skyRest;
 o.intent={move,x:hero.x,y:hero.y,duration:p.skyWindup,radius:p.skyRadius};
}
export function releaseSkyAttack(f,o,hero){
 const intent=o.intent;o.intent=null;if(!intent)return false;o.castSerial=(o.castSerial||0)+1;o.lastSkyMove=intent.move;
 if(intent.move==='bolt'){
  const dx=intent.x-o.x,dy=intent.y-o.y,len=Math.hypot(dx,dy)||1;
  f.shots??=[];
  if(f.shots.length<12)f.shots.push({x:o.x,y:o.y,dx:dx/len,dy:dy/len,life:1.8,color:skyProfile(o).color,owner:o.id});
  return false;
 }
 if(intent.move==='dash'){o.skyDash={x:intent.x,y:intent.y,life:.65,hit:false};return false;}
 o.skyPulse=.36;
 if(distance(o,hero)<intent.radius&&!f.invulnerable){f.invulnerable=1.5;return true;}
 return false;
}
export function stepSkyDash(f,o,hero,dt,valid){
 const dash=o.skyDash;if(!dash)return false;
 const dx=dash.x-o.x,dy=dash.y-o.y,len=Math.hypot(dx,dy),n=Math.min(len,dt*6.4);
 const next={x:o.x+(len?dx/len*n:0),y:o.y+(len?dy/len*n:0)};
 if(valid(next)){o.x=next.x;o.y=next.y;}
 else dash.life=0;
 o.moving=n>.001;o.walk=(o.walk||0)+n*8;
 let hit=false;
 if(!dash.hit&&distance(o,hero)<.85&&!f.invulnerable){dash.hit=true;f.invulnerable=1.5;hit=true;}
 dash.life-=dt;if(dash.life<=0||len<.12)o.skyDash=null;
 return hit;
}
export function stepSkyShots(f,hero,dt,active){
 if(!active){f.shots=[];return false;}
 let hit=false;const alive=new Set(f.foes.filter(o=>o.hp>0).map(o=>o.id));
 for(const shot of f.shots||[]){
  shot.life-=dt;if(!alive.has(shot.owner)){shot.life=0;continue;}
  shot.x+=shot.dx*dt*4;shot.y+=shot.dy*dt*4;
  if(distance(shot,hero)<.65){shot.life=0;if(!f.invulnerable){hit=true;f.invulnerable=1.5;}}
 }
 f.shots=(f.shots||[]).filter(shot=>shot.life>0);return hit;
}
export function clearSkyAttack(o){o.windup=0;o.intent=null;o.skyDash=null;o.skyPulse=0;}
