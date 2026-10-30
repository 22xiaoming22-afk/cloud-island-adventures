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
