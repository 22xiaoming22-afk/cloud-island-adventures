// Presentation only. No collision, progression, actor coordinates or combat timers.
export const surfaceNoise=(x,y,salt=0)=>{const n=Math.sin(x*127.1+y*311.7+salt*73.3)*43758.5453;return n-Math.floor(n);};
const shadowBrushes=new WeakMap();
export function drawContactShadow(c,p,r,z=1,height=0){
 if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y)||!(r>0)||!(z>0))return;
 let brush=shadowBrushes.get(c);if(!brush){brush=c.createRadialGradient(0,0,0,0,0,1);brush.addColorStop(0,'#18344370');brush.addColorStop(.4,'#18344338');brush.addColorStop(1,'#18344300');shadowBrushes.set(c,brush);}
 const lift=Math.max(0,height),spread=1+Math.min(.7,lift/100);
 c.save();c.globalAlpha*=1/(1+lift/90);c.translate(p.x,p.y+2*z);c.scale(r*z*spread,r*z*.32*spread);c.fillStyle=brush;c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.fill();
 if(lift<8){c.fillStyle='#18344325';c.beginPath();c.ellipse(0,0,.48,.28,0,0,Math.PI*2);c.fill();}c.restore();
}
// Twelve tiny prepared tiles, rather than re-sampling full-size images each frame.
// Different source crops break repetition; no per-tile borders or checkerboard.
export function prepareSurfaceTiles(image,kind='snow',makeCanvas=()=>document.createElement('canvas')){
 return Array.from({length:12},(_,index)=>{
  const tile=makeCanvas();tile.width=104;tile.height=58;const c=tile.getContext('2d');
  c.beginPath();c.moveTo(52,-1);c.lineTo(105,29);c.lineTo(52,59);c.lineTo(-1,29);c.closePath();c.clip();
  c.fillStyle=kind==='ice'?'#a9ccd9':'#e6eef2';c.fillRect(0,0,104,58);
  if(image?.naturalWidth){const size=Math.min(image.naturalWidth,image.naturalHeight)*.36,sx=surfaceNoise(index,2)*(image.naturalWidth-size),sy=surfaceNoise(index,7)*(image.naturalHeight-size);c.drawImage(image,sx,sy,size,size,0,0,104,58);}
  c.fillStyle=kind==='ice'?'#d9f4fa12':'#f2f7fa18';c.fillRect(0,0,104,58);
  return tile;
 });
}
export function surfaceTileIndex(x,y){return Math.min(11,Math.floor(surfaceNoise(x,y,3)*12));}
const surfacePatterns=new WeakMap();
function drawSurfacePlaneRaw(c,image,tiles,project,z,width,height){
 if(!image?.naturalWidth)return false;
 let bank=surfacePatterns.get(c);if(!bank){bank=new WeakMap();surfacePatterns.set(c,bank);}let pattern=bank.get(image);if(!pattern){pattern=c.createPattern(image,'repeat');if(!pattern)return false;bank.set(image,pattern);}
 const origin=project(0,0);pattern.setTransform({a:.28*z,b:.14*z,c:-.28*z,d:.14*z,e:origin.x,f:origin.y});
 c.save();c.beginPath();for(const t of tiles){const p=project(t.x,t.y);if(p.x<-100||p.x>width+100||p.y<-60||p.y>height+70)continue;for(const [i,[dx,dy]]of [[-.505,-.505],[.505,-.505],[.505,.505],[-.505,.505]].entries()){const q=project(t.x+dx,t.y+dy);if(!i)c.moveTo(q.x,q.y);else c.lineTo(q.x,q.y);}c.closePath();}c.clip();c.fillStyle=pattern;c.fillRect(0,0,width,height);c.restore();return true;
}
const surfaceViews=new WeakMap();
export function drawSurfacePlane(c,image,tiles,project,z,width,height){
 if(!image?.naturalWidth)return false;
 if(typeof document==='undefined')return drawSurfacePlaneRaw(c,image,tiles,project,z,width,height);
 const origin=project(0,0),pad=160;let view=surfaceViews.get(c);
 if(!view||view.image!==image||view.tiles!==tiles||view.z!==z||view.width!==width||view.height!==height||Math.abs(origin.x-view.origin.x)>pad*.65||Math.abs(origin.y-view.origin.y)>pad*.65){
  const layer=view?.layer||document.createElement('canvas');layer.width=Math.ceil(width+pad*2);layer.height=Math.ceil(height+pad*2);
  const shifted=(x,y)=>{const p=project(x,y);return{x:p.x+pad,y:p.y+pad};};
  drawSurfacePlaneRaw(layer.getContext('2d'),image,tiles,shifted,z,layer.width,layer.height);
  view={image,tiles,z,width,height,origin,layer};surfaceViews.set(c,view);
 }
 c.drawImage(view.layer,origin.x-view.origin.x-pad,origin.y-view.origin.y-pad);return true;
}
export function sceneryVariation(x,y){return{dx:(surfaceNoise(x,y,1)-.5)*1.4,dy:(surfaceNoise(x,y,2)-.5)*1.2,scale:.78+surfaceNoise(x,y,3)*.38,flip:surfaceNoise(x,y,4)>.5};}
// Floor-to-wall contact, not another wall. Every mark follows an authored edge.
const floorEdges=new WeakMap();
export function preparedFloorEdges(tiles,floor){
 const cached=floorEdges.get(tiles);if(cached?.floor===floor)return cached.edges;
 const edges=[];for(const {x,y}of tiles)for(const[dx,dy,ax,ay,bx,by]of [[-1,0,-.5,-.5,-.5,.5],[0,-1,-.5,-.5,.5,-.5],[1,0,.5,-.5,.5,.5],[0,1,-.5,.5,.5,.5]])if(!floor.has(`${x+dx},${y+dy}`))edges.push({x,y,a:{x:x+ax,y:y+ay},b:{x:x+bx,y:y+by}});
 floorEdges.set(tiles,{floor,edges});return edges;
}
export function drawFloorEdges(c,tiles,floor,project,z,width,height,ice=false){
 c.save();c.lineCap='round';c.lineJoin='round';
 for(const edge of preparedFloorEdges(tiles,floor)){const p=project(edge.x,edge.y);if(p.x<-100||p.x>width+100||p.y<-70||p.y>height+80)continue;
   const a=project(edge.a.x,edge.a.y),b=project(edge.b.x,edge.b.y);
   c.strokeStyle=ice?'#375f7638':'#132d2940';c.lineWidth=8*z;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
   c.strokeStyle=ice?'#edfaffb8':'#89937780';c.lineWidth=1.5*z;c.beginPath();c.moveTo(a.x,a.y-1*z);c.lineTo(b.x,b.y-1*z);c.stroke();
 }c.restore();
}
