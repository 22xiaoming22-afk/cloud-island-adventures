import {drawWeaponImpact} from './weaponEffects.mjs';
// Observe real damage only. Rendering never calls attacks, moves actors or grants rewards.
export function createImpactLayer(){
 let health=new Map(),effects=[],last=-1;
 return{
  observe(enemies,time,weapon){
   if(time<last){health=new Map();effects=[];}last=time;
   const aliveIds=new Set();for(const e of enemies){aliveIds.add(e.id);const before=health.get(e.id);if(before!==undefined&&e.hp<before)effects.push({x:e.x,y:e.y,at:time,weapon});health.set(e.id,e.hp);}
   for(const id of health.keys())if(!aliveIds.has(id))health.delete(id);
   effects=effects.filter(f=>time>=f.at&&time-f.at<.3).slice(-20);
  },
  draw(c,project,z,time,visible=()=>true){for(const f of effects)if(visible(f))drawWeaponImpact(c,project(f.x,f.y,36),z,f.weapon,.3-(time-f.at));},
  size:()=>effects.length,
 };
}
