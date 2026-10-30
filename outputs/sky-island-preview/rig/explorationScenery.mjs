import {ISLAND_TASKS,normalizeIslandTasks,taskWorldDone} from './islandTasks.mjs';
import {adventureArtwork} from './decodedArtwork.mjs';
import {sceneryCell} from './scenerySprites.mjs';
import {drawCreatureFrame,prepareCreatureFrames} from './creatureFrameIsolation.mjs';
export const EXPLORATION_ART={forest:'/assets/cultivation/explore-forest-v1.png',waterfall:'/assets/cultivation/explore-waterfall-v1.png',ruins:'/assets/cultivation/explore-ruins-v1.png',ruinsOpen:'/assets/cultivation/explore-ruins-open-v1.png',pup:'/assets/cultivation/cloud-pup-motion-v1.png'};
const images=Object.fromEntries(Object.keys(EXPLORATION_ART).map(id=>[id,{naturalWidth:0}]));let preparation;
export function prepareExplorationScenery(){if(typeof window==='undefined'||window.document!==document||typeof Image!=='function')return Promise.resolve(images);return preparation||=Promise.all(Object.entries(EXPLORATION_ART).map(async([id,src])=>{try{const image=await adventureArtwork.load(src,4);if(id==='pup')await prepareCreatureFrames([image]);else{const layer=sceneryCell(image,{x:0,y:0,w:image.naturalWidth,h:image.naturalHeight},180);try{layer.getContext('2d').getImageData?.(0,0,1,1);}catch{}}images[id]=image;}catch{/* Keep an existing scene intact if optional art cannot load. */}})).then(()=>images);}
export function createExplorationScenery(getState){
 void prepareExplorationScenery();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 return{
 interaction(mx,my,point,z){for(const t of ISLAND_TASKS.filter(t=>t.art).sort((a,b)=>(b.x+b.y)-(a.x+a.y))){const p=point(t.x,t.y),im=images[t.art],w=(t.art==='waterfall'?320:285)*z,h=im.naturalWidth?w*im.naturalHeight/im.naturalWidth:w;if(Math.abs(mx-p.x)<w*.42&&my>p.y-h*.82&&my<p.y+48*z)return {...t,kind:'entrance',label:'Enter '+t.name,size:160};}return null;},
 actors(c,point,z){const s=getState(),q=normalizeIslandTasks(s.islandTasks),actors=ISLAND_TASKS.filter(t=>t.art).map(t=>({depth:t.x+t.y-1,draw(){
 const p=point(t.x,t.y),done=taskWorldDone(s,t.id)||q.active?.id===t.id&&q.active.phase==='return',im=t.art==='ruins'&&done&&images.ruinsOpen.naturalWidth?images.ruinsOpen:images[t.art];
 if(!im.naturalWidth||p.x<-360*z||p.y<-360*z||p.x>c.canvas.clientWidth+360*z||p.y>c.canvas.clientHeight+360*z)return;
 const width=(t.art==='waterfall'?320:285)*z,height=width*im.naturalHeight/im.naturalWidth,cell=sceneryCell(im,{x:0,y:0,w:im.naturalWidth,h:im.naturalHeight},180);c.drawImage(cell,p.x-width*.5,p.y-height*.86,width,height);
 }}));
 const forest=ISLAND_TASKS.find(t=>t.id==='mist-trail'),following=q.active?.id===forest.id&&['return','ready'].includes(q.active.phase),home=taskWorldDone(s,forest.id),pup=following?{x:s.hero.x-1,y:s.hero.y}:home?forest:forest.checkpoints.at(-1);
 actors.push({depth:pup.x+pup.y,actor:'forest-pup',draw(){const im=images.pup;if(!im.naturalWidth||Math.hypot(s.hero.x-pup.x,s.hero.y-pup.y)>8)return;const p=point(pup.x,pup.y),sw=im.naturalWidth/2,sh=im.naturalHeight/2,h=65*z,w=h*sw/sh;if(!drawCreatureFrame(c,im,0,{x:0,y:0,w:sw,h:sh},{x:p.x-w/2,y:p.y-h*.95,w,h}))c.drawImage(im,0,0,sw,sh,p.x-w/2,p.y-h*.95,w,h);}});
 return actors;},
 draw(c,point,z){const s=getState(),a=normalizeIslandTasks(s.islandTasks).active,time=reduced.matches?0:performance.now()/1000;for(const t of ISLAND_TASKS.filter(t=>t.art)){
 if(Math.hypot(s.hero.x-t.x,s.hero.y-t.y)>10)continue;const p=point(t.x,t.y),done=taskWorldDone(s,t.id)||a?.id===t.id&&a.phase==='return';
 c.save();const labelSize=Math.max(20,Math.min(28,18*z)),padding=14,height=labelSize+16;c.font=`700 ${labelSize}px Inter, Noto Sans TC, sans-serif`;c.textAlign='center';c.textBaseline='middle';const w=c.measureText(t.name).width+padding*2,y=p.y+20*z;c.fillStyle='#202226f5';c.strokeStyle='#bba16b';c.lineWidth=1.5;c.beginPath();c.roundRect(p.x-w/2,y,w,height,12);c.fill();c.stroke();c.fillStyle='#fff5df';c.fillText(t.name,p.x,y+height/2);c.restore();
 if(t.art==='forest'){c.save();for(let i=0;i<3;i++){const x=p.x+(Math.sin(time*.18+i)*24+(i-1)*48)*z,y=p.y-(35+i*19)*z,g=c.createRadialGradient(x,y,1,x,y,60*z);g.addColorStop(0,'#d5e6e015');g.addColorStop(1,'#d5e6e000');c.fillStyle=g;c.fillRect(x-60*z,y-60*z,120*z,120*z);}c.restore();}
 if(t.art==='waterfall'){c.save();for(let i=0;i<6;i++){const x=p.x+Math.sin(i*2.4)*34*z,y=p.y-((i*17+time*13)%92)*z;c.fillStyle='#e9ffff55';c.beginPath();c.ellipse(x,y,2*z,1*z,0,0,Math.PI*2);c.fill();}if(done)for(let i=0;i<7;i++){const x=p.x-65*z+i*8*z,y=p.y-62*z+(i%3)*5*z;c.fillStyle=['#edb2c3','#eed097','#c6dfaa'][i%3];c.beginPath();c.arc(x,y,3*z,0,Math.PI*2);c.fill();}c.restore();}
 if(a?.id!==t.id||a.phase!=='work')continue;const step=a.step||0;for(let i=0;i<=step;i++){const r=point(t.checkpoints[i].x,t.checkpoints[i].y);c.save();c.fillStyle=i<step?'#c4e6ce':'#97cddd';c.strokeStyle='#e5edbd';c.lineWidth=z;c.beginPath();c.ellipse(r.x,r.y,9*z,4*z,0,0,Math.PI*2);c.fill();c.stroke();if(t.art==='ruins'){c.fillStyle='#fdf3c5';c.font=`bold ${13*z}px Inter, Noto Sans TC, sans-serif`;c.textAlign='center';c.fillText(String(i+1),r.x,r.y-6*z);}c.restore();}
 }}
 };
}
