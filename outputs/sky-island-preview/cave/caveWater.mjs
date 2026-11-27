// Merge the actual collision cells into continuous shores. No new walkable area.
export function waterContours(cells){
 const edges=new Map(),key=p=>p.join(',');
 for(const {x,y}of cells){const p=[[x-.5,y-.5],[x+.5,y-.5],[x+.5,y+.5],[x-.5,y+.5]];
  for(let i=0;i<4;i++){const a=p[i],b=p[(i+1)%4],reverse=key(b)+'>'+key(a);if(edges.has(reverse))edges.delete(reverse);else edges.set(key(a)+'>'+key(b),{a,b});}
 }
 const loops=[];while(edges.size){const [id,first]=edges.entries().next().value;edges.delete(id);const loop=[first.a];let end=first.b;
  while(key(end)!==key(first.a)){loop.push(end);const next=[...edges].find(([,edge])=>key(edge.a)===key(end));if(!next)break;edges.delete(next[0]);end=next[1].b;}loops.push(loop);
 }return loops;
}
function shore(c,points){
 c.beginPath();for(const p of points){if(p.length<3)continue;const last=p.at(-1);c.moveTo((last.x+p[0].x)/2,(last.y+p[0].y)/2);
  for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];c.quadraticCurveTo(a.x,a.y,(a.x+b.x)/2,(a.y+b.y)/2);}c.closePath();}
}
export function createCaveWater(cells){
 const loops=waterContours(cells),center=cells.length?{x:cells.reduce((n,p)=>n+p.x,0)/cells.length,y:cells.reduce((n,p)=>n+p.y,0)/cells.length}:null;
 // The shore is authored in tile coordinates. Smooth it once, not while walking.
 const shores=loops.map(loop=>{
  const cx=loop.reduce((n,v)=>n+v[0],0)/loop.length,cy=loop.reduce((n,v)=>n+v[1],0)/loop.length;
  return loop.flatMap(([x,y],i)=>{const next=loop[(i+1)%loop.length];return [0,.5].map(t=>{const px=x+(next[0]-x)*t,py=y+(next[1]-y)*t,inset=.035+.085*(.5+.5*Math.sin(px*19.7+py*13.1));return [px+(cx-px)*inset,py+(cy-py)*inset];});});
 });
 return {draw(c,point,scale,time,visible=()=>true){
  if(!center||!cells.some(visible))return;
  const outlines=shores.map(loop=>loop.map(([x,y])=>point(x,y))),p=point(center.x,center.y),flat=outlines.flat();
  const minX=Math.min(...flat.map(p=>p.x)),maxX=Math.max(...flat.map(p=>p.x)),minY=Math.min(...flat.map(p=>p.y)),maxY=Math.max(...flat.map(p=>p.y));
  c.save();c.lineJoin='round';shore(c,outlines);c.fillStyle='#111e22';c.fill();
  c.strokeStyle='#101a1d99';c.lineWidth=10*scale;c.stroke();c.strokeStyle='#454d43aa';c.lineWidth=5*scale;c.stroke();
  shore(c,outlines);c.clip();const depth=c.createRadialGradient(p.x,p.y,3*scale,p.x,p.y,Math.max(maxX-minX,maxY-minY)*.55);
  depth.addColorStop(0,'#102c3b');depth.addColorStop(.55,'#194854');depth.addColorStop(.85,'#396b6b');depth.addColorStop(1,'#6b8980');c.fillStyle=depth;c.fillRect(minX,minY,maxX-minX,maxY-minY);
  // Small submerged stones, not floating geometric tiles.
  for(let i=0;i<cells.length*3;i++){const a=i*2.399,r=.35+(i%5)*.1,x=p.x+Math.cos(a)*(maxX-minX)*.42*r,y=p.y+Math.sin(a)*(maxY-minY)*.4*r;c.fillStyle=i%2?'#77978b22':'#082b3544';c.beginPath();c.ellipse(x,y,(3+i%4)*scale,(1.3+i%3)*scale,.2,0,Math.PI*2);c.fill();}
  const light=c.createLinearGradient(minX,minY,maxX,maxY);light.addColorStop(0,'#a1c7bb25');light.addColorStop(.45,'#75b5b20a');light.addColorStop(1,'#071a2c30');c.fillStyle=light;c.fillRect(minX,minY,maxX-minX,maxY-minY);
  // Bounded, slow ripples use game time, so pausing freezes the water too.
  for(let i=0;i<5;i++){const phase=(time*.16+i*.21)%1,x=p.x+Math.sin(i*2.4)*(maxX-minX)*.24,y=p.y+Math.cos(i*1.8)*(maxY-minY)*.2;c.strokeStyle=`rgba(160,205,197,${.12*Math.sin(phase*Math.PI)})`;c.lineWidth=.8*scale;c.beginPath();c.ellipse(x,y,(8+phase*19)*scale,(2+phase*5)*scale,0,.2,Math.PI*1.8);c.stroke();}
  shore(c,outlines);c.strokeStyle='#9ab9aa22';c.lineWidth=1.2*scale;c.stroke();c.restore();
 },contours:loops};
}
