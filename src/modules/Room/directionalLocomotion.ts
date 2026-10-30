import { HAND_EQUIPMENT, drawSheathedSword, isBackCarriedSword } from './handEquipment';

export type MotionFacing='front'|'back'|'left'|'right';
export type Locomotion={facing:MotionFacing;running:boolean;airborne?:boolean};
export const MOTION_OUTFITS=['cloud-robes','forest-explorer'];

// Use projected movement, not world X/Y: increasing world Y is not screen down.
// A dead band keeps nearly diagonal paths from flickering between two views.
export function locomotionFacing(dx:number,dy:number,previous:MotionFacing='front'):MotionFacing {
 const x=(dx-dy)*35,y=(dx+dy)*18;
 if(Math.hypot(x,y)<.001)return previous;
 const ratio=Math.abs(y)/(Math.abs(x)||.00001);
 const vertical=previous==='front'||previous==='back';
 if(ratio>(vertical?.65:.85))return y>0?'front':'back';
 return x>0?'right':'left';
}

export function canUseDirectionalMotion(loadout:Partial<Record<'outfit'|'head'|'back'|'shoes'|'aura',string>>,weaponId:string){
 // New frame anchors must never silently remove or replace equipped artwork.
 // Keep unregistered combinations on the existing complete equipment rig.
 return MOTION_OUTFITS.includes(loadout.outfit||'cloud-robes')&&
  !loadout.head&&!loadout.back&&!loadout.shoes&&
  (weaponId==='practice'||isBackCarriedSword(weaponId));
}

type Bounds={left:number;right:number;top:number;bottom:number;sourceX:number;sourceY:number;width:number;height:number};
const registered=new WeakMap<HTMLImageElement,Bounds[]>();
export function motionRowCuts(width:number,height:number,rgba:Uint8ClampedArray,column:number){
 const start=Math.floor(column*width/4),end=Math.floor((column+1)*width/4),cuts=[0];
 for(let row=1;row<3;row++){
  const ideal=Math.round(row*height/3),radius=Math.min(24,Math.floor(height*.08));let best=ideal,bestScore=Infinity;
  for(let y=ideal-radius;y<=ideal+radius;y++){
   let opaque=0;for(let x=start;x<end;x++)if(rgba[(y*width+x)*4+3]>60)opaque++;
   const score=opaque*1000+Math.abs(y-ideal);if(score<bestScore){bestScore=score;best=y;}
  }
  cuts.push(best);
 }
 return [...cuts,height];
}
export function registeredMotionFrames(image:HTMLImageElement){
 let result=registered.get(image);if(result)return result;
 const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
 const context=canvas.getContext('2d')!;context.drawImage(image,0,0);
 const rgba=context.getImageData(0,0,canvas.width,canvas.height).data;
 const cuts=Array.from({length:4},(_,column)=>motionRowCuts(canvas.width,canvas.height,rgba,column));result=[];
 for(let row=0;row<3;row++)for(let column=0;column<4;column++){
  const sourceX=Math.floor(column*canvas.width/4),sourceY=cuts[column][row],width=Math.floor((column+1)*canvas.width/4)-sourceX,height=cuts[column][row+1]-sourceY;
  let left=width,right=0,top=height,bottom=0;
  for(let y=0;y<Math.floor(height);y++)for(let x=0;x<Math.floor(width);x++){
   if(rgba[((sourceY+y)*canvas.width+sourceX+x)*4+3]<=60)continue;
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  result.push({left,right,top,bottom,sourceX,sourceY,width,height});
 }
 registered.set(image,result);return result;
}

export function drawDirectionalLocomotion(ctx:CanvasRenderingContext2D,image:HTMLImageElement,weaponImage:HTMLImageElement,
 p:{x:number;y:number},size:number,weaponId:string,motion:Locomotion,moving:boolean,walk:number){
 const side=motion.facing==='left'||motion.facing==='right';
 if(side&&(!moving||!motion.running))return false;
 const row=side?2:motion.facing==='back'?1:0,column=moving?Math.floor(Math.max(0,walk))%4:0;
 const bounds=registeredMotionFrames(image),bound=bounds[row*4+column],{width,height}=bound;
 // One atlas-wide scale, not a separate bounding-box scale for each pose.
 // Raised feet remain raised; normalising each frame's height causes pulsing.
 const scale=480/Math.max(...bounds.map(frame=>frame.bottom-frame.top));
 const artWidth=width*scale,artHeight=height*scale;
 const weapon=HAND_EQUIPMENT.find(item=>item.id===(weaponId==='practice'?'wooden-spirit-sword':weaponId));
 const drawSword=()=>{if(weapon)drawSheathedSword(ctx,weapon,weaponImage,{x:side?42:62,y:side?-280:-306,height:235,angle:Math.PI-.25,widthScale:side?.72:1});};
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(size/560,size/560);
 if(motion.facing==='right')ctx.scale(-1,1);
 if(motion.facing!=='back')drawSword();
 // The front/rear source repeats the same leading leg. Reverse the opposite
 // half-cycle around the registered body centre, not around the weapon anchor.
 ctx.save();if(!side&&column>=2)ctx.scale(-1,1);
 ctx.drawImage(image,bound.sourceX,bound.sourceY,width,height,-(bound.left+bound.right)*scale/2,-bound.bottom*scale,artWidth,artHeight);ctx.restore();
 if(motion.facing==='back')drawSword();
 ctx.restore();
 ctx.canvas.dataset.locomotionView=motion.facing;
 ctx.canvas.dataset.locomotionFrame=String(row*4+column);
 return true;
}
