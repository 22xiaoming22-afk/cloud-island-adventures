import {wallDirections} from '../house-layout.mjs';

// Gameplay limits, not a promise of a particular frame rate on every device.
// Roofless paths do not join house plots. Even an unfinished roof reserves a plot.
export const BUILDING_LIMITS=Object.freeze({homes:8,roofCells:36,roofSide:6,floors:3,ground:600,walls:400,towers:16,lights:32,decor:96,pieces:1600});
const decorations=['stonepath','smallbridge','pavilion','spirithut','flowerbed','fruittree','garden','campfire'];
const neighbors=[[1,0],[-1,0],[0,1],[0,-1]];
export function buildingCapacity(s){
 const roofs=new Set(),plots=[],usage={homes:0,ground:0,walls:0,towers:0,lights:0,decor:0,pieces:0};
 for(const[k,t]of s.tiles){
  if(t.roof)roofs.add(k);
  usage.ground+=t.floor?1:0;usage.walls+=wallDirections(t.wall).length;
  usage.towers+=(t.tower?1:0)+(t.frost?1:0);usage.lights+=t.lantern?1:0;
  usage.decor+=decorations.filter(id=>t[id]).length;
  usage.pieces+=Object.entries(t).filter(([id,v])=>id!=='wall'&&v!==undefined&&v!==false).length+wallDirections(t.wall).length;
 }
 while(roofs.size){
  const first=roofs.values().next().value,queue=[first],cells=[];roofs.delete(first);
  for(let i=0;i<queue.length;i++){const k=queue[i],[x,y]=k.split(',').map(Number);cells.push({key:k,x,y});for(const[dx,dy]of neighbors){const n=`${x+dx},${y+dy}`;if(roofs.delete(n))queue.push(n);}}
  const x=Math.min(...cells.map(p=>p.x)),y=Math.min(...cells.map(p=>p.y));
  const width=Math.max(...cells.map(p=>p.x))-x+1,height=Math.max(...cells.map(p=>p.y))-y+1;
  const shape=cells.map(p=>`${p.x-x},${p.y-y}`).sort().join(';');
  plots.push({cells:cells.map(p=>p.key),width,height,shape});
 }
 usage.homes=plots.length;return {...usage,plots};
}
const oversized=p=>p.cells.length>BUILDING_LIMITS.roofCells||p.width>BUILDING_LIMITS.roofSide||p.height>BUILDING_LIMITS.roofSide;
const messages={homes:'Your village has 8 homes. Move a home, or remove a roof to make room.',ground:'Lots of paths! Move or remove some floor tiles first.',walls:'Lots of walls! Move or remove some walls first.',towers:'Your village has enough towers. Move one, or remove one first.',lights:'Your village has enough lamps. Move one, or remove one first.',decor:'Lots of decorations! Move or remove some first.',pieces:'Your village is full. Move or remove some pieces first.'};
export function buildingCapacityChange(before,after){
 // Removing a piece is always permitted by capacity, even if it splits a roof.
 // Accessibility and saved-room protection are still checked separately.
 const onlyRemoval=[...after.tiles].every(([k,t])=>{const old=before.tiles.get(k);return old&&Object.entries(t).every(([id,v])=>id==='wall'?(wallDirections(v).every(d=>wallDirections(old.wall).includes(d))):old[id]===v);});
 if(onlyRemoval)return null;
 const a=buildingCapacity(before),b=buildingCapacity(after);
 for(const id of ['homes','ground','walls','towers','lights','decor','pieces'])if(b[id]>Math.max(BUILDING_LIMITS[id],a[id]))return messages[id];
 const oldLarge=a.plots.filter(oversized);
 for(const p of b.plots.filter(oversized)){
  // Grandfather old large roofs; translating the same roof is a free move.
  // A smaller remaining part may also be repaired, but never enlarged.
  const match=oldLarge.findIndex(old=>old.shape===p.shape||(p.cells.length<=old.cells.length&&p.width<=old.width&&p.height<=old.height&&p.cells.every(k=>old.cells.includes(k))));
  if(match<0)return 'Keep each roof within 6 by 6 tiles. Leave a gap between homes.';
  oldLarge.splice(match,1);
 }
 return null;
}
