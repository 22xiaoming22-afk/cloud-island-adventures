import {OUTFIT_COMBAT_FITS} from './outfitCombatFits';
import type {Point} from './adventureMotion';
import {drawShoeLayer,fittedShoeCrop} from './shoeLayers';
const shoes=new WeakMap<HTMLImageElement,Map<number,HTMLCanvasElement>>();

export function outfitCombatUrl(id:string){return OUTFIT_COMBAT_FITS[id]?`/assets/room/avatars/outfit-actions-v2/${id}.png`:undefined;}
// These paintings contain a shared-shaft, two-handed push. Do not turn a
// wand, axe or sword into that pose; those use their own articulated gesture.
export function usesOutfitCombat(gesture:string){return gesture==='thrust';}
export function outfitCombatFrame(facing:string,progress:number){
 const row=facing==='back'?2:facing==='left'||facing==='right'?1:0,p=Math.max(0,Math.min(1,progress));
 return row*4+(p<.12||p>=.90?0:p<.35?1:p<.66?2:3);
}
export function outfitCombatRegistration(id:string,index:number){
 const f=OUTFIT_COMBAT_FITS[id]?.[index];if(!f)return undefined;
 const left=256-f.center*f.scale,top=512-f.bottom*f.scale,map=(p:Point)=>({x:left+p.x*f.scale,y:top+p.y*f.scale}),hand=map(f.hand),support=map(f.support),profile=index>=4&&index<8;
 // Dark finger creases can split one painted fist into two colour islands.
 // Do not interpret that tiny vertical split as a downward-pointing shaft.
 // Profile contact is authored as a horizontal thrust through both fists.
 if(profile&&index%4===2){hand.y=support.y=(hand.y+support.y)/2;}
 const dx=support.x-hand.x,dy=support.y-hand.y;
 // A shaft uses the direction between the painted fists, not a second
 // independently animated rotation. Single visible rear fists use a carry
 // direction; the second grip is occluded by the painted sleeve.
 const angle=profile&&index%4===2?Math.PI/2:Math.hypot(dx,dy)>35?Math.atan2(-dx,dy):profile?Math.PI/2:-.35;
 return{fit:f,left,top,hand,support,head:{x:map(f.head).x,y:86},angle};
}
export function drawOutfitCombat(ctx:CanvasRenderingContext2D,image:HTMLImageElement,id:string,index:number,originalBody?:HTMLCanvasElement,originalHead:Point={x:280,y:86},shoeArt?:HTMLImageElement|null,travelling=false){
 const registered=outfitCombatRegistration(id,index);if(!registered)return undefined;
 const{fit:f,left,top}=registered;
 // One complete authored body, no skinning, crossfade or pixel warping.
 ctx.save();if(originalBody){ctx.beginPath();ctx.rect(0,205,512,307);ctx.clip();}
 ctx.drawImage(image,f.x,f.y,f.w,f.h,left,top,f.w*f.scale,f.h*f.scale);ctx.restore();
 if(originalBody){ctx.save();ctx.translate(registered.head.x,registered.head.y);if(index>=4&&index<8)ctx.scale(-1,1);ctx.drawImage(originalBody,0,0,512,205,-originalHead.x,-originalHead.y,512,205);ctx.restore();}
 if(shoeArt){
  const side=index>=4&&index<8,frame=side?2:0;let bank=shoes.get(shoeArt);if(!bank){bank=new Map();shoes.set(shoeArt,bank);}let layer=bank.get(frame);
  if(!layer){layer=document.createElement('canvas');layer.width=layer.height=512;drawShoeLayer(layer.getContext('2d')!,shoeArt,frame);bank.set(frame,layer);}
  for(const[foot,box]of f.feet.entries()){
   const x=left+box.x*f.scale,y=top+box.y*f.scale,w=box.w*f.scale,h=box.h*f.scale;
   ctx.clearRect(x-1,y,w+2,h+1);ctx.save();ctx.translate(x+(side?w:0),y);if(side)ctx.scale(-1,1);
   const crop=fittedShoeCrop(layer,side,foot);ctx.drawImage(layer,crop.x,crop.y,crop.w,crop.h,0,0,w,h);ctx.restore();
  }
 }
 if(travelling&&originalBody){
  // Keep the real distance-driven walking legs from the equipped outfit.
  // The authored shoulders and both fists stay rigid; no widening the feet,
  // stretching knees or blending a second complete character over this one.
  ctx.clearRect(0,365,512,147);ctx.drawImage(originalBody,0,365,512,147,registered.head.x-originalHead.x,365,512,147);
 }
 return registered;
}
