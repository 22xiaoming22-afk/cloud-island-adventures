// Sparse fixed habitats, not a continuous spawner. Stable IDs preserve kills.
import {encounters} from './encounters.mjs';
import {updateHabitatResident} from './habitatIdentity.mjs';
export const wildHabitats=[[39,13,'quartz-crab'],[58,27,'rockback-lizard'],[38,35,'bamboo-beetle'],[22,43,'bramble-boar'],[37,52,'lantern-moth'],[65,28,'rockback-lizard'],[88,32,'quartz-crab'],[77,51,'thunder-hawk'],[47,65,'reed-toad'],[65,76,'scarlet-dragonfly'],[18,32,'reed-toad'],[34,10,'bamboo-beetle'],[56,48,'bramble-boar'],[83,43,'rockback-lizard'],[38,73,'scarlet-dragonfly'],[72,67,'frosthorn-fawn']];
export function addWildPopulation(s,isBlocked,destinations){
 const buildings=[...s.tiles.keys()].map(k=>k.split(',').map(Number));
 wildHabitats.forEach(([hx,hy,kind],i)=>{
  const id=`sparse-wild-${i}`,def=encounters[kind],existing=s.objects.find(o=>o.id===id);
  // Upgrade only our old habitat residents; never revive a defeated creature.
  if(existing){updateHabitatResident(existing,kind,def);return;}
  let spot=null;for(let r=0;r<=(i>=10?12:3)&&!spot;r++)for(let dx=-r;dx<=r&&!spot;dx++)for(let dy=-r;dy<=r;dy++){
   const x=hx+dx,y=hy+dy;if(Math.max(Math.abs(dx),Math.abs(dy))!==r||isBlocked(x,y)||Math.hypot(x-7,y-9)<12||Math.hypot(x-s.hero.x,y-s.hero.y)<8||x%6===0||y%6===0||Object.values(destinations).some(p=>Math.hypot(x-p.x,y-p.y)<4)||buildings.some(([bx,by])=>Math.hypot(x-bx,y-by)<5)||s.objects.some(o=>o.type==='slime'&&(Math.hypot(x-o.x,y-o.y)<8||Math.hypot(x-o.home.x,y-o.home.y)<8)))continue;
   spot={x,y};break;
  }
  if(spot)s.objects.push({id,type:'slime',kind,...spot,home:{...spot},hp:def.hp,maxHp:def.hp,phase:i,facing:-1});
 });
}
