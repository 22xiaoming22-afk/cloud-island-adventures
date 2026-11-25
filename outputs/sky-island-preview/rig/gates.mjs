import {connectedHomes,homeForDoor} from '../house-layout.mjs';

// Legacy gates were boolean and had no stored orientation. New gates use
// 1/2 so both orientations remain truthy for homes, defense and refunds.
export function gateValue(rotation=0){return 1+((Math.trunc(rotation)%2+2)%2);}
export function placementGateDirection(s,x,y,fallback=0){
 const wall=(dx,dy)=>[-1,1].reduce((n,sign)=>{const t=s.tiles.get(`${x+sign*dx},${y+sign*dy}`);return n+(t?.wall!==undefined?2:t?.gate?1:0);},0);
 const alongX=wall(1,0),alongY=wall(0,1);
 if(alongX!==alongY)return alongX>alongY?0:1;
 const outsideX=[-1,1].some(d=>!s.tiles.get(`${x+d},${y}`)?.floor),outsideY=[-1,1].some(d=>!s.tiles.get(`${x},${y+d}`)?.floor);
 if(outsideX!==outsideY)return outsideY?0:1;
 return gateValue(fallback)-1;
}
export function houseGateEdge(s,x,y,direction){
 const edges=direction===1?[[-.5,0],[.5,0]]:[[0,-.5],[0,.5]];
 return edges.find(([dx,dy])=>!s.tiles.get(`${x+dx*2},${y+dy*2}`)?.floor)||edges[0];
}
export function homeDoorApproach(s,home){
 const x=home.doorX??home.x,y=home.doorY??home.y;
 const [dx,dy]=houseGateEdge(s,x,y,gateDirection(s,x,y));
 return {x:x+2*dx,y:y+2*dy};
}
export const homeDoorId=home=>home.doorX===undefined?home.id:`${home.doorX},${home.doorY}`;
// Walking toward the door is intentional; passing across the front is not.
export function homeDoorAhead(s,position,direction){
 const x=Math.round(position.x),y=Math.round(position.y);
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
  if(dx*direction.x+dy*direction.y<=0)continue;
  const doorX=x+dx,doorY=y+dy,key=doorX+','+doorY;
  if(!s.tiles.get(key)?.gate)continue;
  const approach=homeDoorApproach(s,{x:doorX,y:doorY});
  const distance=(position.x-doorX)*(-dx)+(position.y-doorY)*(-dy);
  const lateral=Math.abs((position.x-doorX)*dy-(position.y-doorY)*dx);
  if(approach.x!==x||approach.y!==y||distance>.86||lateral>.43)continue;
  const home=homeForDoor(s,key);
  if(home)return {...home,doorX,doorY};
 }
 return null;
}
export function homeAtApproach(s,tile){
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const doorX=tile.x+dx,doorY=tile.y+dy,key=doorX+','+doorY;
  if(!s.tiles.get(key)?.gate)continue;
  const approach=homeDoorApproach(s,{x:doorX,y:doorY});
  if(approach.x!==tile.x||approach.y!==tile.y)continue;
  const home=homeForDoor(s,key);
  if(home)return {...home,doorX,doorY};
 }
 return null;
}
export function houseDoorBase(s,x,y,direction,point){
 const [dx,dy]=houseGateEdge(s,x,y,direction);
 return [
  point(x+dx-(dx?0:.38),y+dy-(dx?.38:0),3),
  point(x+dx+(dx?0:.38),y+dy+(dx?.38:0),3),
 ];
}
export function pickHomeDoor(s,mx,my,point,zoom){
 let hit=null,depth=-Infinity;
 for(const home of connectedHomes(s))for(const key of home.group){
  if(!s.tiles.get(key)?.gate)continue;
  const [x,y]=key.split(',').map(Number);
  const [a,b]=houseDoorBase(s,x,y,gateDirection(s,x,y),point);
  const u=(mx-a.x)/(b.x-a.x);
  if(!Number.isFinite(u)||u<0||u>1)continue;
  const foot=a.y+(b.y-a.y)*u;
  if(my>=foot-51*zoom&&my<=foot&&x+y>depth){hit={...home,doorX:x,doorY:y};depth=x+y;}
 }
 return hit;
}
export function gateDirection(s,x,y){
 const value=s.tiles.get(`${x},${y}`)?.gate;
 if(value===1||value===2)return value-1;
 const walls=(dx,dy)=>[-1,1].filter(sign=>s.tiles.get(`${x+sign*dx},${y+sign*dy}`)?.wall!==undefined).length;
 return walls(0,1)>walls(1,0)?1:0;
}
export function gateLayout(zoom=1){
 const w=86*zoom,h=124*zoom;
 return {width:w,height:h,x:-w/2,y:-h+h*.142};
}
