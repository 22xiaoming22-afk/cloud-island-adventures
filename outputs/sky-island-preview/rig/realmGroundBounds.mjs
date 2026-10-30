// Cache only the authored floor's projected extent. World coordinates stay unchanged.
export function realmGroundBounds(tiles,padding=80){
 const p=tiles.map(t=>({x:(t.x-t.y)*36,y:(t.x+t.y)*19}));
 const minX=p.length?Math.floor(Math.min(...p.map(t=>t.x)))-padding:-padding,minY=p.length?Math.floor(Math.min(...p.map(t=>t.y)))-padding:-padding;
 const maxX=p.length?Math.ceil(Math.max(...p.map(t=>t.x)))+padding:padding,maxY=p.length?Math.ceil(Math.max(...p.map(t=>t.y)))+padding:padding;
 return{width:Math.max(1,maxX-minX),height:Math.max(1,maxY-minY),originX:-minX,originY:-minY};
}
export function fadeFloorEdges(c,width,height){
 const edge=Math.min(40,width/4,height/4);if(!(edge>0))return;
 c.save();c.globalCompositeOperation='destination-in';
 // The original full-size mask is opaque in the interior. Composite only its
 // four fading strips; corners still receive the same two multiplied fades.
 for(const[args,rect,start,end]of [
  [[0,0,edge,0],[0,0,edge,height],'transparent','#000'],
  [[width-edge,0,width,0],[width-edge,0,edge,height],'#000','transparent'],
  [[0,0,0,edge],[0,0,width,edge],'transparent','#000'],
  [[0,height-edge,0,height],[0,height-edge,width,edge],'#000','transparent'],
 ]){c.save();c.beginPath();c.rect(...rect);c.clip();const g=c.createLinearGradient(...args);g.addColorStop(0,start);g.addColorStop(1,end);c.fillStyle=g;c.fillRect(...rect);c.restore();}
 c.restore();
}
