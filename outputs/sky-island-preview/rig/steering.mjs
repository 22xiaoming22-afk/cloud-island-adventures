// Integer subtiles keep client and server endpoints identical across browsers.
export const HERO_PACE=1.3;
export const STEP_MS=50;
export const TILE_STEP_MS=Math.ceil(300/HERO_PACE);
// A request is still clock/collision checked on the server. Permit a delayed
// batch to drain faster than new 50ms inputs arrive; never predict indefinitely.
export const MAX_STEER_BATCH=128;
export const MAX_STEER_PENDING=160;
const dirs=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];
export function heading(x,y){return dirs.findIndex(d=>d[0]===x&&d[1]===y);}
const cardinalStep=Math.round(160*HERO_PACE);
const diagonalStep=Math.round(113*HERO_PACE);
export const ISLAND_WALK_SPEED=cardinalStep/1024*1000/STEP_MS;
export function gridAxes(sx,sy){return {x:Math.sign(sy+sx)||0,y:Math.sign(sy-sx)||0};}

// Snow advances on the simulation clock. Outdoor input arrives in 50 ms steps.
// Both use the same eight strides and check the same crossed tile edges.
export function islandStride(p,code,blocked,ticks=1){
 const d=dirs[code];if(!d)return null;
 const stride=(d[0]&&d[1]?diagonalStep:cardinalStep)*ticks/1024;
 const x=p.x+d[0]*stride,y=p.y+d[1]*stride;
 const a=Math.round(p.x),b=Math.round(p.y),c=Math.round(x),e=Math.round(y);
 if(blocked(c,e)||(a!==c&&b!==e&&(blocked(a,e)||blocked(c,b))))return null;
 return {x,y};
}
export function steerPoint(p,code,blocked){
 return islandStride({x:Math.round(p.x*1024)/1024,y:Math.round(p.y*1024)/1024},code,blocked);
}
const map={w:'up',arrowup:'up',s:'down',arrowdown:'down',a:'left',arrowleft:'left',d:'right',arrowright:'right'};
export function heldDirections(){
 const held=new Set();return {has:k=>Object.hasOwn(map,k),down:k=>held.add(k),up:k=>held.delete(k),clear:()=>held.clear(),
  read(){const set=new Set([...held].map(k=>map[k]));const x=Number(set.has('right'))-Number(set.has('left')),y=Number(set.has('down'))-Number(set.has('up'));return gridAxes(x,y);}};
}
