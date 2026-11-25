// Floorboard lines widen toward the front. Painting and hit tests use the same map.
const back = 198, front = 396;
function halfWidth(depth) { return 264 + 114 * depth; }

export function floorPoint(room,x,y,z=0) {
 const depth=(y+.5)/room.height;
 return {x:380+((x+.5)/room.width*2-1)*halfWidth(depth),y:back+depth*(front-back)-z};
}

export function floorCell(room,x,y) {
 const depth=(y-back)/(front-back);
 return {x:Math.floor(((x-380)/halfWidth(depth)+1)*room.width/2),y:Math.floor(depth*room.height)};
}
