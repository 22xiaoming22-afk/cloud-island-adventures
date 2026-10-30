// Cache only static ground. Actors, hit circles, snow and health stay live.
// Camera translation reuses native-resolution pixels instead of re-clipping
// the complete island outline and snow texture on every combat frame.
export function createTerrainViewport(makeCanvas=()=>document.createElement('canvas')){
 let view=null,rebuilds=0;const pad=160;
 return{draw(c,{key,width,height,z,ratio=1,project,paint}){
  const origin=project(0,0),density=Math.min(1.5,Math.max(1,ratio));
  if(!view||view.key!==key||view.width!==width||view.height!==height||view.z!==z||view.density!==density||Math.abs(origin.x-view.origin.x)>pad*.65||Math.abs(origin.y-view.origin.y)>pad*.65){
   const layer=view?.layer||makeCanvas(),w=width+pad*2,h=height+pad*2,d=Math.min(density,Math.sqrt(3_990_000/(w*h)));const pixelW=Math.ceil(w*d),pixelH=Math.ceil(h*d);if(layer.width!==pixelW)layer.width=pixelW;if(layer.height!==pixelH)layer.height=pixelH;const brush=layer.getContext('2d');brush.setTransform(d,0,0,d,0,0);brush.clearRect(0,0,w,h);
   const shifted=(x,y,height=0)=>{const p=project(x,y,height);return{x:p.x+pad,y:p.y+pad};};paint(brush,shifted,w,h);
   view={key,width,height,z,density,origin,layer,w,h};rebuilds++;
  }
  c.drawImage(view.layer,0,0,view.layer.width,view.layer.height,origin.x-view.origin.x-pad,origin.y-view.origin.y-pad,view.w,view.h);
 },stats:()=>({rebuilds,pixels:view?view.layer.width*view.layer.height:0})};
}
