import {homeGroup, indoorLayout, isFamilyRoom} from '../house-layout.mjs';

// Some early saves only record the door. Recover the footprint from the tiles
// the player built, including cottages smaller than today's blueprint.
function builtFootprint(state, id) {
 const points=homeGroup(state,id).map(key=>key.split(',').map(Number));
 if(!points.length)return null;
 const xs=points.map(([x])=>x),ys=points.map(([,y])=>y);
 const x=Math.min(...xs),y=Math.min(...ys),[doorX,doorY]=id.split(',').map(Number);
 return {origin:{x,y},width:Math.max(...xs)-x+1,height:Math.max(...ys)-y+1,
  cells:points.map(([a,b])=>({x:a-x,y:b-y})),exit:{x:doorX-x,y:doorY-y}};
}

function rotate(u,v,turn) {
 switch(turn){
  case 1:return [1-v,u];
  case 2:return [1-u,1-v];
  case 3:return [v,1-u];
  default:return [u,v];
 }
}

// Older custom interiors extended only the outermost row and column.
// Fold those cells back into the built edge while preserving any L-shaped gaps.
function fitEdge(value,built,interior,inverse) {
 const edge=built-1,span=interior-edge;
 return value<=edge?value:edge+(value-edge)*(inverse?span:1/span);
}

export function islandHouseView(state) {
 const loc=state.homestead?.location;
 if(loc?.kind!=='house')return null;
 const house=state.homestead.homes[loc.id];
 const plan=house.layout?.origin?house.layout:builtFootprint(state,loc.id);
 if(!plan)return null;
 const room=indoorLayout(house),{origin,width,height}=plan;
 const fitted=!!house.layout&&!isFamilyRoom(house);
 let turn=0;
 if(isFamilyRoom(house)&&plan.exit.y!==height-1){
  turn=plan.exit.y===0?2:plan.exit.x===0?1:3;
 }
 const position=(x,y)=>{
  const [u,v]=rotate((x+.5)/room.width,(y+.5)/room.height,turn);
  return {x:origin.x-.5+(fitted?fitEdge(x+.5,width,room.width,false):u*width),
   y:origin.y-.5+(fitted?fitEdge(y+.5,height,room.height,false):v*height)};
 };
 const cellAt=(x,y)=>{
  const a=x-origin.x+.5,b=y-origin.y+.5;
  const [u,v]=rotate(a/width,b/height,(4-turn)%4);
  return {x:Math.floor(fitted?fitEdge(a,width,room.width,true):u*room.width),
   y:Math.floor(fitted?fitEdge(b,height,room.height,true):v*room.height)};
 };
 return {id:loc.id,level:loc.floor,z:loc.floor*62+3,house,room,position,cellAt,
  tiles:new Set(plan.cells.map(p=>(origin.x+p.x)+','+(origin.y+p.y)))};
}
