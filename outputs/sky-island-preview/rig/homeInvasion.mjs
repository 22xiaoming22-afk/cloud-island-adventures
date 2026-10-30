import {structureMax} from './fortifications.mjs';
import {indoorLayout} from '../house-layout.mjs';
import {insideRoute} from '../homestead.mjs';

export function createHomeInvasion(){
 let active=null,doorTime=0,houseId=null;
 const clear=()=>{if(active)delete active.source.indoorRaid;active=null;doorTime=0;houseId=null;};
 return {
  clear,
  current:()=>active,
  step(s,d,dt){
   const l=s.homestead?.location;
   if(l?.kind!=='house'||d.phase!=='night'||s.creative){clear();return null;}
   if(d.paused)return null;
   dt=Math.min(.1,Math.max(0,dt));
   if(houseId!==l.id){clear();houseId=l.id;}
   if(active&&(!s.objects.includes(active.source)||active.source.hp<=0))active=null;
   const [x,y]=l.id.split(',').map(Number),open=s.fortifications?.openGates.includes(l.id),broken=(d.damage.get(l.id)||0)>=structureMax(s,l.id);
   if(!active){
    const enemy=s.objects.find(o=>o.raid&&o.hp>0&&Math.hypot(o.x-x,o.y-y)<1.8);
    if(!enemy){doorTime=0;return null;}
    if(!broken&&!open){doorTime+=dt;if(doorTime>=1.5){doorTime=0;d.damage.set(l.id,Math.min(structureMax(s,l.id),(d.damage.get(l.id)||0)+1));}return 'Something is at the door!';}
    const q=indoorLayout(s.homestead.homes[l.id]);enemy.indoorRaid=true;active={source:enemy,kind:enemy.kind,x:q.exit.x,y:q.exit.y,floor:0,warning:3,cooldown:0,walk:0};return 'Door breached! A creature is coming in. Go outside!';
   }
   active.cooldown=Math.max(0,active.cooldown-dt);
   if(active.warning>0){active.warning=Math.max(0,active.warning-dt);return `Move away! ${Math.ceil(active.warning)}…`;}
   if(l.floor!==active.floor)return 'A creature is downstairs. Go outside to help your village!';
   const distance=Math.hypot(active.x-l.x,active.y-l.y);
   if(distance>.85){const proxy={...s,homestead:{...s.homestead,location:{...l,x:Math.round(active.x),y:Math.round(active.y)}}},path=insideRoute(proxy,l.x,l.y),p=path[0];if(p){const dx=p.x-active.x,dy=p.y-active.y,length=Math.hypot(dx,dy),step=Math.min(length,dt*1.2);if(length){active.x+=dx/length*step;active.y+=dy/length*step;active.walk+=step*5;}}}
   else if(active.cooldown===0){active.cooldown=2;s.hp=Math.max(0,s.hp-1);return s.hp===0?'rescue':'Ouch! Go outside, or ask Cloud Fox for help!';}
   return 'A creature is inside! Keep moving or get out!';
  }
 };
}
