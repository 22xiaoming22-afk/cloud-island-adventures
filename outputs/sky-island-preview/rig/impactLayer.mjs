import {drawWeaponImpact,weaponCue} from './weaponEffects.mjs';
const HIT_TIME=.42, FADE_TIME=.75;
export function playCombatContact(sounds,enemy,weapon,{creature=true}={}){
 sounds.play(weaponCue(weapon,'hit'),{gain:.85});
 if(creature)sounds.play(`creature:${enemy.vaultType||enemy.kind||'default'}:${enemy.hp>0?'hurt':'death'}`,{gain:.65});
}
// Observe real damage only. Rendering never calls attacks, moves actors or grants rewards.
export function createImpactLayer(){
 let health=new Map(),effects=[],last=-1;
 const fades=new Map(),hits=new Map();
 function reset(){health.clear();effects=[];fades.clear();hits.clear();last=-1;}
 return{
  reset,
  observe(enemies,time,weapon,onHit){
   if(time<last)reset();last=time;
   const hp=new Map();
   for(const e of enemies){
    hp.set(e.id,e.hp);
    const before=health.get(e.id);
    if(e.hp>0)fades.delete(e.id);
    if(before>0&&e.hp<before){
     effects.push({x:e.x,y:e.y,at:time,weapon,damage:before-e.hp,defeated:e.hp<=0});
     hits.set(e.id,time+.16);
     if(e.hp<=0)fades.set(e.id,{actor:{...e,fade:0,moving:false,windup:0,warn:0,leap:0,intent:null},end:time+FADE_TIME});
     onHit?.(e,weapon);
    }
   }
   health=hp;
   for(const [id,f] of fades)if(f.end<=time)fades.delete(id);
   for(const [id,end] of hits)if(end<=time)hits.delete(id);
   effects=effects.filter(f=>time-f.at<HIT_TIME).slice(-20);
  },
  hurt:(id,time)=>Math.max(0,(hits.get(id)??0)-time),
  fading(time){return Array.from(fades.values()).filter(f=>f.end>time).map(f=>({...f.actor,deathAlpha:Math.min(1,(f.end-time)/FADE_TIME)}));},
  draw(c,project,z,time,visible=()=>true){for(const f of effects){
   const t=(time-f.at)/HIT_TIME;if(t<0||t>=1||!visible(f))continue;
   const p=project(f.x,f.y,36);
   drawWeaponImpact(c,p,z,f.weapon,.3*(1-t));
   c.save();c.globalAlpha=Math.min(1,2.5*(1-t));c.textAlign='center';c.font=`800 ${Math.max(16,19*z)}px Inter, sans-serif`;c.lineWidth=3;c.strokeStyle='#22232a';c.fillStyle=f.defeated?'#ffe29a':'#fff3d3';
   const y=p.y-(27+t*20)*z,text=f.defeated?'Defeated!':`−${f.damage}`;
   c.strokeText(text,p.x,y);c.fillText(text,p.x,y);c.restore();
  }},
  size:()=>effects.length,
 };
}
