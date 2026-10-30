import {collisionSnapshot,land,buildRestriction,landmarks} from '../world.mjs';
import {CAVES} from '../cave/caveContent.mjs';
import {SNOW_GATE} from '../cave/snowIsland.mjs';
import {ISLAND_TASKS} from '../cave/islandTaskContent.mjs';
import {connectedHomes,homeGroup} from '../house-layout.mjs';

const entrances=[...CAVES,SNOW_GATE,...ISLAND_TASKS.filter(t=>t.art)];
export const buildingTargets=[...entrances,...landmarks,...ISLAND_TASKS.flatMap(t=>[t,t.to,...(t.checkpoints||[])].filter(Boolean))];
const key=(x,y)=>`${x},${y}`;
// Match the outdoor isometric projection, including roof height and eaves.
export function roofObstruction(x,y,tile){
 if(!tile.roof&&!tile.tower&&!tile.frost)return null;
 return entrances.some(p=>{const dx=(x-p.x-y+p.y)*35,dy=(x-p.x+y-p.y)*18;return Math.abs(dx)<74&&dy>=-18&&dy<132;})?'Leave room to see this entrance.':null;
}
export function captureBuildingSafety(s){
 return {...s,hero:{...s.hero},fox:{...s.fox},tiles:new Map([...s.tiles].map(([k,t])=>[k,{...t}])),fortifications:{...s.fortifications,openGates:[...(s.fortifications?.openGates||[])]}};
}
function walkMap(s){
 // A closed door may be opened by the child. Test potential access without
 // mutating its current open state, and ignore moving enemies as obstructions.
 const draft={...s,objects:s.objects.filter(o=>o.type!=='slime'),fortifications:{...s.fortifications,openGates:[...s.tiles].filter(([,t])=>t.gate).map(([k])=>k)}};
 return collisionSnapshot(draft);
}
function flood(blocked,start){
 const found=new Set(),queue=[start];if(blocked(start.x,start.y))return found;
 found.add(key(start.x,start.y));for(let i=0;i<queue.length;i++){const p=queue[i];for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=p.x+dx,y=p.y+dy,k=key(x,y);if(!found.has(k)&&!blocked(x,y)){found.add(k);queue.push({x,y});}}}return found;
}
const approach=(p,seen,r=2)=>{for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++)if(Math.hypot(dx,dy)<=r&&seen.has(key(Math.round(p.x)+dx,Math.round(p.y)+dy)))return true;return false;};
export function buildingSafetyChange(before,after){
 for(const[k,t]of after.tiles){if(JSON.stringify(t)===JSON.stringify(before.tiles.get(k)))continue;const[x,y]=k.split(',').map(Number),reason=roofObstruction(x,y,t);if(reason&&!roofObstruction(x,y,before.tiles.get(k)||{}))return reason;}
 const a=walkMap(before),b=walkMap(after);
 for(const p of [before.hero,before.fox]){const x=Math.round(p.x),y=Math.round(p.y);if(!a(x,y)&&b(x,y))return 'Leave space for you and your friend.';}
 let anchor={x:7,y:9};if(a(anchor.x,anchor.y)){anchor=null;for(let r=1;r<=5&&!anchor;r++)for(let dx=-r;dx<=r&&!anchor;dx++)for(let dy=-r;dy<=r;dy++)if(land(7+dx,9+dy)&&!a(7+dx,9+dy)){anchor={x:7+dx,y:9+dy};break;}}
 if(!anchor)return 'Leave a path to your village.';
 if(b(anchor.x,anchor.y))return 'Leave a path to your village.';
 const was=flood(a,anchor),now=flood(b,anchor);
 for(const p of [before.hero,before.fox])if(approach(p,was,0)&&!approach(p,now,0))return 'Keep a way out for you and your friend.';
 for(const p of buildingTargets)if(approach(p,was)&&!approach(p,now))return 'Keep a path to your friends and places.';
 const oldHomes=new Map(connectedHomes(before).map(h=>[h.id,h]));
 for(const h of connectedHomes(after)){const old=oldHomes.get(h.id);if((!old||approach(old,was,1))&&!approach(h,now,1))return 'Leave a clear path to the front door.';}
 return null;
}
// Computed warnings only: old saves are never deleted or silently relocated.
export function legacyBuildingIssues(s){
 const issues=[],seen=new Set();for(const[k,t]of s.tiles){const[x,y]=k.split(',').map(Number),reason=buildRestriction(x,y,t.smallbridge?'smallbridge':'floor')||roofObstruction(x,y,t);if(!reason||seen.has(k))continue;const group=homeGroup(s,k);(group.length?group:[k]).forEach(v=>seen.add(v));issues.push({key:k,x,y,reason});}
 const blocked=walkMap(s);if(!blocked(7,9)){
  const reachable=flood(blocked,{x:7,y:9});for(const h of connectedHomes(s))if(!seen.has(h.id)&&!approach(h,reachable,1)){h.group.forEach(k=>seen.add(k));issues.push({key:h.id,x:h.x,y:h.y,reason:'This home needs a clear path to its door.'});}
  const natural=walkMap({...s,tiles:new Map()}),originally=flood(natural,{x:7,y:9});
  for(const p of buildingTargets)if(approach(p,originally)&&!approach(p,reachable)){
   const nearest=[...s.tiles].filter(([,t])=>t.floor&&(t.wall!==undefined||t.gate||t.tower||t.frost)).map(([k])=>{const[x,y]=k.split(',').map(Number);return {key:k,x,y,d:Math.hypot(p.x-x,p.y-y)};}).sort((a,b)=>a.d-b.d)[0];
   if(nearest&&!seen.has(nearest.key)){homeGroup(s,nearest.key).forEach(k=>seen.add(k));issues.push({...nearest,reason:'Keep a path to your friends and places.'});}
  }
 }
 return issues;
}
