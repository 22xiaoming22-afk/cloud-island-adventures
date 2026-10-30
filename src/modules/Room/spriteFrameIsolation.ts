export type SpriteRect={x:number;y:number;w:number;h:number};
export type SpriteFrameRegion=SpriteRect&{exclude:number[][]};
export type SpriteFrameBank={width:number;height:number;columns:number;rows:number;frames:SpriteFrameRegion[]};
export type SpriteFrameRegistry=Record<string,SpriteFrameBank>;
const cells=new WeakMap<HTMLImageElement,Map<string,HTMLCanvasElement>>();
let preparation=Promise.resolve();
const yieldPreparation=()=>new Promise<void>(resolve=>{
 if(typeof requestAnimationFrame==='function'&&typeof document!=='undefined'&&!document.hidden)requestAnimationFrame(()=>resolve());
 else setTimeout(resolve,0);
});
function isolatedLayer(image:HTMLImageElement,bank:SpriteFrameBank,frame:number){
 const fit=bank.frames[frame],ratio=Math.min(1,512/Math.max(fit.w,fit.h)),key=String(frame);
 let cache=cells.get(image);if(!cache){cache=new Map();cells.set(image,cache);}
 let layer=cache.get(key);if(layer)return layer;
 layer=document.createElement('canvas');layer.width=Math.max(1,Math.ceil(fit.w*ratio));layer.height=Math.max(1,Math.ceil(fit.h*ratio));
 const paint=layer.getContext('2d');if(!paint)return undefined;
 paint.imageSmoothingEnabled=true;paint.imageSmoothingQuality='high';
 const source=document.createElement('canvas');source.width=fit.w;source.height=fit.h;const brush=source.getContext('2d');if(!brush)return undefined;
 brush.drawImage(image,fit.x,fit.y,fit.w,fit.h,0,0,fit.w,fit.h);
 brush.globalCompositeOperation='destination-out';brush.beginPath();for(const [x,y,w,h]of fit.exclude)brush.rect(x,y,w,h);brush.fill();
 paint.drawImage(source,0,0,fit.w,fit.h,0,0,layer.width,layer.height);source.width=source.height=1;cache.set(key,layer);return layer;
}
/** Prepare the very same layers used by drawing, one task per browser frame.
 * A shared queue prevents concurrent scene loads from piling up on one frame.
 * The optional visitor primes exact cutout hit masks, not the original atlas. */
export function prepareIsolatedFrames(image:HTMLImageElement,bank:SpriteFrameBank|undefined,visit?:(layers:HTMLCanvasElement[])=>void){
 if(typeof document==='undefined'||!bank||bank.width!==image.naturalWidth||bank.height!==image.naturalHeight)return Promise.resolve({frames:0});
 let frames=0;
 for(let frame=0;frame<bank.frames.length;frame++){
  preparation=preparation.then(async()=>{await yieldPreparation();const layer=isolatedLayer(image,bank,frame);if(layer){visit?.([layer]);frames++;}});
 }
 return preparation.then(()=>({frames}));
}
/** Preserve source-space registration. Larger wings never resize a body. */
export function drawIsolatedFrame(ctx:CanvasRenderingContext2D,image:HTMLImageElement,bank:SpriteFrameBank|undefined,frame:number,nominal:SpriteRect,dest:SpriteRect){
 if(typeof document==='undefined'||!bank||bank.width!==image.naturalWidth||bank.height!==image.naturalHeight||!Number.isInteger(frame)||!bank.frames[frame]||nominal.w<=0||nominal.h<=0)return false;
 const fit=bank.frames[frame],layer=isolatedLayer(image,bank,frame);if(!layer)return false;
 ctx.drawImage(layer,dest.x+(fit.x-nominal.x)/nominal.w*dest.w,dest.y+(fit.y-nominal.y)/nominal.h*dest.h,fit.w/nominal.w*dest.w,fit.h/nominal.h*dest.h);
 return true;
}
const registries=new Map<string,Promise<SpriteFrameRegistry>>();
export function loadSpriteFrameRegistry(url:string){
 if(!url.startsWith('/assets/')||url.includes('..')||url.includes('://'))return Promise.resolve({} as SpriteFrameRegistry);
 let pending=registries.get(url);if(!pending){pending=fetch(url,{cache:'no-cache'}).then(response=>{if(!response.ok)throw Error('Frame registry unavailable');return response.json() as Promise<SpriteFrameRegistry>;}).catch(()=>({}));registries.set(url,pending);}return pending;
}
