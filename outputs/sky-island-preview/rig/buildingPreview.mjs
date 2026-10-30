import {blueprintParts} from '../building.mjs';
import {roofGroups,wallMask,wallValue,wallDirections} from '../house-layout.mjs';
import {wallEndpoints,wallTransform} from './walls.mjs';
import {placementGateDirection,houseGateEdge,gateLayout} from './gates.mjs';
import {drawGateLeaves} from './fortificationView.mjs';
import {drawCampfire} from './campfire.mjs';
import {decorNames,drawVillageDecor} from './villageDecor.mjs';
import {adventureArtwork} from './decodedArtwork.mjs';

// The catalogue uses the same parts, textures and projection as the island.
// Drawing a model here never calls place() or touches a player's save.
export function blueprintModel(name){
 const tiles=new Map();
 for(const part of blueprintParts(name,0,0)){
  const key=`${part.x},${part.y}`,tile=tiles.get(key)||{};
  if(part.tool==='wall')tile.wall=wallValue(wallMask(tile.wall)|(1<<part.rotation));
  else tile[part.tool]=true;
  tiles.set(key,tile);
 }
 return {tiles};
}

const pictures=new Map();
let assetsPromise;
function loadAssets(){
 if(!assetsPromise)assetsPromise=Promise.all([
  adventureArtwork.load('/assets/room/cloudhaven-preview/village-props-v1.png',1),
  adventureArtwork.load('/assets/room/cloudhaven-preview/ground-materials-v1.png',1),
  adventureArtwork.load('/assets/room/accessories/cloudhaven-open-gate-v2.png',1),
 ]).then(([props,ground,gate])=>({props,ground,gate})).catch(error=>{assetsPromise=null;throw error;});
 return assetsPromise;
}

function painter(canvas,art){
 const ctx=canvas.getContext('2d'),point=(x,y,z=0)=>({x:canvas.width/2+(x-y)*35,y:150+(x+y)*18-z});
 const textures=new Map();
 function poly(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
 function material(index,points,alpha=1){
  let tile=textures.get(index);
  if(!tile){tile=document.createElement('canvas');tile.width=tile.height=192;const c=tile.getContext('2d'),w=art.ground.width/2,h=art.ground.height/2;c.drawImage(art.ground,index%2*w,Math.floor(index/2)*h,w,h,0,0,192,192);textures.set(index,tile);}
  const[a,b,,d]=points;ctx.save();ctx.globalAlpha*=alpha;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip();ctx.transform((b.x-a.x)/192,(b.y-a.y)/192,(d.x-a.x)/192,(d.y-a.y)/192,a.x,a.y);ctx.drawImage(tile,0,0);ctx.restore();
 }
 function box(x,y,h,top,left,right,size=.5){const a=point(x-size,y-size,h),b=point(x+size,y-size,h),c=point(x+size,y+size,h),d=point(x-size,y+size,h),bb=point(x+size,y-size),cc=point(x+size,y+size),dd=point(x-size,y+size);poly([d,c,cc,dd],left);poly([b,c,cc,bb],right);poly([a,b,c,d],top);}
 function floor(x,y){box(x,y,3,'#d7bf8e','#a78d65','#b59a6f');for(let i=-.3;i<.5;i+=.2){const a=point(x-.48,y+i,3),b=point(x+.48,y+i,3);ctx.strokeStyle='#a58f6460';ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}}
 function sprite(index,x,y,size){const p=point(x,y),w=art.props.width/3,h=art.props.height/3;ctx.drawImage(art.props,index%3*w,Math.floor(index/3)*h,w,h,p.x-size/2,p.y-size*.98,size,size);}
 function wall(x,y,dir,window=false,house=false){
  const[a,b]=wallEndpoints(x,y,dir).map(p=>point(p.x,p.y,3));
  if(house){const ta={x:a.x,y:a.y-62},tb={x:b.x,y:b.y-62},plane=[ta,tb,b,a];poly(plane,dir%2?'#b1966d':'#d2b88b','#756042');material(2,plane,.42);ctx.strokeStyle='#806441';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(ta.x,ta.y);ctx.lineTo(a.x,a.y);ctx.moveTo(tb.x,tb.y);ctx.lineTo(b.x,b.y);ctx.moveTo(ta.x,ta.y+5);ctx.lineTo(tb.x,tb.y+5);ctx.stroke();}
  else{const w=art.props.width/3,h=art.props.height/3;ctx.save();ctx.transform(...wallTransform(a,b,1));ctx.drawImage(art.props,0,2*h,w,h,0,0,1,1);ctx.restore();}
  if(window){const l={x:a.x+(b.x-a.x)*.3,y:a.y+(b.y-a.y)*.3-45},r={x:a.x+(b.x-a.x)*.7,y:a.y+(b.y-a.y)*.7-45};poly([l,r,{x:r.x,y:r.y+25},{x:l.x,y:l.y+25}],'#b8e2d0','#715633');ctx.strokeStyle='#7d5f39';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo((l.x+r.x)/2,(l.y+r.y)/2);ctx.lineTo((l.x+r.x)/2,(l.y+r.y)/2+25);ctx.stroke();}
 }
 function roof(x,y,width=1,height=1){
  const wx=width/2+.13,hy=height/2+.13,eave=59,ridge=eave+Math.min(55,25+height*5),a=point(x-wx,y-hy,eave),b=point(x+wx,y-hy,eave),c=point(x+wx,y+hy,eave),d=point(x-wx,y+hy,eave),e=point(x-wx,y,ridge),f=point(x+wx,y,ridge);
  poly([a,e,d],'#b69765','#725c3e');poly([b,f,c],'#a28459','#725c3e');
  ctx.strokeStyle='#715b3e';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(f.x,f.y);ctx.lineTo((b.x+c.x)/2,(b.y+c.y)/2);ctx.stroke();
  poly([a,b,f,e],'#6c9a87','#527b6c');material(3,[a,b,f,e],.35);poly([e,f,c,d],'#477766','#365f55');material(3,[e,f,c,d],.6);
  ctx.strokeStyle='#c5c493';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(f.x,f.y);ctx.stroke();
  for(let v=-wx;v<=wx;v+=.24){const l=point(x+v,y,ridge),r=point(x+v,y+hy,eave);ctx.strokeStyle='#b1d2af66';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(l.x,l.y);ctx.lineTo(r.x,r.y);ctx.stroke();}
 }
 function gate(x,y,s,house=false){
  const dir=placementGateDirection(s,x,y),edge=house?houseGateEdge(s,x,y,dir):null,p=point(x+(edge?.[0]||0),y+(edge?.[1]||0),house?3:0);
  if(house){const dx=edge[0],dy=edge[1],a=point(x+dx-(dx?0:.38),y+dy-(dx?.38:0),3),b=point(x+dx+(dx?0:.38),y+dy+(dx?.38:0),3),ta={x:a.x,y:a.y-51},tb={x:b.x,y:b.y-51},plane=[ta,tb,b,a];poly(plane,'#987149','#6b5032');material(2,plane,.5);ctx.strokeStyle='#745631';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(ta.x,ta.y);ctx.lineTo(tb.x,tb.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.fillStyle='#e5ce88';ctx.beginPath();ctx.ellipse(b.x+(a.x-b.x)*.24,b.y+(a.y-b.y)*.24-23,2,3,0,0,Math.PI*2);ctx.fill();}
  else{const layout=gateLayout(1);ctx.save();ctx.translate(p.x,p.y);if(dir)ctx.scale(-1,1);drawGateLeaves(ctx,art.gate,layout,'catalogue-gate',false,0);ctx.drawImage(art.gate,layout.x,layout.y,layout.width,layout.height);ctx.restore();}
 }
 function garden(x,y){box(x,y,7,'#6e6042','#947044','#ae8752',.44);material(1,[point(x-.4,y-.4,7.2),point(x+.4,y-.4,7.2),point(x+.4,y+.4,7.2),point(x-.4,y+.4,7.2)],.7);for(const[dx,dy]of [[-.2,-.18],[.2,.16]])sprite(1,x+dx,y+dy,34);}
 return {ctx,point,floor,wall,roof,gate,sprite,garden};
}

function renderModel(model,art,house=false){
 const canvas=document.createElement('canvas');canvas.width=720;canvas.height=540;
 const p=painter(canvas,art),tiles=[...model.tiles].map(([key,tile])=>{const[x,y]=key.split(',').map(Number);return{x,y,tile};}).sort((a,b)=>a.x+a.y-b.x-b.y);
 for(const{x,y,tile}of tiles)if(tile.floor)p.floor(x,y);
 const layers=[];
 for(const{x,y,tile}of tiles){
  for(const direction of wallDirections(tile.wall))layers.push({depth:x+y+(direction>=2?.18:-.18),draw:()=>p.wall(x,y,direction,tile.window,house)});
  if(tile.window&&tile.wall===undefined)layers.push({depth:x+y,draw:()=>p.wall(x,y,0,true,true)});
  if(tile.gate)layers.push({depth:x+y+.2,draw:()=>p.gate(x,y,model,house)});
  if(tile.tower)layers.push({depth:x+y+.2,draw:()=>p.sprite(3,x,y,150)});
  if(tile.frost)layers.push({depth:x+y+.2,draw:()=>p.sprite(4,x,y,135)});
  if(tile.lantern)layers.push({depth:x+y+.2,draw:()=>p.sprite(8,x,y,88)});
  if(tile.campfire)layers.push({depth:x+y+.2,draw:()=>{const at=p.point(x,y,5);drawCampfire(p.ctx,at.x,at.y,1,0,0,true);}});
  if(tile.garden)layers.push({depth:x+y+.2,draw:()=>p.garden(x,y)});
  for(const id of decorNames)if(tile[id])layers.push({depth:x+y,draw:()=>drawVillageDecor(p.ctx,p.point(x,y),1,id)});
 }
 for(const roof of roofGroups(model))layers.push({depth:Math.max(...roof.cells.map(c=>c.x+c.y))+.4,draw:()=>p.roof(roof.x,roof.y,roof.width,roof.height)});
 layers.sort((a,b)=>a.depth-b.depth).forEach(layer=>layer.draw());
 // A cached alpha crop keeps tiny pieces and large homes equally readable.
 const pixels=p.ctx.getImageData(0,0,canvas.width,canvas.height).data;let left=canvas.width,top=canvas.height,right=0,bottom=0;
 for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if(pixels[(y*canvas.width+x)*4+3]>12){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}
 return {canvas,left,top,width:right-left+1,height:bottom-top+1};
}

export async function drawBuildingPreview(target,kind,id){
 const key=kind+':'+id;let picture=pictures.get(key);
if(!picture){const art=await loadAssets();picture=pictures.get(key);if(!picture){const model=kind==='home'?blueprintModel(id):{tiles:new Map([['0,0',id==='wall'?{wall:0}:id==='window'?{wall:0,window:true}:{[id]:true}]])};picture=renderModel(model,art,id==='window'||kind==='home'&&['cottage','family','lodge','studio','hall'].includes(id));pictures.set(key,picture);}}
 const ctx=target.getContext('2d'),margin=kind==='home'?18:9,scale=Math.min((target.width-margin*2)/picture.width,(target.height-margin*2)/picture.height),w=picture.width*scale,h=picture.height*scale;
 ctx.clearRect(0,0,target.width,target.height);
 ctx.save();ctx.shadowColor='#284c4325';ctx.shadowBlur=6;ctx.shadowOffsetY=6;ctx.drawImage(picture.canvas,picture.left,picture.top,picture.width,picture.height,(target.width-w)/2,(target.height-h)/2,w,h);ctx.restore();
 target.dataset.previewReady='true';
}
