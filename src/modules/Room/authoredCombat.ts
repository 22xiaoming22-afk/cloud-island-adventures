import { AUTHORED_COMBAT_FITS } from './authoredCombatFits';
import type {Point} from './adventureMotion';
import {AUTHORED_HEADS} from './characterIdentityFits';
import {drawCharacterIdentity,mappedIdentityRegion,type CharacterIdentity} from './characterIdentity';

export type AuthoredCombatKey='trident'|'axe'|'silver-blade'|'gold-blade';
export type CombatFacing='front'|'back'|'left'|'right';
export function authoredCombatFrame(facing:CombatFacing,progress:number,active:boolean,key:AuthoredCombatKey){
 const row=facing==='back'?2:facing==='left'||facing==='right'?1:0;
 const p=Math.max(0,Math.min(1,Number.isFinite(progress)?progress:0));
 // The recover phase closes at the same guard as the next attack. No stale
 // carry wrist, cross-fade silhouette, or accumulated weapon rotation.
 const phase=!active||p<.13||p>=.86?0:p<.35?1:p<.67?2:3;
 const column=(key==='trident'||key==='axe')&&phase===3?0:phase;
 return row*4+column;
}
export function authoredCombatUrl(key:AuthoredCombatKey){return `/assets/room/avatars/weapon-actions-${key==='trident'?'v4':key==='axe'?'v2':'v1'}/${key}.png`;}
// Side-view sole midpoints, measured in the bottom fourteen opaque rows.
// Register to the ground, not the moving hip/armour silhouette.
const SIDE_SOLES:Record<AuthoredCombatKey,number[]>={trident:[206.67,223.38,107.02,167.7],axe:[217,199.5,135.5,151],'silver-blade':[174.5,203,131,171],'gold-blade':[222,190,107,217]};
export function authoredGroundCenter(key:AuthoredCombatKey,index:number,fallback:number){return index>=4&&index<8?AUTHORED_COMBAT_FITS[key]?.[index]?.groundCenter??SIDE_SOLES[key][index-4]:fallback;}
export function authoredLegBounds(key:AuthoredCombatKey,index:number){
 // A foreshortened frontal weapon can overlap the knees. Keep that half of
 // the source rigid, rather than bending the painted blade with a footstep.
 if(index===2)return key==='axe'?{left:265,right:352}:key==='trident'?{left:160,right:250}:{left:160,right:285};
 return{left:160,right:352};
}
export function authoredLegPoint(point:Point,walk:number,side:boolean){
 if(!Number.isFinite(walk))return {...point};
 // Never flex the waist, skirt or thighs to imitate a step. Those areas are
 // already painted in the attack pose; only the ankle can articulate.
 const t=Math.max(0,Math.min(1,(point.y-430)/82)),weight=t*t*(3-2*t),foot=Math.max(-1,Math.min(1,(point.x-256)/28)),phase=Math.sin(walk*Math.PI/2);
 return{x:point.x+phase*foot*weight*(side?7:3),y:point.y-Math.max(0,phase*foot)*11*weight};
}
type Triangle=[Point,Point,Point];
type DrawTriangle=(ctx:CanvasRenderingContext2D,source:HTMLCanvasElement,from:Triangle,to:Triangle)=>void;
export function createAuthoredCombatPainter(){
 type PreparedPose={layer:HTMLCanvasElement;left:number;top:number;width:number;height:number;head:Point};
 const prepared=new Map<string,PreparedPose>();let preparedImage:HTMLImageElement|null=null,preparedIdentity:HTMLImageElement|null=null,preparedIdentityId='';
 let backing:{source:HTMLCanvasElement;brush:CanvasRenderingContext2D}|undefined;
 let lastImage:HTMLImageElement|null=null,lastFrame=-1,lastKey='',lastIdentity:HTMLImageElement|null=null,lastIdentityKey='',identityHead:Point|undefined;
 function drawPrepared(ctx:CanvasRenderingContext2D,ready:PreparedPose,moving:boolean,walk:number,side:boolean,key:AuthoredCombatKey,index:number,drawTriangle:DrawTriangle){
  if(!moving){ctx.drawImage(ready.layer,ready.left,ready.top,ready.width,ready.height);return;}
  const bounds=authoredLegBounds(key,index),width=bounds.right-bounds.left;
  ctx.save();ctx.beginPath();ctx.rect(ready.left,ready.top,ready.width,ready.height);ctx.rect(bounds.left,350,width,170);ctx.clip('evenodd');ctx.drawImage(ready.layer,ready.left,ready.top,ready.width,ready.height);ctx.restore();
  for(let row=0;row<4;row++)for(let col=0;col<4;col++){
   const x=bounds.left+col*width/4,y=350+row*42.5,q=[{x,y},{x:x+width/4,y},{x:x+width/4,y:y+42.5},{x,y:y+42.5}],d=q.map(p=>{const moved=authoredLegPoint(p,walk,side),edge=Math.max(0,Math.min(1,(p.x-bounds.left)/16,(bounds.right-p.x)/16));return{x:p.x+(moved.x-p.x)*edge,y:p.y+(moved.y-p.y)*edge};}),source=q.map(p=>({x:(p.x-ready.left)/ready.width*ready.layer.width,y:(p.y-ready.top)/ready.height*ready.layer.height}));
   drawTriangle(ctx,ready.layer,[source[0],source[1],source[2]],[d[0],d[1],d[2]]);drawTriangle(ctx,ready.layer,[source[0],source[2],source[3]],[d[0],d[2],d[3]]);
  }
 }
 return function paint(ctx:CanvasRenderingContext2D,image:HTMLImageElement,key:AuthoredCombatKey,index:number,moving:boolean,walk:number,side:boolean,drawTriangle:DrawTriangle,identity?:CharacterIdentity){
  const fit=AUTHORED_COMBAT_FITS[key]?.[index];if(!fit)return undefined;
  if(preparedImage!==image||preparedIdentity!==(identity?.image||null)||preparedIdentityId!==(identity?.id||'')){prepared.clear();preparedImage=image;preparedIdentity=identity?.image||null;preparedIdentityId=identity?.id||'';}
  const poseKey=`${key}:${index}:${identity?.view??''}`,ready=prepared.get(poseKey);
  if(ready){drawPrepared(ctx,ready,moving,walk,side,key,index,drawTriangle);return{hand:{x:256,y:320},head:{...ready.head}};}
  if(!backing){const source=document.createElement('canvas');source.width=1536;source.height=1024;backing={source,brush:source.getContext('2d')!};}
  const {source,brush}=backing;
  const scale=fit.scale,left=256-authoredGroundCenter(key,index,fit.center)*scale,top=512-fit.bottom*scale;
  const identityKey=identity?`${identity.id}:${identity.view}`:'';
  if(image!==lastImage||index!==lastFrame||key!==lastKey||identity?.image!==lastIdentity||identityKey!==lastIdentityKey){
   brush.clearRect(0,0,source.width,source.height);
   brush.drawImage(image,fit.x,fit.y,fit.w,fit.h,left+512,top+240,fit.w*scale,fit.h*scale);
   identityHead=undefined;
   const region=AUTHORED_HEADS[key]?.[index];
   if(identity&&region){
    const head=drawCharacterIdentity(brush,identity,mappedIdentityRegion(region,left+512,top+240,scale),identity.view===1);
    if(head)identityHead={x:head.x-512,y:head.y-240};
   }
   lastImage=image;lastFrame=index;lastKey=key;
   lastIdentity=identity?.image||null;lastIdentityKey=identityKey;
  }
  {
   // Cache the complete immutable painting, including its exact canonical
   // head and BOTH grips. Bound resolution/ownership to this equipped atlas.
   const padding=48,x=Math.floor(left-padding),y=Math.floor(top-padding),width=Math.ceil(fit.w*scale+padding*2),height=Math.ceil(fit.h*scale+padding*2),ratio=Math.min(1,512/Math.max(width,height)),layer=document.createElement('canvas');layer.width=Math.ceil(width*ratio);layer.height=Math.ceil(height*ratio);const brush=layer.getContext('2d');
   if(brush){brush.imageSmoothingEnabled=true;brush.imageSmoothingQuality='high';brush.drawImage(source,x+512,y+240,width,height,0,0,layer.width,layer.height);const head=identityHead||{x:left+fit.head.x*scale,y:top+fit.head.y*scale};if(prepared.size>=12)prepared.delete(prepared.keys().next().value!);const complete={layer,left:x,top:y,width,height,head:{...head}};prepared.set(poseKey,complete);drawPrepared(ctx,complete,moving,walk,side,key,index,drawTriangle);}
   else ctx.drawImage(source,-512,-240);
  }
  return{hand:{x:256,y:320},head:identityHead||{x:left+fit.head.x*scale,y:top+fit.head.y*scale}};
 };
}
