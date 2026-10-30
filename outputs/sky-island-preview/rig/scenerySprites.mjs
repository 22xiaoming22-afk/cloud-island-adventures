// Shrink scenery atlas cells once, not the full high-resolution atlas per tree per frame.
// Weak ownership lets replaced art be collected; bounded sizes keep Retina memory predictable.
import {registerSpriteSource} from './spriteSources.mjs';
const cells=new WeakMap();
export function sceneryVisible(p,size,width,height){return p.x>=-size&&p.x<=width+size&&p.y>=-size&&p.y<=height+size;}
export function sceneryCell(image,rect,size,makeCanvas=()=>document.createElement('canvas')){
 const resolution=Math.min(512,Math.max(64,2**Math.ceil(Math.log2(Math.max(1,size*2)))));
 let bank=cells.get(image);if(!bank){bank=new Map();cells.set(image,bank);}
 const key=[rect.x,rect.y,rect.w,rect.h,resolution].join(':');if(bank.has(key))return bank.get(key);
 const layer=makeCanvas();layer.width=layer.height=resolution;layer.getContext('2d').drawImage(image,rect.x,rect.y,rect.w,rect.h,0,0,resolution,resolution);
 registerSpriteSource(layer,image,rect);
 if(bank.size>=32)bank.delete(bank.keys().next().value);bank.set(key,layer);return layer;
}
