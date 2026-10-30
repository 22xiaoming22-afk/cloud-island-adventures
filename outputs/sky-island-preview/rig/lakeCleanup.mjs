import {waterAt,terrain,costs} from '../world.mjs';
import {connectedHomes,homeGroup} from '../house-layout.mjs';
import {moveConstruction,removeConstruction} from '../construction.mjs';
import {captureBuildingSafety,buildingSafetyChange} from './buildingSafety.mjs';
import {buildingCapacityChange} from './buildingCapacity.mjs';

// A repair belongs only to the explicitly opened, persistent island slot.
export function lakeCleanupSlot(key,preview=false){return preview?null:/\.slot-(1|2|3|test)$/.exec(String(key))?.[1]||null;}
export function lakeSlotLabel(slot){return slot==='test'?'Parent Test':['1','2','3'].includes(slot)?`Slot ${slot}`:'Choose a save';}

// Match the shoreline clearance used by construction, not just tile centres.
export function touchesLake(key){const[x,y]=key.split(',').map(Number);return [-.5,0,.5].some(dx=>[-.5,0,.5].some(dy=>waterAt(x+dx,y+dy)));}
const removableLayers=t=>Object.keys(t).filter(id=>!(t.smallbridge&&(id==='smallbridge'||id==='floor')));
export function lakeBuildingTiles(s){return [...s.tiles].filter(([k,t])=>touchesLake(k)&&removableLayers(t).length);}
const order=['roof','window','wall','gate','tower','frost','lantern','garden','campfire',...Object.keys(costs).filter(id=>!['roof','window','wall','gate','tower','frost','lantern','garden','campfire','floor'].includes(id)),'floor'];

export function planLakeCleanup(s,d){
 if(d.phase!=='day')return {ok:false,message:'Clean the lake during the day.'};
 if(s.homestead?.location)return {ok:false,message:'Go outside before cleaning the lake.'};
 const wet=lakeBuildingTiles(s);if(!wet.length)return {ok:true,changed:false,message:'The lake is already clear.'};
 const wetKeys=new Set(wet.map(([k])=>k));
 for(const actor of [s.hero,s.fox]){const k=`${Math.round(actor.x)},${Math.round(actor.y)}`;if(wetKeys.has(k)&&!s.tiles.get(k)?.smallbridge)return {ok:false,message:'Walk onto dry grass with your friend first.'};}
 const draft=structuredClone(s),night=structuredClone(d),before=captureBuildingSafety(s),movedHomes=[];
 const homes=connectedHomes(s),known=new Set(homes.map(h=>h.id));
 // Saved rooms must be protected even if their old roof is incomplete.
 for(const id of Object.keys(s.homestead?.homes||{}))if(!known.has(id)&&s.tiles.has(id))homes.push({id,group:homeGroup(s,id)});
 const covered=new Set();
 for(const home of homes){
  if(home.group.some(k=>covered.has(k))||!home.group.some(k=>wetKeys.has(k)))continue;
  home.group.forEach(k=>covered.add(k));
  const[fromX,fromY]=home.id.split(',').map(Number);
  const source=new Set(home.group),occupied=new Set(),landCells=new Set(terrain.map(p=>`${p.x},${p.y}`));
  for(const actor of [draft.hero,draft.fox,...draft.objects.filter(o=>o.hp>0)])for(let x=Math.floor(actor.x-.8);x<=Math.ceil(actor.x+.8);x++)for(let y=Math.floor(actor.y-.8);y<=Math.ceil(actor.y+.8);y++)if(Math.hypot(actor.x-x,actor.y-y)<.8)occupied.add(`${x},${y}`);
  const candidates=terrain.slice().sort((a,b)=>(a.x-fromX)**2+(a.y-fromY)**2-((b.x-fromX)**2+(b.y-fromY)**2)||a.x-b.x||a.y-b.y);
  let moved=null;
  for(const p of candidates){
   const dx=p.x-fromX,dy=p.y-fromY;
   if(!home.group.every(k=>{const[x,y]=k.split(',').map(Number),next=`${x+dx},${y+dy}`;return landCells.has(next)&&!occupied.has(next)&&(!draft.tiles.has(next)||source.has(next))&&!touchesLake(next);}))continue;
   const copy=structuredClone(draft),defense=structuredClone(night),result=moveConstruction(copy,defense,home.id,`${p.x},${p.y}`,true);
   if(!result.ok||buildingCapacityChange(draft,copy)||buildingSafetyChange(captureBuildingSafety(draft),copy))continue;
   moved={state:copy,defense,to:`${p.x},${p.y}`};break;
  }
  if(!moved)return {ok:false,message:'No safe space for this home yet. Make room on dry grass first.'};
  Object.assign(draft,moved.state);Object.assign(night,moved.defense);movedHomes.push({from:home.id,to:moved.to,cells:home.group.length});
 }
 let removedTiles=0,removedPieces=0;
 for(const[k]of lakeBuildingTiles(draft)){
  const tile=draft.tiles.get(k),layers=new Set(removableLayers(tile));let removed=false;
  for(const layer of order){if(!layers.has(layer))continue;const result=removeConstruction(draft,night,k,layer);if(!result.ok)return {ok:false,message:result.message};removedPieces++;removed=true;}
  if(removed)removedTiles++;
 }
 const unsafe=buildingCapacityChange(s,draft)||buildingSafetyChange(before,draft);
 if(unsafe)return {ok:false,message:unsafe};
 if(lakeBuildingTiles(draft).length)return {ok:false,message:'Some lake pieces need a safe home move first.'};
 const refunded=Object.fromEntries(Object.keys(s.materials).map(k=>[k,draft.materials[k]-s.materials[k]]));
 return {ok:true,changed:true,state:draft,defense:night,removedTiles,removedPieces,movedHomes,refunded,message:`Lake clear! ${removedTiles} tiles cleaned. ${movedHomes.length} homes moved safely.`};
}
