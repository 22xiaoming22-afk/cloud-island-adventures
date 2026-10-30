import type {Point} from './adventureMotion';
export const GIRL_HEAD_IMAGE='/assets/room/avatars/girl-heads-v1.png';
export const GIRL_HEADS=[
 {x:26,y:38,w:679,h:598,neck:{x:372.54,y:635}},
 {x:794,y:39,w:627,h:595,neck:{x:1029.04,y:633}},
 {x:1483,y:39,w:667,h:598,neck:{x:1824.69,y:636}},
];
export function girlHeadPlacement(view:number,height:number,neck:Point){
 const source=GIRL_HEADS[view===2?2:view===1?1:0];
 const scale=height/source.h;
 return {source,left:neck.x+(source.x-source.neck.x)*scale,top:neck.y+(source.y-source.neck.y)*scale,width:source.w*scale,height:source.h*scale};
}
export function drawGirlHead(ctx:CanvasRenderingContext2D,image:HTMLImageElement,view:number,height:number,neck:Point){
 const fit=girlHeadPlacement(view,height,neck),s=fit.source;
 ctx.drawImage(image,s.x,s.y,s.w,s.h,fit.left,fit.top,fit.width,fit.height);
}
