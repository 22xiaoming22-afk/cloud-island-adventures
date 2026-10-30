import {sceneryCell} from './scenerySprites.mjs';
// Environment only: paint before land and actors, never dim the whole canvas.
export const SKY_ATMOSPHERE=Object.freeze({
 top:'#7e9f9f',middle:'#a2b9b1',bottom:'#789a9e',
 mistCenter:'#c8d8ce24',mistEdge:'#c8d8ce00',
});
export function drawSkyBackdrop(c,W,H){
 c.save();const gradient=c.createLinearGradient(0,0,0,H);
 gradient.addColorStop(0,SKY_ATMOSPHERE.top);gradient.addColorStop(.5,SKY_ATMOSPHERE.middle);gradient.addColorStop(1,SKY_ATMOSPHERE.bottom);
 c.fillStyle=gradient;c.fillRect(0,0,W,H);c.restore();
}
export const SKY_ART={skyIsland:'/assets/cultivation/sky-island-v2.png',skyCliff:'/assets/cultivation/sky-cliff-v2.png',caveEntrance:'/assets/cultivation/cave-entrance-v2.png'};
const thickness=(x,y)=>218+32*Math.sin(x*.22+y*.17)+15*Math.cos(x*.39-y*.13);
export function islandContours(tiles,land){
 const edges=new Map(),key=p=>`${p.x},${p.y}`;
 for(const {x,y}of tiles){const corners=[{x:x-.5,y:y-.5},{x:x+.5,y:y-.5},{x:x+.5,y:y+.5},{x:x-.5,y:y+.5}],neighbors=[[x,y-1],[x+1,y],[x,y+1],[x-1,y]];
  for(let i=0;i<4;i++)if(!land(...neighbors[i])){const a=corners[i],b=corners[(i+1)%4],k=key(a);if(!edges.has(k))edges.set(k,[]);edges.get(k).push({a,b});}
 }
 const loops=[];while(edges.size){const first=edges.values().next().value[0],loop=[],start=key(first.a);let current=first.a;
  for(let guard=0;guard<tiles.length*4;guard++){const k=key(current),list=edges.get(k);if(!list?.length)break;const e=list.shift();if(!list.length)edges.delete(k);loop.push(e.a);current=e.b;if(key(current)===start)break;}
  if(loop.length<3)continue;const project=p=>({x:(p.x-p.y)*35,y:(p.x+p.y)*18}),dist=(p,a,b)=>{const v=project(p),u=project(a),w=project(b),dx=w.x-u.x,dy=w.y-u.y,t=Math.max(0,Math.min(1,((v.x-u.x)*dx+(v.y-u.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(v.x-u.x-t*dx,v.y-u.y-t*dy);};
  const simplify=points=>{if(points.length<=2)return points;let max=0,index=0;for(let i=1;i<points.length-1;i++){const d=dist(points[i],points[0],points.at(-1));if(d>max){max=d;index=i;}}if(max<=38)return[points[0],points.at(-1)];return [...simplify(points.slice(0,index+1)).slice(0,-1),...simplify(points.slice(index))];};
  let split=1;for(let i=2;i<loop.length;i++)if(Math.hypot(loop[i].x-loop[0].x,loop[i].y-loop[0].y)>Math.hypot(loop[split].x-loop[0].x,loop[split].y-loop[0].y))split=i;
  loops.push([...simplify(loop.slice(0,split+1)).slice(0,-1),...simplify([...loop.slice(split),loop[0]]).slice(0,-1)]);
 }
 // A narrow decorative lip keeps all original playable tile centers on land
 // after contour simplification. It does not add walkable cells or move saves.
 return loops.map(loop=>loop.map((p,i)=>{const a=loop[(i+loop.length-1)%loop.length],b=loop[(i+1)%loop.length],v={x:(p.x-p.y)*35,y:(p.x+p.y)*18},u={x:(a.x-a.y)*35,y:(a.x+a.y)*18},w={x:(b.x-b.y)*35,y:(b.x+b.y)*18},la=Math.hypot(v.x-u.x,v.y-u.y)||1,lb=Math.hypot(w.x-v.x,w.y-v.y)||1,n1={x:(v.y-u.y)/la,y:-(v.x-u.x)/la},n2={x:(w.y-v.y)/lb,y:-(w.x-v.x)/lb},nx=n1.x+n2.x,ny=n1.y+n2.y,length=Math.hypot(nx,ny)||1,den=Math.max(.5,(nx*n1.x+ny*n1.y)/length),r=44/den,sx=v.x+nx/length*r,sy=v.y+ny/length*r;return{x:(sx/35+sy/18)/2,y:(sy/18-sx/35)/2};}));
}
export function traceIslandContour(c,loops,point,zoom,lower=false){
 c.beginPath();for(const loop of loops){const p=loop.map(v=>{const q=point(v.x,v.y);return{x:q.x,y:q.y+(lower?thickness(v.x,v.y)*zoom:0)};});if(p.length<3)continue;
  const corners=p.map((a,i)=>{const prev=p[(i+p.length-1)%p.length],next=p[(i+1)%p.length],u=Math.hypot(prev.x-a.x,prev.y-a.y)||1,v=Math.hypot(next.x-a.x,next.y-a.y)||1,r=Math.min(20*zoom,u*.2,v*.2);return{a,entry:{x:a.x+(prev.x-a.x)*r/u,y:a.y+(prev.y-a.y)*r/u},exit:{x:a.x+(next.x-a.x)*r/v,y:a.y+(next.y-a.y)*r/v}};});
  c.moveTo(corners[0].entry.x,corners[0].entry.y);for(const corner of corners){c.lineTo(corner.entry.x,corner.entry.y);c.quadraticCurveTo(corner.a.x,corner.a.y,corner.exit.x,corner.exit.y);}c.closePath();}
}
export function drawOrganicCliffs(c,im,loops,point,W,H,zoom,ox,oy){
 // Extrude the shoreline itself, not just its translated silhouette.
 // A slight camera-facing offset exposes the rock below side-facing edges.
 c.save();c.beginPath();for(const loop of loops){const faces=loop.map((v,i)=>{const a=point(v.x,v.y),prev=point(loop[(i+loop.length-1)%loop.length].x,loop[(i+loop.length-1)%loop.length].y),next=point(loop[(i+1)%loop.length].x,loop[(i+1)%loop.length].y),dy=next.y-prev.y,dx=next.x-prev.x,n=Math.hypot(dx,dy)||1;return{a,b:{x:a.x+dy/n*55*zoom,y:a.y+thickness(v.x,v.y)*zoom}};});for(let i=0;i<faces.length;i++){const a=faces[i],b=faces[(i+1)%faces.length],quad=[a.a,b.a,b.b,a.b],area=quad.reduce((sum,p,j)=>{const q=quad[(j+1)%4];return sum+p.x*q.y-q.x*p.y;},0);if(area<0)quad.reverse();c.moveTo(quad[0].x,quad[0].y);for(const p of quad.slice(1))c.lineTo(p.x,p.y);c.closePath();}}c.clip();c.fillStyle='#5b665a';c.fillRect(0,0,W,H);
 if(im?.naturalWidth){const pattern=c.createPattern(im,'repeat');if(pattern){pattern.setTransform({a:.3*zoom,b:0,c:0,d:.3*zoom,e:ox,f:oy});c.fillStyle=pattern;c.fillRect(0,0,W,H);}}
 // World-anchored shading stays continuous across small cache patches and
 // does not change colour whenever the camera prepares a replacement buffer.
 const shade=c.createLinearGradient(0,oy-300*zoom,0,oy+1800*zoom);shade.addColorStop(0,'#1b302b18');shade.addColorStop(.55,'#21372e33');shade.addColorStop(1,'#a4c4c187');c.fillStyle=shade;c.fillRect(0,0,W,H);
 // A soil shelf and intermittent moss roots join meadow to hanging rock.
 // This runs inside the ground cache, not for every moving actor/frame.
 for(const loop of loops)for(let i=0;i<loop.length;i++){const v=loop[i],next=loop[(i+1)%loop.length],a=point(v.x,v.y),b=point(next.x,next.y);if(Math.max(a.x,b.x)<-100||Math.min(a.x,b.x)>W+100||Math.max(a.y,b.y)<-260||Math.min(a.y,b.y)>H)continue;
  c.strokeStyle='#414838a8';c.lineWidth=15*zoom;c.beginPath();c.moveTo(a.x,a.y+5*zoom);c.lineTo(b.x,b.y+5*zoom);c.stroke();
  for(let root=0;root<3;root++){const t=(root+.25)/3,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,length=(18+(i*19+root*13)%36)*zoom;c.strokeStyle=root%2?'#66754d9c':'#405a3b9c';c.lineWidth=(2+root%2)*zoom;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-5*zoom,y+length*.5,x+(root-1)*8*zoom,y+length);c.stroke();}
 }
 c.restore();
}
export function exposedCliffs(tiles,land,point,zoom){
 const faces=[];
 for(const {x,y} of tiles){
  for(const side of [0,1]){
   if(side===0?land(x+1,y):land(x,y+1))continue;
   const aa=side===0?{x:x+.5,y:y-.5}:{x:x+.5,y:y+.5},bb=side===0?{x:x+.5,y:y+.5}:{x:x-.5,y:y+.5},a=point(aa.x,aa.y),b=point(bb.x,bb.y);
   // Adjacent faces share their lower endpoints: no repeated saw-tooth tips.
   faces.push({a,b,bottomA:{x:a.x,y:a.y+thickness(aa.x,aa.y)*zoom},bottomB:{x:b.x,y:b.y+thickness(bb.x,bb.y)*zoom},side,x,y});
  }
 }return faces;
}
function facePath(c,f){c.moveTo(f.a.x,f.a.y);c.lineTo(f.b.x,f.b.y);c.lineTo(f.bottomB.x,f.bottomB.y);c.lineTo(f.bottomA.x,f.bottomA.y);c.closePath();}
export function drawSkyDistance(c,im,W,H,time,reduced,camera){
 c.save();
 const positions=[[.08,.49,220,.7],[.8,.18,145,.42],[.95,.68,300,.78],[.28,.81,180,.5]];
 if(im?.naturalWidth)for(let i=0;i<positions.length;i++){
  const [nx,ny,width,alpha]=positions[i],w=width*Math.max(.72,Math.min(1.15,W/1100)),h=w*im.naturalHeight/im.naturalWidth,x=nx*W-Math.sin(camera.x*.018+i)*20,y=ny*H-Math.cos(camera.y*.018+i)*12;
  c.save();c.globalAlpha=alpha;c.translate(x,y);c.scale(i%2?-1:1,1);c.drawImage(sceneryCell(im,{x:0,y:0,w:im.naturalWidth,h:im.naturalHeight},w),-w/2,-h*.32,w,h);c.restore();
 }
 // Thin drifting mist passes below the playable ground, never over actors.
 for(let i=0;i<5;i++){const x=((i*307+(reduced?0:time*1.8))%(W+480))-240,y=H*(.4+(i%3)*.19),g=c.createRadialGradient(x,y,8,x,y,240);g.addColorStop(0,SKY_ATMOSPHERE.mistCenter);g.addColorStop(1,SKY_ATMOSPHERE.mistEdge);c.fillStyle=g;c.save();c.translate(x,y);c.scale(1,.22);c.beginPath();c.arc(0,0,240,0,Math.PI*2);c.fill();c.restore();}c.restore();
}
export function drawIslandCliffs(c,im,faces,W,H,zoom,ox,oy){
 if(!faces.length)return;c.save();c.beginPath();for(const f of faces)facePath(c,f);c.clip();
 c.fillStyle='#647466';c.fillRect(0,0,W,H);
 if(im?.naturalWidth){const texture=c.createPattern(im,'repeat');if(texture){texture.setTransform({a:.3*zoom,b:0,c:0,d:.3*zoom,e:ox,f:oy});c.fillStyle=texture;c.fillRect(0,0,W,H);}}
 for(const f of faces){const g=c.createLinearGradient(0,f.a.y,0,f.bottomA.y);g.addColorStop(0,f.side?'#21342418':'#172b3438');g.addColorStop(.32,'#1b293427');g.addColorStop(1,'#547e8bac');c.beginPath();facePath(c,f);c.fillStyle=g;c.fill();}
 c.restore();
}
export function drawIslandRim(c,faces,zoom){
 c.save();c.lineCap='round';
 for(const f of faces){c.strokeStyle='#514f39';c.lineWidth=5*zoom;c.beginPath();c.moveTo(f.a.x,f.a.y+2*zoom);c.lineTo(f.b.x,f.b.y+2*zoom);c.stroke();
  c.strokeStyle='#879964';c.lineWidth=3*zoom;c.beginPath();c.moveTo(f.a.x,f.a.y);c.lineTo(f.b.x,f.b.y);c.stroke();
  for(let j=0;j<5;j++){const t=(j+.35)/5,x=f.a.x+(f.b.x-f.a.x)*t,y=f.a.y+(f.b.y-f.a.y)*t;c.strokeStyle=j%2?'#748a55':'#a7b581';c.lineWidth=1.2*zoom;c.beginPath();c.moveTo(x,y+2*zoom);c.quadraticCurveTo(x+2*zoom,y-1*zoom,x+(j%2?3:-2)*zoom,y-4*zoom);c.stroke();}
 }c.restore();
}
export function drawCaveEntrance(c,im,p,zoom,time){
 if(!im?.naturalWidth)return false;c.save();const w=152*zoom,h=w*im.naturalHeight/im.naturalWidth;c.drawImage(sceneryCell(im,{x:0,y:0,w:im.naturalWidth,h:im.naturalHeight},w),p.x-w/2,p.y-h+15*zoom,w,h);
 const g=c.createRadialGradient(p.x-20*zoom,p.y-25*zoom,1,p.x-20*zoom,p.y-25*zoom,(24+Math.sin(time*2)*.8)*zoom);g.addColorStop(0,'#edb45924');g.addColorStop(1,'#edb45900');c.fillStyle=g;c.beginPath();c.ellipse(p.x-20*zoom,p.y-25*zoom,27*zoom,22*zoom,0,0,Math.PI*2);c.fill();c.restore();return true;
}
