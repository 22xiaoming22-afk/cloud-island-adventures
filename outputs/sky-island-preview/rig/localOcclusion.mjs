import {registerSpriteSource} from './spriteSources.mjs';
const scratch=new WeakMap();
// Eight small reusable surfaces per context. Keep a completed mask immutable
// while it is displayed, instead of overwriting one GPU source every frame.
export function drawLocalOcclusionSprite(c,image,rect,hero,z,occludes,makeCanvas=()=>document.createElement('canvas')){
 if(!occludes){c.drawImage(image,rect.x,rect.y,rect.w,rect.h);return;}
 let bank=scratch.get(c);if(!bank){bank={entries:[],next:0};scratch.set(c,bank);}
 const scaleX=384/rect.w,scaleY=384/rect.h,mx=Math.round((hero.x-rect.x)*scaleX/4)*4,my=Math.round((hero.y-59*z-rect.y)*scaleY/4)*4,rx=42*z*scaleX,ry=78*z*scaleY,key=[mx,my,rx.toFixed(3),ry.toFixed(3)].join(':');
 let entry=bank.entries.find(e=>e.image===image&&e.key===key);
 if(entry){c.drawImage(entry.layer,rect.x,rect.y,rect.w,rect.h);return;}
 if(bank.entries.length<8){const layer=makeCanvas();layer.width=layer.height=384;entry={layer,brush:layer.getContext('2d')};bank.entries.push(entry);}else entry=bank.entries[bank.next++%8];
 const{layer,brush}=entry;if(!brush){c.drawImage(image,rect.x,rect.y,rect.w,rect.h);return;}
 const width=layer.width,height=layer.height;
 brush.clearRect(0,0,width,height);brush.drawImage(image,0,0,width,height);
 brush.save();brush.globalCompositeOperation='destination-out';brush.translate(mx,my);brush.scale(rx,ry);
 const gradient=brush.createRadialGradient(0,0,0,0,0,1.16);gradient.addColorStop(0,'rgba(0,0,0,.4)');gradient.addColorStop(.86/1.16,'rgba(0,0,0,.4)');gradient.addColorStop(.94/1.16,'rgba(0,0,0,.22)');gradient.addColorStop(1.07/1.16,'rgba(0,0,0,.06)');gradient.addColorStop(1,'rgba(0,0,0,0)');brush.fillStyle=gradient;brush.fillRect(-1.16,-1.16,2.32,2.32);brush.restore();
 registerSpriteSource(layer,image,{x:0,y:0,w:image.naturalWidth||image.width,h:image.naturalHeight||image.height});
 entry.key=key;entry.image=image;
 c.drawImage(layer,rect.x,rect.y,rect.w,rect.h);
}
export function prepareLocalOcclusion(c,image){
 for(let i=0;i<8;i++)drawLocalOcclusionSprite(c,image,{x:-4096,y:-4096,w:151,h:151},{x:-4020+i*4,y:-4030},1,true);
 // Loading only: force the bounded mask upload before controls are released.
 try{for(const entry of scratch.get(c)?.entries||[])entry.brush?.getImageData?.(0,0,1,1);}catch{/* Painting still works without readable pixels. */}
 return{ready:!!scratch.get(c)?.entries.every(e=>e.brush),resolution:384};
}
// Reveal only the silhouette immediately around the player. A foreground
// tree remains solid everywhere else, instead of becoming a ghost tree.
export function drawLocalOcclusion(c,hero,z,occludes,draw){
 if(!occludes){draw();return;}
 const x=hero.x,y=hero.y-59*z,rx=42*z,ry=78*z;
 // Keep foliage readable even directly over the hero. Disjoint rings soften the
 // reveal without canvas filters or a full-screen offscreen allocation.
 const bands=[{outer:1.16,inner:1.07,alpha:.94},{outer:1.07,inner:1,alpha:.78},{outer:1,inner:0,alpha:.60}];
 c.save();c.beginPath();c.rect(-100000,-100000,200000,200000);c.ellipse(x,y,rx*1.16,ry*1.16,0,0,Math.PI*2);c.clip('evenodd');draw();c.restore();
 for(const band of bands){c.save();c.beginPath();c.ellipse(x,y,rx*band.outer,ry*band.outer,0,0,Math.PI*2);if(band.inner)c.ellipse(x,y,rx*band.inner,ry*band.inner,0,0,Math.PI*2);c.clip('evenodd');c.globalAlpha*=band.alpha;draw();c.restore();}
}
