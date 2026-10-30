// Pick the image that was actually painted, with its crop, facing and transform.
// Alpha is sampled once per decoded image at a small fixed resolution. No full
// screenshot readback, per-frame pixel scans, hitbox constants or save writes.
import {spriteSource} from './spriteSources.mjs';
export function createSpritePicker({makeCanvas=()=>document.createElement('canvas')}={}){
 const masks=new WeakMap(),proxies=new WeakMap();let regions=[],active=null;
 function mask(image){
  if(masks.has(image))return masks.get(image);
  let result=null;const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
  if(w>0&&h>0)try{const canvas=makeCanvas();canvas.width=canvas.height=128;const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0,128,128);result={data:c.getImageData(0,0,128,128).data,w,h};}catch{/* A readable rectangle remains available if local pixel access fails. */}
  masks.set(image,result);return result;
 }
 function context(c){
  if(proxies.has(c))return proxies.get(c);
  const methods=new Map(),proxy=new Proxy(c,{get(target,key){
   if(key==='drawImage')return(...args)=>{
    if(active){let [image]=args;const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
     let sx=0,sy=0,sw=w,sh=h,dx,dy,dw=w,dh=h;
     if(args.length===9)[,sx,sy,sw,sh,dx,dy,dw,dh]=args;
     else if(args.length===5)[,dx,dy,dw,dh]=args;
     else [,dx,dy]=args;
     // Resolve cached/scaled cells back to their one original alpha bank.
     let source;for(let level=0;level<4&&(source=spriteSource(image));level++){
      const iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height;
      sx=source.rect.x+sx/iw*source.rect.w;sy=source.rect.y+sy/ih*source.rect.h;
      sw=sw/iw*source.rect.w;sh=sh/ih*source.rect.h;image=source.image;
     }
     if([sx,sy,sw,sh,dx,dy,dw,dh].every(Number.isFinite)&&sw>0&&sh>0&&dw!==0&&dh!==0){
      const m=target.getTransform(),root=active.root,det=m.a*m.d-m.b*m.c;
      if(Math.abs(det)>1e-9)regions.push({actor:active.actor,m:{a:m.a,b:m.b,c:m.c,d:m.d,e:m.e,f:m.f},root,det,sx,sy,sw,sh,dx,dy,dw,dh,mask:mask(image)});
     }
    }return target.drawImage(...args);
   };
   const value=Reflect.get(target,key,target);if(typeof value!=='function')return value;
   if(!methods.has(key))methods.set(key,value.bind(target));return methods.get(key);
  },set(target,key,value){return Reflect.set(target,key,value,target);}});
  proxies.set(c,proxy);return proxy;
 }
 function contains(r,x,y){
  // The root transform is the canvas CSS-to-backing-store scale at frame start.
  const px=r.root.a*x+r.root.c*y+r.root.e-r.m.e,py=r.root.b*x+r.root.d*y+r.root.f-r.m.f;
  const lx=(r.m.d*px-r.m.c*py)/r.det,ly=(-r.m.b*px+r.m.a*py)/r.det,u=(lx-r.dx)/r.dw,v=(ly-r.dy)/r.dh;
  if(u<0||u>=1||v<0||v>=1)return false;
  if(!r.mask)return true;
  const sx=Math.floor((r.sx+u*r.sw)/r.mask.w*128),sy=Math.floor((r.sy+v*r.sh)/r.mask.h*128);
  return sx>=0&&sx<128&&sy>=0&&sy<128&&r.mask.data[(sy*128+sx)*4+3]>48;
 }
 return{
  clear(){regions=[];},
  prepare(images){for(const image of images)if(image&&(image.naturalWidth||image.width)>0)mask(spriteSource(image)?.image||image);},
  record(actor,c,paint){const previous=active;active={actor,root:c.getTransform()};try{return paint(context(c));}finally{active=previous;}},
  hit(x,y,allow=()=>true,padding=6){for(let i=regions.length-1;i>=0;i--){const r=regions[i];if(!allow(r.actor))continue;for(const [dx,dy]of [[0,0],[-padding,0],[padding,0],[0,-padding],[0,padding]])if(contains(r,x+dx,y+dy))return r.actor;}return null;},
  has(actor){return regions.some(r=>r.actor===actor);},
  stats(){return{regions:regions.length,actors:new Set(regions.map(r=>r.actor)).size};}
 };
}
