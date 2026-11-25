// Tile topology is shared by the outdoor silhouette and indoor floor plan.
// Values 0/1 retain the original north/west wall meaning in old saves.
export const wallMask=value=>value===undefined?0:value===0?1:value===1?2:value+1;
export const wallValue=mask=>mask===1?0:mask===2?1:mask-1;
export const wallDirections=value=>[0,1,2,3].filter(d=>wallMask(value)&(1<<d));
export const rotateWall=value=>{const m=wallMask(value);return wallValue(((m<<1)&15)|(m>>3));};
export function floorGroup(s,id){
 const found=new Set(),queue=[id];
 for(let i=0;i<queue.length;i++){const k=queue[i];if(found.has(k)||!s.tiles.get(k)?.floor)continue;found.add(k);const[x,y]=k.split(',').map(Number);for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])queue.push(`${x+dx},${y+dy}`);}
 return [...found];
}
export function homeGroup(s,id){
 // Roofed homes stop at their roof edge; old partial-roof cottages retain
 // their original topology for compatibility with saved rooms.
 if(!s.tiles.get(id)?.roof)return floorGroup(s,id);
 const seen=new Set(),queue=[id];
 for(let i=0;i<queue.length;i++){const k=queue[i],t=s.tiles.get(k);if(seen.has(k)||!t?.floor||!t.roof)continue;seen.add(k);const[x,y]=k.split(',').map(Number);for(const[dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]])queue.push(`${x+dx},${y+dy}`);}
 return [...seen];
}
export function connectedHomes(s){
 const seen=new Set(),result=[];
 for(const[id,t]of s.tiles){if(!t.gate||seen.has(id))continue;const group=homeGroup(s,id);group.forEach(k=>seen.add(k));if(!group.some(k=>s.tiles.get(k).roof))continue;
  const doors=group.filter(k=>s.tiles.get(k).gate).sort(),saved=doors.find(k=>s.homestead?.homes?.[k]),door=saved||doors[0];
  result.push({id:door,x:Number(door.split(',')[0]),y:Number(door.split(',')[1]),group});
 }
 return result;
}
export function homeForDoor(s,key){
 if(!s.tiles.get(key)?.gate)return undefined;
 const homes=connectedHomes(s);
 return homes.find(home=>home.id===key)||homes.find(home=>home.group.includes(key));
}
export function layoutForHome(s,id){
 const group=homeGroup(s,id),points=group.map(k=>k.split(',').map(Number));
 if(!points.length)return null;
 const minX=Math.min(...points.map(p=>p[0])),minY=Math.min(...points.map(p=>p[1])),width=Math.max(...points.map(p=>p[0]))-minX+1,height=Math.max(...points.map(p=>p[1]))-minY+1;
 if(width>12||height>12||points.length<9)return null;
 const cells=points.map(([x,y])=>({x:x-minX,y:y-minY}));
 const [dx,dy]=id.split(',').map(Number),exit={x:dx-minX,y:dy-minY};
 // Wall panels sit on tile edges; indoor tiles remain walkable.
 const stairs=cells.slice().sort((a,b)=>(a.x+a.y)-(b.x+b.y)).find(p=>p.x!==exit.x||p.y!==exit.y)||exit;
 return {width,height,cells,exit,stairs,origin:{x:minX,y:minY}};
}
export function enclosedHome(s,group){const keys=new Set(group);return group.every(k=>{const[x,y]=k.split(',').map(Number),t=s.tiles.get(k),mask=wallMask(t.wall);return [[0,-1,0],[-1,0,1],[0,1,2],[1,0,3]].every(([dx,dy,d])=>keys.has(`${x+dx},${y+dy}`)||t.gate||!!(mask&(1<<d)));});}
const legacyRoom = {width:6,height:6,cells:Array.from({length:36},(_,i)=>({x:i%6,y:Math.floor(i/6)})),stairs:{x:0,y:0},exit:{x:2,y:5}};
const interiorCache = new WeakMap();
export function previousIndoorLayout(home) {
 const plan = home?.layout || legacyRoom;
 if (interiorCache.has(plan)) return interiorCache.get(plan);
 // Keep old coordinates valid. Extend the outer rows and columns of the
 // footprint, including in L-shaped rooms. The outdoor building stays the same.
 const extraX = Math.min(4,12-plan.width), extraY = Math.min(4,12-plan.height);
 const cells = [...plan.cells];
 for (const p of plan.cells) {
  const w = p.x===plan.width-1 ? extraX : 0, h = p.y===plan.height-1 ? extraY : 0;
  for(let y=0;y<=h;y++) for(let x=0;x<=w;x++) if(x||y) cells.push({x:p.x+x,y:p.y+y});
 }
 const exit = {...plan.exit};
 if(exit.x===plan.width-1) exit.x+=extraX;
 if(exit.y===plan.height-1) exit.y+=extraY;
 const room={...plan,width:plan.width+extraX,height:plan.height+extraY,cells,exit};
 interiorCache.set(plan,room);
 return room;
}
const familyCells = Array.from({length:24},(_,i)=>({x:i%6,y:Math.floor(i/6)}));
export function isFamilyRoom(home) {
 const p=home?.layout;
 return p?.width===4 && p.height===4 && Array.isArray(p.cells) && p.cells.length===16;
}
export function indoorLayout(home) {
 if(!isFamilyRoom(home))return previousIndoorLayout(home);
 return {width:6,height:4,cells:familyCells,stairs:{x:0,y:0},exit:{x:2,y:3}};
}
export function roofGroups(s){
 const seen=new Set(),groups=[];
 for(const[k,t]of s.tiles){if(!t.roof||seen.has(k))continue;const queue=[k],cells=[];for(let i=0;i<queue.length;i++){const id=queue[i];if(seen.has(id)||!s.tiles.get(id)?.roof)continue;seen.add(id);const[x,y]=id.split(',').map(Number);cells.push({x,y});for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])queue.push(`${x+dx},${y+dy}`);}
  const x0=Math.min(...cells.map(p=>p.x)),x1=Math.max(...cells.map(p=>p.x)),y0=Math.min(...cells.map(p=>p.y)),y1=Math.max(...cells.map(p=>p.y));
  if(cells.length===(x1-x0+1)*(y1-y0+1))groups.push({x:(x0+x1)/2,y:(y0+y1)/2,width:x1-x0+1,height:y1-y0+1,cells});
  else {const left=new Set(cells.map(p=>`${p.x},${p.y}`));while(left.size){const first=cells.filter(p=>left.has(`${p.x},${p.y}`)).sort((a,b)=>a.y-b.y||a.x-b.x)[0];let best={width:1,height:1};for(let width=1;left.has(`${first.x+width-1},${first.y}`);width++){let height=1;while(Array.from({length:width},(_,i)=>left.has(`${first.x+i},${first.y+height}`)).every(Boolean))height++;if(width*height>best.width*best.height)best={width,height};}const part=[];for(let x=0;x<best.width;x++)for(let y=0;y<best.height;y++){const p={x:first.x+x,y:first.y+y};left.delete(`${p.x},${p.y}`);part.push(p);}groups.push({x:first.x+(best.width-1)/2,y:first.y+(best.height-1)/2,...best,cells:part});}}
 }
 return groups;
}
