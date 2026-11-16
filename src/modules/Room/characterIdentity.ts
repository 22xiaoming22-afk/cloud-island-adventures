import type {Point} from './adventureMotion';
import {CANONICAL_HEADS} from './characterIdentityFits';
import {drawGirlHead} from './girlIdentity';

export type IdentityRegion={x:number;y:number;w:number;h:number;neck:Point;hair:{x:number;y:number;w:number;h:number};outline?:Point[]};
export type CharacterIdentity={image:HTMLImageElement;id:string;view:number;gender?:'boy'|'girl';headImage?:HTMLImageElement};
const sheets=new WeakMap<HTMLImageElement,Map<string,HTMLCanvasElement>>();
export const GIRL_COLLAR_OVERLAP=4;
export function mappedIdentityRegion(region:IdentityRegion,left:number,top:number,scale:number):IdentityRegion{
 const point=(p:Point)=>({x:left+p.x*scale,y:top+p.y*scale});
 return{...region,x:left+region.x*scale,y:top+region.y*scale,w:region.w*scale,h:region.h*scale,neck:point(region.neck),hair:{...region.hair,...point(region.hair),w:region.hair.w*scale,h:region.hair.h*scale},outline:region.outline?.map(point)};
}
export function identitySourceName(image:Pick<HTMLImageElement,'src'>){return String(image.src||'').split('/').pop()?.split('?')[0]||'';}
function identityPath(ctx:CanvasRenderingContext2D,region:IdentityRegion){
 ctx.beginPath();if(region.outline?.length){for(const[p,point]of region.outline.entries()){if(p)ctx.lineTo(point.x,point.y);else ctx.moveTo(point.x,point.y);}ctx.closePath();}else ctx.rect(region.x,region.y,region.w,region.h);
}
/** Reuse an outfit's exact standing head, not another independently drawn boy. */
export function drawCharacterIdentity(ctx:CanvasRenderingContext2D,identity:CharacterIdentity,target:IdentityRegion,mirror=false){
 const region=CANONICAL_HEADS[identity.id]?.[identity.view];if(!region)return undefined;
 if(identity.gender==='girl'&&identity.headImage){
  // Registration bounds include faint detached hair tips which the contour
  // intentionally omitted for same-identity repairs. Clear those as well when
  // changing identity; otherwise a brown tuft floats beside the new bob.
  // Keep the final neck pixels that belong against the outfit collar. The
  // reference crop extends below its neck anchor; erasing that whole crop
  // leaves a horizontal gap between the new neck and the original clothes.
  ctx.save();ctx.globalCompositeOperation='destination-out';ctx.fillRect(target.x-1,target.y-1,target.w+2,Math.min(target.h+2,target.neck.y-target.y+2));ctx.restore();
  // Overlap the collar by a few art pixels; the bottom of the hair image is
  // antialiased and an exact edge-to-edge placement left a transparent line.
  ctx.save();ctx.translate(target.neck.x,target.neck.y+GIRL_COLLAR_OVERLAP);if(mirror)ctx.scale(-1,1);drawGirlHead(ctx,identity.headImage,identity.view,region.h,{x:0,y:0});ctx.restore();
  return{x:target.neck.x+(mirror?-1:1)*(region.hair.x-region.neck.x),y:target.neck.y+region.hair.y-region.neck.y+GIRL_COLLAR_OVERLAP};
 }
 let frames=sheets.get(identity.image);if(!frames){frames=new Map();sheets.set(identity.image,frames);}
 const key=`${identity.id}:${identity.view}`;let head=frames.get(key);
 if(!head){
  head=document.createElement('canvas');head.width=head.height=512;const brush=head.getContext('2d')!;
  const frame=identity.id==='waterfall-jade-armor'?identity.view:identity.view===1?2:0,w=identity.image.naturalWidth/3,h=identity.image.naturalHeight/2;
  brush.drawImage(identity.image,frame%3*w,Math.floor(frame/3)*h,w,h,0,0,512,512);brush.globalCompositeOperation='destination-in';identityPath(brush,region);brush.fill();brush.globalCompositeOperation='source-over';frames.set(key,head);
 }
 ctx.save();ctx.globalCompositeOperation='destination-out';identityPath(ctx,target);ctx.fill();ctx.restore();
 ctx.save();ctx.translate(target.neck.x,target.neck.y);if(mirror)ctx.scale(-1,1);
 ctx.drawImage(head,region.x,region.y,region.w,region.h,region.x-region.neck.x,region.y-region.neck.y,region.w,region.h);ctx.restore();
 return{x:target.neck.x+(mirror?-1:1)*(region.hair.x-region.neck.x),y:target.neck.y+region.hair.y-region.neck.y};
}
