import type {Point} from './adventureMotion';
import {DERIVED_HEADS} from './characterIdentityFits';
import {drawCharacterIdentity,mappedIdentityRegion,identitySourceName,type CharacterIdentity} from './characterIdentity';

// Complete painted poses: rigid armor plates are never stretched into a gait.
export function armorArtworkFrame(front:boolean,moving:boolean,active:boolean,progress:number,walk:number){
 if(front&&moving)return ((Math.floor(walk)%4)+4)%4;
 if(!front&&active)return progress<.12?4:progress<.32?5:progress<.64?6:7;
 return -1;
}
export const ARMOR_ATTACK_ANGLES=[-.2,-1.1,1.25,1.9];
type Registered={x:number;y:number;w:number;h:number;bottom:number;center:number;hand:Point;head:Point;height:number};
const registered=new WeakMap<HTMLImageElement,{frames:Registered[];scale:number}>();
type PaintedArmor={layer:HTMLCanvasElement;hand:Point;head:Point;identityImage?:HTMLImageElement};
const paintedFrames=new WeakMap<HTMLImageElement,Map<string,PaintedArmor>>();
const fists=[[.18,.56],[.14,.63],[.13,.65],[.10,.64],[.34,.57],[.24,.12],[.94,.46],[.51,.65]];
const combatFists=[[.18,.56],[.18,.23],[.58,.52],[.10,.62],[.34,.58],[.20,.56],[.94,.45],[.31,.60]];
const heavyFists=[[.18,.56],[.18,.08],[.35,.53],[.10,.61],[.34,.58],[.23,.08],[.94,.42],[.32,.64]];
const fluteFists=[[.27,.60],[.42,.39],[.45,.35],[.25,.60],[.50,.61],[.83,.37],[.85,.35],[.50,.60]];
export function armorCombatFrame(front:boolean,progress:number){const phase=progress<.16?0:progress<.34?1:progress<.70?2:3;return(front?0:4)+phase;}
export function armorCombatAngle(front:boolean,index:number,gesture?:string){return(gesture==='flute'?[0,-.03,-.03,0]:gesture==='cleave'?[-.2,-.2,1.2,-.2]:front?[-.2,-.8,1.2,-.2]:[-.12,-.2,Math.PI/2,-.12])[index%4];}
function register(image:HTMLImageElement){
 const existing=registered.get(image);if(existing)return existing;
 const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
 const c=canvas.getContext('2d')!;c.drawImage(image,0,0);const data=c.getImageData(0,0,canvas.width,canvas.height).data;
 const frames:Registered[]=[];
 for(let index=0;index<8;index++){
  const column=index%4,row=Math.floor(index/4),x=Math.floor(column*canvas.width/4),y=Math.floor(row*canvas.height/2),w=Math.floor((column+1)*canvas.width/4)-x,h=Math.floor((row+1)*canvas.height/2)-y;
  let left=w,right=0,top=h,bottom=0;
  // The final cell has a tiny spill from the previous extended fist. Exclude
  // that gutter from both registration and drawing; never include it as a hand.
  const gutter=image.src?.includes('jade-armor-combat')&&index===7?Math.ceil(w*.08):0;
  const alpha=(px:number,py:number)=>px<gutter?0:data[((y+py)*canvas.width+x+px)*4+3];
  for(let py=0;py<h;py++)for(let px=0;px<w;px++)if(alpha(px,py)>160){left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py);}
  if(left>=right||top>=bottom){left=0;right=w-1;top=0;bottom=h-1;}
  const height=bottom-top+1,grips=image.src?.includes('jade-armor-heavy')?heavyFists:image.src?.includes('jade-armor-flute')?fluteFists:image.src?.includes('jade-armor-combat')?combatFists:fists,target={x:left+(right-left)*grips[index][0],y:top+height*grips[index][1]};
  let best=Infinity,hand={...target},centerSum=0,centerCount=0,faceSum=0,faceCount=0;
  for(let py=Math.ceil(top+height*.65);py<=Math.min(h-1,Math.floor(top+height*.72));py++)for(let px=left;px<=right;px++)if(alpha(px,py)>160){centerSum+=px;centerCount++;}
  for(let py=top;py<=bottom;py++)for(let px=left;px<=right;px++){
   const at=((y+py)*canvas.width+x+px)*4,r=data[at],g=data[at+1],b=data[at+2];
   if(px<gutter||data[at+3]<180||r<160||g<75||g>205||b<50||r<g*1.18||g<b*1.12)continue;
   if(py<top+height*.33){faceSum+=px;faceCount++;}
   const distance=(px-target.x)**2+(py-target.y)**2;if(distance<best){best=distance;hand={x:px,y:py};}
  }
  const center=centerCount?centerSum/centerCount:(left+right)/2;
  const headX=faceCount?faceSum/faceCount-(index>=4?height*.08:0):center;
  frames.push({x:x+gutter,y,w:w-gutter,h,bottom:bottom+1,center:center-gutter,hand:{x:hand.x-gutter,y:hand.y},head:{x:headX-gutter,y:top+height*.14},height});
 }
 const result={frames,scale:497/Math.max(...frames.map(frame=>frame.height))};registered.set(image,result);return result;
}
export function drawArmorArtwork(c:CanvasRenderingContext2D,image:HTMLImageElement,index:number,identity?:CharacterIdentity){
 let bank=paintedFrames.get(image);if(!bank){bank=new Map();paintedFrames.set(image,bank);}
 const key=`${index}:${identity?.id||''}:${identity?.view??''}:${identity?.gender||'boy'}`,cached=bank.get(key);
 if(cached&&cached.identityImage===identity?.image){c.drawImage(cached.layer,0,0);return{hand:{...cached.hand},head:{...cached.head}};}
 // Paint each decoded/registered pose only once. Scale/filtering the full
 // atlas and replacing its head at every animation tick caused first-use spikes.
 const layer=document.createElement('canvas');layer.width=layer.height=512;const brush=layer.getContext('2d');
 if(!brush)return paintArmorArtwork(c,image,index,identity);
 const anchors=paintArmorArtwork(brush,image,index,identity);c.drawImage(layer,0,0);
 if(bank.size>=24)bank.delete(bank.keys().next().value!);bank.set(key,{layer,hand:{...anchors.hand},head:{...anchors.head},identityImage:identity?.image});return anchors;
}
function paintArmorArtwork(c:CanvasRenderingContext2D,image:HTMLImageElement,index:number,identity?:CharacterIdentity){
 const {frames,scale}=register(image),frame=frames[index],left=256-frame.center*scale,top=512-frame.bottom*scale;
 c.drawImage(image,frame.x,frame.y,frame.w,frame.h,left,top,frame.w*scale,frame.h*scale);
 const region=DERIVED_HEADS[identitySourceName(image)]?.[index],gutter=image.naturalWidth/4-frame.w;
 const head=identity&&region?drawCharacterIdentity(c,identity,mappedIdentityRegion(region,left-gutter*scale,top,scale),index>=4):undefined;
 const map=(p:Point)=>({x:left+p.x*scale,y:top+p.y*scale});
 return {hand:map(frame.hand),head:head||map(frame.head)};
}
