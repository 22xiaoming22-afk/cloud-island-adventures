import {woodenFlightHeadFit} from './flightWoodenHead.mjs';
import robesBoy from './flightIdentityFits1.mjs';
import robesGirl from './flightIdentityFits2.mjs';
import armorBoy from './flightIdentityFits3.mjs';
import armorGirl from './flightIdentityFits4.mjs';
import paddleLifts from './flightPaddleHeadFits.mjs';
import {flightNeckContact,flightNeckPins} from './flightNeckFit.mjs';

const density=239.5,foot=Object.freeze({x:181,y:300});
const profileFits={ 'cloud-robes-boy':robesBoy,'cloud-robes-girl':robesGirl,'water-armor-boy':armorBoy,'water-armor-girl':armorGirl };
const plate=(x,y,edge)=>({neck:[x,y],edge});
// Cel-local hair streaks outside the main head cutout on the overhead pose.
// These boxes sit in transparent space or above the collar, away from cuffs.
const overheadDust={
 'cloud-robes-boy':{left:[[146,11,36,16],[172,101,59,18]],right:[[43,11,47,18],[53,103,49,13]]},
 'cloud-robes-girl':{left:[[196,126,44,12]],right:[[94,126,37,13],[125,125,17,12]]},
 'water-armor-boy':{back:[[98,13,34,16]],left:[[109,9,57,23]],right:[[17,105,60,30]]},
 'water-armor-girl':{front:[[129,14,49,14]],back:[[112,16,47,15]],left:[[174,128,46,16]],right:[[17,122,75,21]]},
};
// Crops of the actual idle rider, in a common registration plane. No hand
// item or part of the shoulder armor should be inside these masks.
const idle={
 'cloud-robes-girl':{
  front:plate(184,151,[125,40,242,40,242,119,232,120,233,135,226,142,211,146,198,147,193,153,176,154,172,148,144,147,127,137]),
  back:plate(181,149,[125,40,231,40,226,118,222,122,220,131,215,138,205,143,192,145,188,151,171,151,166,145,151,144,131,138]),
  left:plate(174,150,[122,40,237,40,231,133,216,142,208,145,182,149,180,152,162,152,160,145,146,145,131,138]),
  right:plate(189,150,[126,40,237,40,234,134,219,143,202,145,199,151,181,152,179,145,155,145,140,139]),
 },
 'water-armor-boy':{
  front:plate(195,146,[143,40,248,40,245,112,232,119,230,133,219,140,209,145,203,149,183,149,171,141,155,132,144,120]),
  back:plate(164,144,[112,40,214,40,210,124,200,134,185,141,174,146,151,146,141,141,125,133,113,120]),
  left:plate(170,145,[124,40,236,40,231,126,213,136,197,144,186,145,176,148,159,148,152,144,141,141,133,129]),
  right:plate(191,145,[125,40,237,40,228,128,220,141,210,144,202,148,186,148,179,144,167,142,153,136,137,124]),
 },
 'water-armor-girl':{
  front:plate(195,146,[141,40,248,40,245,111,232,118,232,132,225,137,217,141,205,144,202,149,184,149,181,144,169,141,154,138,143,127]),
  back:plate(164,144,[110,40,216,40,213,120,205,131,197,138,181,143,174,146,154,146,144,142,130,138,114,130]),
  left:plate(170,145,[119,40,228,40,225,124,214,136,200,141,185,144,174,149,160,148,156,144,143,141,129,134]),
  right:plate(191,145,[131,40,243,40,241,124,232,137,218,142,205,144,201,149,185,149,181,144,166,143,151,137,137,127]),
 },
};
function idlePlate(key,facing){
 return key==='cloud-robes-boy'?woodenFlightHeadFit(key,'practice',facing,0)?.source:idle[key]?.[facing];
}

export function flightIdentityFit(pose,facing){
 const {key,body,cell,frame,mirror}=pose,[x,y]=cell;
 const source=idlePlate(key,facing);
 if(!source)return null;
 const name=body.image.split('/').at(-1).replace(/\.webp$/,'');
 const sword= name==='cloud-robes-boy-sword';
 const previous=sword?woodenFlightHeadFit(key,'practice',facing,frame):null;
 const fitted=(frame===1&&name.endsWith('-paddle')?paddleLifts[key]?.[facing]:null)??profileFits[key]?.[name]?.[x+':'+y];
 if(!previous&&!fitted)return null;
 const [neckX,neckY,edge]=previous?[...previous.neck,previous.edge]:fitted;
 return {key,facing,source,edge,neck:[neckX,neckY],densityRatio:body.density/density,mirror,raised:frame===1&&name.endsWith('-paddle')};
}

const heads=new Map(),bodies=new WeakMap(),joins=new WeakMap();
function context(width,height){
 const layer=document.createElement('canvas');layer.width=width;layer.height=height;
 return layer.getContext('2d');
}
function trace(brush,edge){
 brush.beginPath();brush.moveTo(edge[0],edge[1]);
 for(let i=2;i<edge.length;i+=2)brush.lineTo(edge[i],edge[i+1]);
 brush.closePath();
}
// A few overhead paddle paintings leave detached slivers of the old hair
// outside the traced head. Keep every substantial painted piece (including
// the hands), but clear the isolated flecks once when caching the cel.
function clearDetachedFlecks(brush){
 const {width:w,height:h}=brush.canvas;
 const bitmap=brush.getImageData(0,0,w,h),pixels=bitmap.data;
 const visited=new Uint8Array(w*h),queue=new Int32Array(w*h);
 let cleared=false;
 for(let index=0;index<visited.length;index++){
  if(visited[index]||!pixels[index*4+3])continue;
  let count=1,solid=0;
  visited[index]=1;queue[0]=index;
  for(let i=0;i<count;i++){
   const p=queue[i],x=p%w,y=(p-x)/w;
   if(pixels[p*4+3]>=100)solid++;
   for(let cy=Math.max(0,y-1);cy<=Math.min(h-1,y+1);cy++)for(let cx=Math.max(0,x-1);cx<=Math.min(w-1,x+1);cx++){
    const next=cy*w+cx;
    if(!visited[next]&&pixels[next*4+3]){visited[next]=1;queue[count++]=next;}
   }
  }
  if(solid<=36){
   cleared=true;
   for(let i=0;i<count;i++)pixels[queue[i]*4+3]=0;
  }
 }
 if(cleared)brush.putImageData(bitmap,0,0);
}
function skinOrHair(r,g,b){return r-g>=12&&r-b>=12&&g-b<1.65*(r-g)+6;}
// The source pose includes its own V collar. Keep original skin and hair,
// but insert only the attack cel's collar at the seam (not two collars).
function trimIdleCollar(brush,[x,y]){
 const left=x-59,top=y-17,pixels=brush.getImageData(left,top,118,26),rgba=pixels.data;
 for(let off=0;off<rgba.length;off+=4){
  const row=Math.floor(off/(118*4)),col=off/4%118;
  if((row>=7||Math.abs(col-59)>26)&&!skinOrHair(rgba[off],rgba[off+1],rgba[off+2]))rgba[off+3]=0;
 }
 brush.putImageData(pixels,left,top);
}
// A clipped rim of the old painted jaw or hair can survive outside the
// head polygon. Remove its narrow floating fringe, not the authored arms.
function trimAttackFringe(brush,fit,hands){
 const [x,y]=fit.neck,{width:w,height:h}=brush.canvas;
 const left=Math.max(0,x-65),right=Math.min(w,x+66),top=Math.max(0,y-32),bottom=Math.min(h,y+15);
 const pixels=brush.getImageData(left,top,right-left,bottom-top),rgba=pixels.data,width=pixels.width,height=pixels.height;
 const offset=(px,py)=>(py*width+px)*4;
 for(let px=0;px<width;px++)for(let from=0;from<height;){
  if(rgba[offset(px,from)+3]<24){from++;continue;}
  let end=from+1;while(end<height&&rgba[offset(px,end)+3]>=24)end++;
  if(end-from<=7&&end+2<height&&rgba[offset(px,end+1)+3]<24&&rgba[offset(px,end+2)+3]<24){
   for(let py=from;py<end;py++){
    const off=offset(px,py);
    if(hands.some(([hx,hy,r])=>Math.hypot(px+left-hx,py+top-hy)<r*2.4))continue;
    if(skinOrHair(rgba[off],rgba[off+1],rgba[off+2]))rgba[off+3]=0;
   }
  }
  from=end;
 }
 brush.putImageData(pixels,left,top);
}
function headPlane(fit,paintIdle){
 const id=fit.key+':'+fit.facing;
 if(heads.has(id))return heads.get(id);
 const brush=context(362,327);
 trace(brush,fit.source.edge);brush.clip();
 if(!paintIdle(brush,foot,density/.94,fit.facing))return null;
 trimIdleCollar(brush,fit.source.neck);
 clearDetachedFlecks(brush);
 const head={canvas:brush.canvas,pins:flightNeckPins(brush.getImageData(0,0,brush.canvas.width,brush.canvas.height),fit.source.neck)};
 heads.set(id,head);return head;
}
function bodyPlane(rider,cell,fit,grip){
 let bank=bodies.get(rider);
 if(!bank){bank=new Map();bodies.set(rider,bank);}
 const [x,y,w,h]=cell,id=x+':'+y;
 if(bank.has(id))return bank.get(id);
 const brush=context(w,h);
 brush.drawImage(rider,x,y,w,h,0,0,w,h);
 // A flute or raised paddle can pass directly in front of the head. Keep
 // the actual authored hands; never knock out a raised fist with the head.
 const [handX,handY,fingers,,secondX,secondY]=grip;
 const r=Math.abs(fingers);
 if(!fit.raised){
  const top=Math.min(...fit.edge.filter((_,i)=>i%2),handY-y-r*1.7,(secondY??handY)-y-r*1.7)-2;
  if(top>0)brush.clearRect(0,0,w,Math.floor(top));
 }
 brush.save();trace(brush,fit.edge);brush.clip();
 brush.beginPath();brush.rect(0,0,w,h);
 const protect=(gx,gy)=>{brush.moveTo(gx-x+r,gy-y);brush.ellipse(gx-x,gy-y,r,r*.83,0,0,Math.PI*2);};
 protect(handX,handY);
 if(secondX!==undefined&&Math.hypot(secondX-handX,secondY-handY)>r*2)protect(secondX,secondY);
 brush.clip('evenodd');
 brush.clearRect(0,0,w,h);brush.restore();
 trimAttackFringe(brush,fit,[[handX-x,handY-y,r],...(secondX===undefined?[]:[[secondX-x,secondY-y,r]])]);
 if(fit.raised){
  for(const rect of overheadDust[fit.key]?.[fit.facing]??[])brush.clearRect(...rect);
  clearDetachedFlecks(brush);
 }
 bank.set(id,brush.canvas);return brush.canvas;
}

export function flightIdentityLayers(pose,rider,facing,paintIdle){
 const fit=flightIdentityFit(pose,facing);
 if(!fit||!paintIdle)return null;
 const head=headPlane(fit,paintIdle);
 if(!head)return null;
 const body=bodyPlane(rider,pose.cell,fit,pose.grip);
 let stitches=joins.get(body);
 if(!stitches){stitches=new Map();joins.set(body,stitches);}
 if(!stitches.has(facing)){
  const pixels=body.getContext('2d').getImageData(0,0,body.width,body.height);
  stitches.set(facing,flightNeckContact(pixels,head.pins,fit));
 }
 const join=stitches.get(facing);
 return {fit:{...fit,neck:join.neck},head:head.canvas,body,contact:join.contact};
}

export function paintFlightIdentity(brush,layers,x,y){
 const {fit,head,body}=layers,{densityRatio:d,source,neck,mirror}=fit;
 brush.drawImage(body,x,y);
 brush.save();
 brush.translate(x+neck[0],y+neck[1]);
 // Only convert between atlas pixel densities. All action frames reuse the
 // exact same idle head at the exact same displayed scale.
 brush.scale(mirror?-d:d,d);
 brush.drawImage(head,-source.neck[0],-source.neck[1]);
 brush.restore();
}
