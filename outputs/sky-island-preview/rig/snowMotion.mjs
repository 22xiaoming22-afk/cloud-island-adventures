import {drawCreatureFrame,prepareCreatureFrames} from './creatureFrameIsolation.mjs';
// Snow-only authored gait playback. No mesh warps, body stretching or crossfade ghosts.
export const SNOW_WALK_ART=Object.freeze(Object.fromEntries(['snow-puff','ice-crab','snow-bat','ice-wolf','snow-king'].map(id=>[id,`/assets/cultivation/snow-island/${id}-walk-v2.png`])));
const strides={'snow-puff':.95,'ice-crab':.8,'ice-wolf':1.45,'snow-king':1.65};
export function snowMotionFrame(e,time=0){
 if(e.warn>0||e.leap>0)return{bank:'action',frame:3};
 if(e.kind==='snow-bat')return{bank:'walk',frame:Math.floor((Number.isFinite(time)?Math.max(0,time):0)*10)%6};
 if(!e.moving)return{bank:'action',frame:0};
 const distance=Number.isFinite(e.walk)?Math.max(0,e.walk)/9:0;
 return{bank:'walk',frame:Math.floor(distance/(strides[e.kind]||1.2)*6)%6};
}
export function snowCell(frame,width,height,columns,rows){
 const index=Math.max(0,Math.min(columns*rows-1,Math.floor(frame))),column=index%columns,row=Math.floor(index/columns),x=Math.round(column*width/columns),y=Math.round(row*height/rows);
 return{x,y,w:Math.round((column+1)*width/columns)-x,h:Math.round((row+1)*height/rows)-y};
}
export function snowMotionPlacement(e,p,size,time,images,fits){
 let pose=snowMotionFrame(e,time),im=pose.bank==='walk'?images[e.kind+'-walk']:images[e.kind],fit=fits[e.kind]?.[pose.bank];
 if(!im?.naturalWidth&&pose.bank==='walk'){pose={bank:'action',frame:0};im=images[e.kind];fit=fits[e.kind]?.action;}
 if(!im?.naturalWidth||!fit)return false;
 const frame=fit.frames[pose.frame],rect=snowCell(pose.frame,im.naturalWidth,im.naturalHeight,fit.columns,fit.rows),scale=size*.9/fit.height;
 const anchorY=e.kind==='snow-bat'?fit.centerY+fit.height*.45:frame.floor;
 return{pose,im,fit,frame,rect,scale,anchorY,p,flip:e.facing===-1?-1:1};
}
export function snowMotionHit(e,p,size,time,images,fits,tap,padding=8){
 const at=snowMotionPlacement(e,p,size,time,images,fits);if(!at||!(at.scale>0))return false;
 for(const dx of [0,-padding,padding])for(const dy of [0,-padding,padding]){
  const x=(tap.x+dx-p.x)*at.flip/at.scale+at.fit.centerX,y=(tap.y+dy-p.y)/at.scale+at.anchorY;
  if(x<0||y<0||x>=at.rect.w||y>=at.rect.h)continue;
  if(at.frame.mask){const row=parseInt(at.frame.mask[Math.min(31,Math.floor(y/at.rect.h*32))],16)>>>0;if((row>>>(Math.min(31,Math.floor(x/at.rect.w*32))))&1)return true;}
  else{const b=at.frame.bounds;if(x>=b.l&&x<=b.r&&y>=b.t&&y<=b.b)return true;}
 }
 return false;
}
export function pickSnowCreature(enemies,tap,point,size,time,images,fits){
 return enemies.filter(e=>e.hp>0&&snowMotionHit(e,point(e),size(e),time,images,fits,tap)).sort((a,b)=>(b.x+b.y)-(a.x+a.y))[0]||null;
}
export function drawSnowMotion(c,e,p,size,time,images,fits){
 const at=snowMotionPlacement(e,p,size,time,images,fits);if(!at)return false;
 const{im,fit,rect,scale,anchorY}=at;
 c.save();c.translate(p.x,p.y);c.scale(e.facing===-1?-1:1,1);if(e.hitTime>0)c.filter='brightness(1.2)';
 if(!drawCreatureFrame(c,im,at.pose.frame,rect,{x:-fit.centerX*scale,y:-anchorY*scale,w:rect.w*scale,h:rect.h*scale}))c.drawImage(im,rect.x,rect.y,rect.w,rect.h,-fit.centerX*scale,-anchorY*scale,rect.w*scale,rect.h*scale);c.restore();return true;
}
export async function prepareSnowMotion(images,fits){
 const isolated=await prepareCreatureFrames(Object.values(images));
 const layer=document.createElement('canvas');layer.width=280;layer.height=280;const c=layer.getContext('2d');let poses=0;
 for(const kind of Object.keys(SNOW_WALK_ART))for(const bank of ['walk','action'])for(let frame=0;frame<(bank==='walk'?6:4);frame++){
  c.clearRect(0,0,280,280);
  const fit=fits[kind][bank],im=images[kind+(bank==='walk'?'-walk':'')];if(!im)continue;
  const rect=snowCell(frame,im.naturalWidth,im.naturalHeight,fit.columns,fit.rows);
  c.drawImage(im,rect.x,rect.y,rect.w,rect.h,10,10,250,250);poses++;
  await new Promise(resolve=>requestAnimationFrame(resolve));
 }
 layer.width=1;layer.height=1;return{poses,isolatedFrames:isolated.frames};
}
