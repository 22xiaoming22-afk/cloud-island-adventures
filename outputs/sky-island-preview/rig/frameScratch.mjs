// Weak ownership: no old save/actor retention and nothing added to save data.
export function createMotionHistory(){
 const previous=new WeakMap();let frame=0;
 return{capture(objects){frame++;for(const o of objects)if(o.type==='slime'){let p=previous.get(o);if(!p){p={x:0,y:0,frame:0};previous.set(o,p);}p.x=o.x;p.y=o.y;p.frame=frame;}},get(o){const p=previous.get(o);return p?.frame===frame?p:undefined;}};
}
// All valid island tile coordinates have a finite, small domain. Keep parsed
// coordinates, not references to tiles/worlds, across the five render passes.
const coordinates=new Map();
export function tileCoordinates(key){let point=coordinates.get(key);if(!point){const comma=key.indexOf(',');point=Object.freeze([Number(key.slice(0,comma)),Number(key.slice(comma+1))]);if(coordinates.size>=10000)coordinates.clear();coordinates.set(key,point);}return point;}
