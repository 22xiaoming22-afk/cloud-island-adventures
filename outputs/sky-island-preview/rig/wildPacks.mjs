// A few fixed wilderness companions, never a spawner or a village horde.
import {wildRestricted as nearHome} from './homeSafety.mjs';
import {destinations} from '../world.mjs';
import {CAVES} from '../cave/caveContent.mjs';
import {ISLAND_TASKS} from '../cave/islandTaskContent.mjs';
import {encounters} from './encounters.mjs';
import {updateHabitatResident} from './habitatIdentity.mjs';

export const wildPacks=[
 {id:'north-stone',anchor:'sparse-wild-0',kinds:['quartz-crab','rockback-lizard']},
 {id:'south-wood',anchor:'sparse-wild-4',kinds:['bramble-boar','bamboo-beetle']},
 {id:'far-reeds',anchor:'sparse-wild-9',kinds:['reed-toad','frosthorn-fawn']},
];

const quietSites=[...CAVES,...ISLAND_TASKS.flatMap(t=>[t,t.to,...(t.checkpoints||[])].filter(Boolean))];
const offsets=[[2,0],[-1,2],[-2,0],[1,-2],[0,2],[0,-2],[2,1],[-2,-1],[1,1],[-1,-1]];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

export function addWildPacks(s,isBlocked){
 const added=[];
 for(const [packIndex,pack] of wildPacks.entries()){
  const anchor=s.objects.find(o=>o.id===pack.anchor&&o.type==='slime'&&!o.raid&&o.home);
  if(!anchor)continue;
  const home={x:Math.round(anchor.home.x),y:Math.round(anchor.home.y)};
  for(const [memberIndex,kind] of pack.kinds.entries()){
   const id=`wild-pack-${pack.id}-${memberIndex}`;
   // Existing records own their HP, death, position and return-home point.
   // Reloading/migrating an island must never heal or revive them.
   const existing=s.objects.find(o=>o.id===id);
   if(existing){updateHabitatResident(existing,kind,encounters[kind]);continue;}
   let spot=null;
   for(const [dx,dy] of offsets){
    const p={x:home.x+dx,y:home.y+dy};
    if(isBlocked(p.x,p.y)||s.tiles.has(`${p.x},${p.y}`)||nearHome(s,p.x,p.y)||Math.hypot(p.x-7,p.y-9)<12||distance(p,s.hero)<8||Object.values(destinations).some(q=>distance(p,q)<4)||quietSites.some(q=>distance(p,q)<5))continue;
    // Leave every building and creature home room, including defeated
    // residents that may legitimately return later during active play.
    if([...s.tiles.keys()].some(k=>{const[x,y]=k.split(',').map(Number);return distance(p,{x,y})<3;}))continue;
    if(s.objects.some(o=>(o.hp>0&&distance(p,o)<1.5)||(o.type==='slime'&&o.home&&distance(p,o.home)<1.5)))continue;
    spot=p;break;
   }
   if(!spot)continue;
   const hp=encounters[kind].hp;
   const member={id,type:'slime',kind,...spot,home:{...spot},hp,maxHp:hp,phase:packIndex*2+memberIndex,facing:-1};
   s.objects.push(member);added.push(member);
  }
 }
 return added;
}
