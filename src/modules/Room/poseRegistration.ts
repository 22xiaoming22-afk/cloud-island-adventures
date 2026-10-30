import type {Point} from './adventureMotion';
const poses=new WeakMap<HTMLImageElement,Map<number,Point>>();
/** Read each original outfit/cell once. Weapon grips follow its painted fist,
 * not Forest Explorer's wrist reused for every differently cut sleeve. */
export function registeredPoseHand(image:HTMLImageElement,frame:number,fallback:Point){
 let bank=poses.get(image);if(!bank){bank=new Map();poses.set(image,bank);}const existing=bank.get(frame);if(existing)return existing;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const c=canvas.getContext('2d');if(!c)return fallback;
 const width=image.naturalWidth/3,height=image.naturalHeight/2;c.drawImage(image,frame%3*width,Math.floor(frame/3)*height,width,height,0,0,512,512);
 let result=fallback;
 try{
  const x0=Math.max(0,Math.floor(fallback.x-65)),x1=Math.min(511,Math.ceil(fallback.x+65)),y0=Math.max(205,Math.floor(fallback.y-65)),y1=Math.min(395,Math.ceil(fallback.y+50));
  // Read only the unchanged search region, not all 262,144 body pixels.
  const width=x1-x0+1,pixels=c.getImageData(x0,y0,width,y1-y0+1).data,seen=new Set<number>(),candidates:{x:number;y:number;score:number}[]=[];
  const skin=(x:number,y:number)=>{const n=((y-y0)*width+x-x0)*4,r=pixels[n],g=pixels[n+1],b=pixels[n+2];return pixels[n+3]>170&&r>170&&g>75&&g<205&&b>45&&b>g*.44&&r>g*1.22&&g>b*1.12;};
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const key=y*512+x;if(seen.has(key)||!skin(x,y))continue;const queue=[{x,y}];seen.add(key);let sx=0,sy=0;
   for(let i=0;i<queue.length;i++){const q=queue[i];sx+=q.x;sy+=q.y;for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=q.x+dx,ny=q.y+dy,k=ny*512+nx;if(nx<x0||nx>x1||ny<y0||ny>y1||seen.has(k)||!skin(nx,ny))continue;seen.add(k);queue.push({x:nx,y:ny});}}
   if(queue.length>=16){const px=sx/queue.length,py=sy/queue.length;candidates.push({x:px,y:py,score:queue.length/(1+Math.hypot(px-fallback.x,py-fallback.y)/20)});}
  }
  const best=candidates.sort((a,b)=>b.score-a.score)[0];if(best)result={x:best.x,y:best.y};
 }catch{/* A non-readable optional image must not erase the equipped body. */}
 bank.set(frame,result);return result;
}
