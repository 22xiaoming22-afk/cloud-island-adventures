// Cache immutable projected building surfaces, not whole scenes. Actor/roof
// occlusion, doors, damage and labels remain live and keep their depth order.
export function createBuildingSurfaces(makeCanvas=()=>document.createElement('canvas'),maxPixels=8*1024*1024){
 const entries=new Map();let pixels=0,props=null,ground=null;
 return{draw(c,{key,anchor,bounds,sources,paint}){
  if(props!==sources[0]||ground!==sources[1]){entries.clear();pixels=0;[props,ground]=sources;}
  let ready=entries.get(key);
  if(!ready){
   const ratio=Math.min(1.5,1024/Math.max(bounds.w,bounds.h)),layer=makeCanvas();layer.width=Math.max(1,Math.ceil(bounds.w*ratio));layer.height=Math.max(1,Math.ceil(bounds.h*ratio));const brush=layer.getContext('2d');
   if(!brush)return false;brush.setTransform(ratio,0,0,ratio,0,0);paint(brush,{x:-bounds.x,y:-bounds.y});ready={layer,bounds:{...bounds},pixels:layer.width*layer.height};
   while(entries.size&&(entries.size>=48||pixels+ready.pixels>maxPixels)){const oldest=entries.keys().next().value;pixels-=entries.get(oldest).pixels;entries.delete(oldest);}
   entries.set(key,ready);pixels+=ready.pixels;
  }else{entries.delete(key);entries.set(key,ready);}
  const b=ready.bounds;c.drawImage(ready.layer,anchor.x+b.x,anchor.y+b.y,b.w,b.h);return true;
 },stats:()=>({entries:entries.size,pixels})};
}
