// Presentation-only coastline. Never expands walkable terrain or changes saves.
const key=p=>`${p.x},${p.y}`;
const area=loop=>loop.reduce((n,p,i)=>{const q=loop[(i+1)%loop.length];return n+p.x*q.y-q.x*p.y;},0)/2;
const geometryCache=new WeakMap(),rasterCache=new WeakMap();
export function prepareSnowCoast(layout){
 if(geometryCache.has(layout))return geometryCache.get(layout);
 const edges=[];
 for(const p of layout.tiles){
  const x=p.x,y=p.y;
  for(const[dx,dy,a,b]of [
   [0,-1,{x:x-.5,y:y-.5},{x:x+.5,y:y-.5}],
   [1,0,{x:x+.5,y:y-.5},{x:x+.5,y:y+.5}],
   [0,1,{x:x+.5,y:y+.5},{x:x-.5,y:y+.5}],
   [-1,0,{x:x-.5,y:y+.5},{x:x-.5,y:y-.5}],
  ])if(!layout.floor.has(`${x+dx},${y+dy}`))edges.push({a,b,front:dx===1||dy===1,shade:dx===1});
 }
 const byStart=new Map(edges.map(e=>[key(e.a),e])),unused=new Set(edges),loops=[];
 while(unused.size){const first=unused.values().next().value,loop=[];let edge=first;
  while(edge&&unused.has(edge)){unused.delete(edge);loop.push(edge);edge=byStart.get(key(edge.b));}
  if(loop.length>2)loops.push(loop);
 }
 const outer=loops.sort((a,b)=>Math.abs(area(b.map(e=>e.a)))-Math.abs(area(a.map(e=>e.a))))[0]||[];
 const center=outer.length?outer.reduce((p,e)=>({x:p.x+e.a.x/outer.length,y:p.y+e.a.y/outer.length}),{x:0,y:0}):{x:0,y:0};
 const coast={outer,center,holes:loops.filter(loop=>loop!==outer),front:outer.filter(e=>e.front).sort((a,b)=>a.a.x+a.a.y-b.a.x-b.a.y).map((e,index)=>({...e,index}))};geometryCache.set(layout,coast);return coast;
}
const organicCache=new WeakMap();
export function prepareOrganicSnowCoast(layout){
 if(organicCache.has(layout))return organicCache.get(layout);
 const raw=prepareSnowCoast(layout),vertices=raw.outer.map(e=>e.a),n=vertices.length;
 // Average a short coastline neighbourhood, not individual tile corners.
 // The small outward allowance retains the walkable tile centres.
 const points=vertices.map((p,i)=>{let x=0,y=0;for(let j=-3;j<=3;j++){const q=vertices[(i+j+n)%n];x+=q.x/7;y+=q.y/7;}const dx=x-raw.center.x,dy=y-raw.center.y,length=Math.hypot(dx,dy)||1;return{x:x+dx/length*.65,y:y+dy/length*.65};});
 const inside=(p)=>{let hit=false;for(let i=0,j=n-1;i<n;j=i++){const a=points[i],b=points[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)hit=!hit;}return hit;};
 // Concave tips can need more allowance than the average. Adjust nearby
 // vertices only; never expand the actual collision map or save data.
 for(const tile of layout.tiles)if(!inside(tile))for(let i=0;i<n;i++){const p=points[i],distance=Math.hypot(p.x-tile.x,p.y-tile.y);if(distance<2){const q=vertices[i];p.x=q.x;p.y=q.y;}}
 const outer=points.map((a,i)=>{const b=points[(i+1)%n],front=b.y-a.y>b.x-a.x;return{a,b,front,shade:b.y-a.y>0};});
 const coast={...raw,outer,front:outer.filter(e=>e.front).sort((a,b)=>a.a.x+a.a.y-b.a.x-b.a.y).map((e,index)=>({...e,index}))};organicCache.set(layout,coast);return coast;
}
export function drawSnowSurface(c,coast,texture,project,z,width,height){
 if(!texture)return;
 c.save();c.beginPath();
 for(const loop of [coast.outer,...(coast.holes||[])]){for(let i=0;i<loop.length;i++){const p=project(loop[i].a.x,loop[i].a.y);if(i)c.lineTo(p.x,p.y);else c.moveTo(p.x,p.y);}c.closePath();}
 c.clip('evenodd');const origin=project(0,0),pattern=c.createPattern(texture,'repeat');
 pattern?.setTransform?.({a:.28*z,b:.14*z,c:-.28*z,d:.14*z,e:origin.x,f:origin.y});c.fillStyle=pattern||'#d1dfe8';c.fillRect(0,0,width,height);
 // Tone only the clipped snow surface, inside the prepared terrain cache.
 // Multiplication retains painted tracks/shadows; actors, lake, health and
 // attack warnings are drawn afterwards at their original contrast.
 c.globalCompositeOperation='multiply';c.fillStyle='#43657d40';c.fillRect(0,0,width,height);c.restore();
}
// Continuous shared-vertex depth eliminates gaps and the old sawtooth underside.
export const coastDepth=p=>142+18*Math.sin(p.x*.31)+13*Math.cos(p.y*.37);
function roundedPath(c,points){
 if(!points.length)return;const last=points.at(-1),first=points[0];c.beginPath();c.moveTo((last.x+first.x)/2,(last.y+first.y)/2);
 for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];c.quadraticCurveTo(a.x,a.y,(a.x+b.x)/2,(a.y+b.y)/2);}c.closePath();
}
function visible(a,b,width,height,margin=240){return Math.max(a.x,b.x)>-margin&&Math.min(a.x,b.x)<width+margin&&Math.max(a.y,b.y)>-margin&&Math.min(a.y,b.y)<height+margin;}
function drawSnowCliffsRaw(c,coast,project,z,{texture,width,height}){
 const origin=project(0,0),center=project(coast.center.x,coast.center.y);
 let pattern=null;
 if(texture){pattern=c.createPattern(texture,'repeat');pattern?.setTransform?.({a:.32*z,b:0,c:0,d:.32*z,e:origin.x,f:origin.y});}
 const bottom=(p,q)=>({x:q.x+(center.x-q.x)*.045,y:q.y+coastDepth(p)*z});
 for(const edge of coast.front){
  const a=project(edge.a.x,edge.a.y),b=project(edge.b.x,edge.b.y);if(!visible(a,b,width,height))continue;
  const aa=bottom(edge.a,a),bb=bottom(edge.b,b);
  c.save();c.beginPath();c.moveTo(a.x,a.y-1);c.lineTo(b.x,b.y-1);c.lineTo(bb.x,bb.y);c.lineTo(aa.x,aa.y);c.closePath();c.clip();
  const left=Math.min(a.x,b.x,aa.x,bb.x)-1,top=Math.min(a.y,b.y)-2,w=Math.max(a.x,b.x,aa.x,bb.x)-left+2,h=Math.max(aa.y,bb.y)-top+2;
  c.fillStyle=pattern||'#617d93';c.fillRect(left,top,w,h);
  const light=c.createLinearGradient(0,top,0,top+h);light.addColorStop(0,edge.shade?'#102b4e40':'#dbf7ff20');light.addColorStop(.48,'#1b395215');light.addColorStop(1,'#162d4c9c');c.fillStyle=light;c.fillRect(left,top,w,h);
  // Shared vertex strata break the flat curtain without introducing face seams.
  for(const [fraction,shade]of [[.08,'#f3ffff65'],[.30,'#213e5140'],[.56,'#c1ecf04d'],[.81,'#142d4940']]){c.strokeStyle=shade;c.lineWidth=(fraction<.1?5:2)*z;c.beginPath();c.moveTo(a.x+(aa.x-a.x)*fraction,a.y+(aa.y-a.y)*fraction);c.lineTo(b.x+(bb.x-b.x)*fraction,b.y+(bb.y-b.y)*fraction);c.stroke();}
  c.restore();
 }
 // Small icicles hang from the actual snow lip, not from grid-cell bottoms.
 for(let n=0;n<coast.front.length;n++){const e=coast.front[n],i=e.index??n;if(i%2)continue;const a=project(e.a.x,e.a.y),b=project(e.b.x,e.b.y);if(!visible(a,b,width,height,100))continue;
  const t=.25+((i*17)%43)/100,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,len=(13+(i*13)%26)*z,w=(2.8+i%3)*z;
  c.fillStyle='#b9edf0d9';c.beginPath();c.moveTo(x-w,y+2*z);c.quadraticCurveTo(x-w*.3,y+len*.6,x+z,y+len);c.lineTo(x+w*.5,y+3*z);c.closePath();c.fill();c.strokeStyle='#f4ffffad';c.lineWidth=z;c.beginPath();c.moveTo(x,y+5*z);c.lineTo(x+z,y+len*.8);c.stroke();
 }
}
// Small high-resolution face patches avoid caching the empty island interior.
// Combined cache is capped at 3.5M pixels (~14MB RGBA); no live-frame clipping.
export function prepareSnowCoastRaster(coast,texture,createCanvas=()=>document.createElement('canvas')){
 if(!coast?.outer.length||!texture)return null;
 const existing=rasterCache.get(coast);if(existing?.texture===texture)return existing;
 const center={x:(coast.center.x-coast.center.y)*43,y:(coast.center.x+coast.center.y)*23};
 const boxes=coast.front.map(edge=>{const vertices=[edge.a,edge.b].flatMap(p=>{const q={x:(p.x-p.y)*43,y:(p.x+p.y)*23};return[q,{x:q.x+(center.x-q.x)*.045,y:q.y+coastDepth(p)}];}),left=Math.floor(Math.min(...vertices.map(p=>p.x))-3),top=Math.floor(Math.min(...vertices.map(p=>p.y))-3);return{edge,left,top,width:Math.ceil(Math.max(...vertices.map(p=>p.x))-left+3),height:Math.ceil(Math.max(...vertices.map(p=>p.y))-top+3)};});
 const total=boxes.reduce((n,b)=>n+b.width*b.height,0),ratio=Math.min(1.5,Math.sqrt(3500000/total)),parts=[];
 for(const b of boxes){const canvas=createCanvas();canvas.width=Math.max(1,Math.floor(b.width*ratio));canvas.height=Math.max(1,Math.floor(b.height*ratio));const c=canvas.getContext('2d');if(!c)return null;c.setTransform(canvas.width/b.width,0,0,canvas.height/b.height,0,0);drawSnowCliffsRaw(c,{...coast,front:[b.edge]},(x,y)=>({x:(x-y)*43-b.left,y:(x+y)*23-b.top}),1,{texture,width:b.width,height:b.height});parts.push({...b,canvas});}
 const entry={texture,parts};rasterCache.set(coast,entry);return entry;
}
export function drawSnowCliffs(c,coast,project,z,options){
 const entry=rasterCache.get(coast)||(typeof document!=='undefined'&&options.texture?prepareSnowCoastRaster(coast,options.texture):null);
 if(!entry||entry.texture!==options.texture){drawSnowCliffsRaw(c,coast,project,z,options);return;}
 const origin=project(0,0);for(const p of entry.parts){const x=origin.x+p.left*z,y=origin.y+p.top*z;if(x+p.width*z<0||x>options.width||y+p.height*z<0||y>options.height)continue;c.drawImage(p.canvas,0,0,p.canvas.width,p.canvas.height,x,y,p.width*z,p.height*z);}
}
export function drawSnowLip(c,coast,project,z){
 const points=coast.outer.map(e=>project(e.a.x,e.a.y));c.save();c.lineJoin='round';c.lineCap='round';
 // Feather wind-packed snow inward; the rock face and surface no longer meet
 // at an equally bright hard outline all around the island.
 c.save();roundedPath(c,points);c.clip();for(const [width,color]of [[30,'#9ab5c718'],[18,'#c0d3df4a'],[9,'#d4e0e7a8']]){roundedPath(c,points);c.strokeStyle=color;c.lineWidth=width*z;c.stroke();}c.restore();
 roundedPath(c,points);c.strokeStyle='#c0d4dfa8';c.lineWidth=3*z;c.stroke();
 // Uneven wind-packed snow, rather than three bright parallel outline bands.
 c.fillStyle='#c8d9e2';for(let i=0;i<coast.outer.length;i+=3){const e=coast.outer[i],a=project(e.a.x,e.a.y),b=project(e.b.x,e.b.y),angle=Math.atan2(b.y-a.y,b.x-a.x);c.beginPath();c.ellipse((a.x+b.x)/2,(a.y+b.y)/2,(7+i%5)*z,(2.4+i%3*.5)*z,angle,0,Math.PI*2);c.fill();}c.restore();
}
