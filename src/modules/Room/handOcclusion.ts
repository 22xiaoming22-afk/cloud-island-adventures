/** Reuse the actual posed palm and curled fingers, never a second idle wrist. */
export function clipHoldingHand(ctx:CanvasRenderingContext2D,x:number,y:number,scale=1){
 ctx.moveTo(x-7*scale,y-12*scale);
 ctx.bezierCurveTo(x-13*scale,y-8*scale,x-12*scale,y+8*scale,x-5*scale,y+13*scale);
 ctx.bezierCurveTo(x+2*scale,y+16*scale,x+9*scale,y+10*scale,x+10*scale,y+3*scale);
 ctx.bezierCurveTo(x+12*scale,y-2*scale,x+8*scale,y-8*scale,x+4*scale,y-7*scale);
 ctx.bezierCurveTo(x+2*scale,y-12*scale,x-3*scale,y-14*scale,x-7*scale,y-12*scale);
 ctx.closePath();
}
