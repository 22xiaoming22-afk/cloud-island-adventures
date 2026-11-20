import {adventureArtwork} from './decodedArtwork.mjs';
import {projectedVisible} from './viewCulling.mjs';
import {blocked as worldBlocked,collisionSnapshot,waterAt} from '../world.mjs';
import {starterFriendVisible} from './starterFriends.mjs';
import {creatureFrameBank,drawCreatureFrame,prepareCreatureFrames} from './creatureFrameIsolation.mjs';

// Written quest sites stay fixed; meadow friends leave the homeward lane clear.
const offsets={bridge:[-.85,-.25],garden:[.6,-.7],cub:[-1,.45],water:[-.85,.3],shade:[-.6,-.3],home:[1,-.5]};
// Hydrated checkpoints are new objects, but not new characters or new sessions.
const sceneOwners=new WeakMap();
export function registerNpcScene(state,session){sceneOwners.set(state,session);}
export function islandTaskNpcPosition(place){const[dx,dy]=offsets[place.id]||[.6,-.7];return{x:place.x+dx,y:place.y+dy};}
export const islandTaskNpcArt=friend=>friend.mapImage?{url:friend.mapImage,sheet:false}:friend.sheet?{url:friend.sheet,sheet:true}:{url:friend.image,sheet:false};

// Read a small alpha sample once, then cache a high-quality small cutout.
// Opaque story portraits are deliberately not accepted as map character art.
function registerNpcCell(image,sheet,frame,makeCanvas){
 if(!image?.naturalWidth||!image?.naturalHeight)return null;
 const source={x:sheet?(frame%2)*image.naturalWidth/2:0,y:sheet?Math.floor(frame/2)*image.naturalHeight/2:0,w:image.naturalWidth/(sheet?2:1),h:image.naturalHeight/(sheet?2:1)},sample=makeCanvas(),ratio=Math.min(1,192/Math.max(source.w,source.h));
 sample.width=Math.max(1,Math.round(source.w*ratio));sample.height=Math.max(1,Math.round(source.h*ratio));const context=sample.getContext('2d');if(!context)return null;
 context.drawImage(image,source.x,source.y,source.w,source.h,0,0,sample.width,sample.height);
 let pixels;try{pixels=context.getImageData(0,0,sample.width,sample.height).data;}catch{return null;}
 let left=sample.width,right=-1,top=sample.height,bottom=-1,clear=0;
 for(let y=0;y<sample.height;y++)for(let x=0;x<sample.width;x++){const alpha=pixels[(y*sample.width+x)*4+3];if(alpha<40)clear++;if(alpha<=60)continue;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
 if(right<left||bottom<top||clear<sample.width*sample.height*.01)return null;
 return{source,rect:{x:left*source.w/sample.width,y:top*source.h/sample.height,w:(right-left+1)*source.w/sample.width,h:(bottom-top+1)*source.h/sample.height}};
}
// Cache all real poses once with a common crop and scale. No body distortion.
export function registerIslandTaskNpcArt(image,sheet=false,makeCanvas=()=>document.createElement('canvas')){
 const bank=sheet&&typeof document!=='undefined'?creatureFrameBank(image):null;
 if(bank&&bank.width===image.naturalWidth&&bank.height===image.naturalHeight){
  const sw=bank.width/bank.columns,sh=bank.height/bank.rows,left=Math.min(...bank.frames.map((f,i)=>f.x-i%bank.columns*sw)),top=Math.min(...bank.frames.map((f,i)=>f.y-Math.floor(i/bank.columns)*sh)),right=Math.max(...bank.frames.map((f,i)=>f.x+f.w-i%bank.columns*sw)),bottom=Math.max(...bank.frames.map((f,i)=>f.y+f.h-Math.floor(i/bank.columns)*sh)),rect={x:left,y:top,w:right-left,h:bottom-top},scale=Math.min(1,192/Math.max(rect.w,rect.h));
  const frames=bank.frames.map((_,frame)=>{const layer=makeCanvas();layer.width=Math.ceil(rect.w*scale);layer.height=Math.ceil(rect.h*scale);const c=layer.getContext('2d');if(!c)return null;drawCreatureFrame(c,image,frame,{x:frame%bank.columns*sw,y:Math.floor(frame/bank.columns)*sh,w:sw,h:sh},{x:-rect.x*scale,y:-rect.y*scale,w:sw*scale,h:sh*scale});return layer;});
  if(frames.every(Boolean))return{layer:frames[0],frames,rect,width:frames[0].width,height:frames[0].height};
 }
 const cells=Array.from({length:sheet?4:1},(_,frame)=>registerNpcCell(image,sheet,frame,makeCanvas));if(!cells[0])return null;
 const valid=cells.filter(Boolean),left=Math.min(...valid.map(cell=>cell.rect.x)),top=Math.min(...valid.map(cell=>cell.rect.y)),right=Math.max(...valid.map(cell=>cell.rect.x+cell.rect.w)),bottom=Math.max(...valid.map(cell=>cell.rect.y+cell.rect.h)),rect={x:left,y:top,w:right-left,h:bottom-top},fit=Math.min(1,192/Math.max(rect.w,rect.h));
 const frames=cells.map(cell=>{if(!cell)return null;const layer=makeCanvas();layer.width=Math.max(1,Math.ceil(rect.w*fit));layer.height=Math.max(1,Math.ceil(rect.h*fit));const drawing=layer.getContext('2d');if(!drawing)return null;drawing.drawImage(image,cell.source.x+rect.x,cell.source.y+rect.y,rect.w,rect.h,0,0,layer.width,layer.height);return layer;});
 if(!frames[0])return null;return{layer:frames[0],frames:frames.map(frame=>frame||frames[0]),rect,width:frames[0].width,height:frames[0].height};
}

export function createIslandTaskNpcView(friendFor,{load=url=>adventureArtwork.load(url,1),get=url=>adventureArtwork.get(url),makeCanvas=()=>document.createElement('canvas'),reduced}={}){
 const preference=reduced?null:typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null,reduceMotion=reduced||(()=>preference?.matches??true);
 const requests=new Map(),registrations=new WeakMap(),wanderers=new Map();let owner=null,ownerSlot='',held=null,collisionState=null,cachedSolid=null;
 function art(friend,request=true){const spec=islandTaskNpcArt(friend);if(!spec.url?.startsWith('/assets/cultivation/'))return null;const pending=requests.get(spec.url);let image=pending?.image||(!pending?.pending?get(spec.url):null);
  if(!image&&request){let record=pending;if(!record){record={image:null,pending:false,retryAt:0};requests.set(spec.url,record);}if(!record.pending&&Date.now()>=record.retryAt){record.pending=true;void load(spec.url).then(async value=>{if(value){await prepareCreatureFrames([value]);registrations.set(value,registerIslandTaskNpcArt(value,spec.sheet,makeCanvas));}record.image=value;record.pending=false;}).catch(()=>{record.pending=false;record.retryAt=Date.now()+3000;});}}
  if(!image)return null;let registration=registrations.get(image);if(registration===undefined){registration=registerIslandTaskNpcArt(image,spec.sheet,makeCanvas);registrations.set(image,registration);}return registration;
 }
 const dimensions=(art,z)=>{const ratio=Math.min(84/art.height,108/art.width)*z;return{width:art.width*ratio,height:art.height*ratio};};
 function position(place){const npc=wanderers.get(place.id);return npc?{x:npc.x,y:npc.y}:islandTaskNpcPosition(place);}
 const seedFor=id=>[...id].reduce((sum,ch)=>sum+ch.charCodeAt(0),0);
 function step(dt,state,blocked,places,{enabled=true,holdPlace=null}={}){
  held=holdPlace;
  const slot=String(state?.backpack?.slot||''),nextOwner=sceneOwners.get(state)||state;
  if((sceneOwners.get(owner)||owner)!==nextOwner||ownerSlot!==slot)wanderers.clear();
  owner=state;ownerSlot=slot;
  // Online checkpoints are replaced rather than edited. Share their collision
  // index across display frames; local construction still invalidates on each tick.
  const cacheable=sceneOwners.has(state)&&blocked===worldBlocked;
  let snapshot=cacheable&&collisionState===state?cachedSolid:null;const solid=(x,y)=>{snapshot??=blocked===worldBlocked?collisionSnapshot(state.fortifications?state:{...state,fortifications:{openGates:[],reinforced:[],beacons:[]}}):(cx,cy)=>blocked(state,cx,cy);if(cacheable){collisionState=state;cachedSolid=snapshot;}return snapshot(x,y);};
  function clear(x,y){
   // Shorelines are not square cells. Roofs and open home doors are not NPC
   // strolling space, even when a player route can pass through them.
   if(waterAt(x,y))return false;
   for(const[dx,dy]of [[0,0],[-.14,0],[.14,0],[0,-.14],[0,.14]]){const cx=Math.round(x+dx),cy=Math.round(y+dy),tile=state.tiles?.get(`${cx},${cy}`);if(solid(cx,cy)||tile?.roof||tile?.gate||tile?.wall!==undefined)return false;}
   return true;
  }
  function occupied(x,y,npc){return [state.hero,state.fox,...wanderers.values()].some(other=>other&&other!==npc&&Math.hypot(x-other.x,y-other.y)<.8&&Math.hypot(x-other.x,y-other.y)<=Math.hypot(npc.x-other.x,npc.y-other.y)+1e-6);}
  function pathClear(from,to){const distance=Math.hypot(to.x-from.x,to.y-from.y),samples=Math.max(1,Math.ceil(distance/.12));for(let i=1;i<=samples;i++)if(!clear(from.x+(to.x-from.x)*i/samples,from.y+(to.y-from.y)*i/samples))return false;return true;}
  // Only the update loop initializes or advances transient locations.
  for(const place of places){if(!friendFor(place.id)||wanderers.has(place.id))continue;const anchor=islandTaskNpcPosition(place),seed=seedFor(place.id);let at=anchor;
   if(!clear(at.x,at.y)){const candidates=[];for(let dx=-1;dx<=1;dx+=.25)for(let dy=-1;dy<=1;dy+=.25){const p={x:anchor.x+dx,y:anchor.y+dy};if(Math.hypot(p.x-place.x,p.y-place.y)>1.65||!clear(p.x,p.y))continue;candidates.push({...p,d:dx*dx+dy*dy});}candidates.sort((a,b)=>a.d-b.d);if(candidates.length)at=candidates[0];}
   wanderers.set(place.id,{x:at.x,y:at.y,anchor:{x:at.x,y:at.y},seed,next:seed%8,wait:.35+(seed%7)*.12,goal:null,moving:false,facing:1,walkTime:0,idleTime:0});
  }
  if(!enabled||!Number.isFinite(dt)||dt<=0){for(const npc of wanderers.values())npc.moving=false;return;}
  const elapsed=Math.min(dt,.1)*(reduceMotion()?.75:1);
  for(const place of places){const npc=wanderers.get(place.id);if(!npc)continue;npc.moving=false;
   npc.idleTime+=elapsed;if(place.id===holdPlace)continue;
   if(!clear(npc.x,npc.y)){
    // A house or tree can occupy yesterday's patrol tile. Resume from the
    // nearest safe patch by the same quest site instead of staying in the wall.
    npc.goal=null;npc.wait-=elapsed;if(npc.wait>0)continue;npc.wait=.7;
    let best=null,bestD=Infinity;
    for(let dx=-2;dx<=2;dx+=.5)for(let dy=-2;dy<=2;dy+=.5){const x=place.x+dx,y=place.y+dy,d=Math.hypot(x-npc.x,y-npc.y);if(d>=bestD||Math.hypot(dx,dy)>2.2||!clear(x,y)||occupied(x,y,npc))continue;best={x,y};bestD=d;}
    if(best){Object.assign(npc,best);npc.anchor=best;}continue;
   }
   if(!npc.goal){npc.wait=Math.max(0,npc.wait-elapsed);if(npc.wait>0)continue;
    // Meadow friends use parallel diagonal lanes to keep their separation.
    const patrol=place.id==='home'||place.id==='cub'?[[1,-.65],[-1,.65],[.65,.85],[-.65,-.85],[.7,0],[-.7,0],[0,.7],[0,-.7],[.35,0],[-.35,0],[0,.35],[0,-.35]]:[[.9,0],[.65,.65],[0,.9],[-.65,.65],[-.9,0],[-.65,-.65],[0,-.9],[.65,-.65],[.35,0],[-.35,0],[0,.35],[0,-.35]];
    for(let attempt=0;attempt<patrol.length;attempt++){const[dx,dy]=patrol[npc.next++%patrol.length],goal={x:npc.anchor.x+dx,y:npc.anchor.y+dy};if(Math.hypot(goal.x-place.x,goal.y-place.y)>(place.id==='cub'||place.id==='home'?2.2:1.7)||Math.hypot(goal.x-npc.x,goal.y-npc.y)<.15||occupied(goal.x,goal.y,npc)||!pathClear(npc,goal))continue;npc.goal=goal;break;}
    if(!npc.goal){npc.wait=.8;continue;}
   }
   const dx=npc.goal.x-npc.x,dy=npc.goal.y-npc.y,distance=Math.hypot(dx,dy),amount=Math.min(distance,elapsed*(.72+(npc.seed%3)*.05)),at=distance?{x:npc.x+dx/distance*amount,y:npc.y+dy/distance*amount}:npc.goal;
   if(occupied(at.x,at.y,npc)||!pathClear(npc,at)){npc.goal=null;npc.wait=.6;continue;}
   npc.x=at.x;npc.y=at.y;npc.moving=amount>.0001;npc.walkTime+=elapsed;if(Math.abs(dx-dy)>.03)npc.facing=dx-dy>0?-1:1;
   if(distance<=amount+.001){npc.goal=null;npc.wait=.9+(npc.seed%5)*.17;}
  }
 }
 function actors(c,project,z,places,status=()=> 'waiting'){
  const width=c.canvas.clientWidth||c.canvas.width/z,height=c.canvas.clientHeight||c.canvas.height/z,result=[];
  for(const place of places){const friend=friendFor(place.id);if(!friend||!starterFriendVisible(owner,place.id,held))continue;const at=position(place),p=project(at.x,at.y);if(!projectedVisible(p,width,height,z,{left:90,right:90,above:115,below:45}))continue;
   const motion=wanderers.get(place.id),metadata={id:friend.id,name:friend.name,place:place.id,...at,moving:!!motion?.moving,ready:false,painted:false,screen:{x:p.x,y:p.y},width:0,height:0};
   art(friend);result.push({depth:at.x+at.y,npc:metadata,draw(){const asset=art(friend);if(!asset)return;const size=dimensions(asset,z),state=status(place),badge=state==='ready'||state==='done'?'✓':state==='offer'||state==='talk'?'!':'',frame=motion?.moving?Math.floor(motion.walkTime/(reduceMotion()?.32:.18))%asset.frames.length:(asset.frames[friend.idleFrame] ? friend.idleFrame : 0);metadata.frame=frame;metadata.ready=true;metadata.width=size.width;metadata.height=size.height;
    c.save();c.fillStyle='#173f3538';c.beginPath();c.ellipse(p.x,p.y+3*z,Math.min(24*z,size.width*.3),7*z,0,0,Math.PI*2);c.fill();c.save();c.translate(p.x,p.y);c.scale(motion?.facing||1,1);if(motion&&!motion.moving&&!reduceMotion())c.rotate(.018*Math.sin(motion.idleTime*2+motion.seed));c.drawImage(asset.frames[frame],-size.width/2,-size.height,size.width,size.height);c.restore();
    if(badge){const bx=p.x+Math.min(28*z,size.width*.33),by=p.y-size.height*.83;c.fillStyle='#725c2d';c.strokeStyle='#f5d686';c.lineWidth=1.5*z;c.beginPath();c.arc(bx,by,8*z,0,Math.PI*2);c.fill();c.stroke();c.fillStyle='#fff1ba';c.font=`700 ${12*z}px Inter, Noto Sans TC, sans-serif`;c.fillText(badge,bx,by+4*z);}c.restore();metadata.painted=true;
   },drawName(){if(!metadata.painted||p.x<8||p.x>width-8)return;c.save();const labelScale=Math.max(1,Math.min(1.5,z));c.font=`700 ${18*labelScale}px Inter, Noto Sans TC, sans-serif`;const label=friend.name,labelWidth=c.measureText(label).width+22*labelScale;const labelX=Math.max(labelWidth/2+6,Math.min(width-labelWidth/2-6,p.x));c.fillStyle='#191b20f5';c.strokeStyle='#90c9ed';c.lineWidth=1.5;c.beginPath();c.roundRect(labelX-labelWidth/2,p.y+9*z,labelWidth,32*labelScale,10*labelScale);c.fill();c.stroke();c.textAlign='center';c.fillStyle='#f3faff';c.fillText(label,labelX,p.y+9*z+22*labelScale);c.restore();}});
  }
  return result;
 }
 function hit(mx,my,project,z,places){let picked=null,best=-Infinity;for(const place of places){const friend=friendFor(place.id);if(!friend||!starterFriendVisible(owner,place.id,held))continue;const at=position(place),p=project(at.x,at.y);if(Math.abs(mx-p.x)>62*z||my<p.y-92*z||my>p.y+28*z)continue;const asset=art(friend,false);if(!asset)continue;const size=dimensions(asset,z);if(mx<p.x-size.width/2-8*z||mx>p.x+size.width/2+8*z||my<p.y-size.height-8*z||my>p.y+28*z)continue;const depth=at.x+at.y;if(depth>best){best=depth;picked={kind:'task-npc',label:friend.name+' · '+place.name,size:84,x:at.x,y:at.y,place,friend};}}return picked;}
 return{actors,hit,position,step};
}
