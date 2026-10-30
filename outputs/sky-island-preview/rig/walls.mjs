// Register the existing painted panel by its two post feet, rather than
// centering an oversized square sprite on every tile.
export function wallEndpoints(x,y,direction){return direction===2?[{x:x-.5,y:y+.5},{x:x+.5,y:y+.5}]:direction===3?[{x:x+.5,y:y-.5},{x:x+.5,y:y+.5}]:[{x:x-.5,y:y-.5},direction?{x:x-.5,y:y+.5}:{x:x+.5,y:y-.5}];}
export function wallTransform(a,b,zoom=1){
 const left={x:.16,y:.66},right={x:.86,y:.90},d=100*zoom;
 const xx=(b.x-a.x)/(right.x-left.x),yx=(b.y-a.y-d*(right.y-left.y))/(right.x-left.x);
 return [xx,yx,0,d,a.x-xx*left.x,a.y-yx*left.x-d*left.y];
}
