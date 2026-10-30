import {drawShoeLayer} from './shoeLayers';
import {NEW_OUTFITS} from './outfitCollection';
import {DERIVED_HEADS} from './characterIdentityFits';
import {drawCharacterIdentity,mappedIdentityRegion,identitySourceName,type CharacterIdentity} from './characterIdentity';

/** Authored contact/passing poses; never mirror an asymmetric outfit mid-stride. */
export const FRONT_WALK_ART='/assets/room/avatars/forest-explorer-front-walk-v3.png';
export const FRONT_WALK_OUTFITS:Record<string,string>={
 'forest-explorer':FRONT_WALK_ART,
 ...Object.fromEntries(['cloud-robes','phoenix-robes','jade-swordsman','star-ranger','cloud-mage'].map(id=>[id,`/assets/room/avatars/${id}-front-walk-v1.png`])),
 ...Object.fromEntries(NEW_OUTFITS.map(({id})=>[id,`/assets/room/avatars/${id}-front-walk-v1.png`])),
};
// Forest Explorer's original 512px front cell spans y=14..510 inclusive.
// Match its standing height, not the smaller directional prototype's 480px.
export const FRONT_BODY_HEIGHT=497;
export function frontArtworkScale(heights:number[],frame?:number){
 const tallest=Math.max(...heights);
 // Keep small gait compression, but correct differently sized authored cells.
 // Some sheets have a smaller second row; that is not an animation effect.
 const height=frame===undefined||Math.min(...heights)/tallest>=.97?tallest:heights[frame];
 return FRONT_BODY_HEIGHT/height;
}
export function frontArtworkFrame(walk:number){return ((Math.floor(walk)%4)+4)%4;}
export function frontArtworkPhase(walk:number){return Math.round(walk*8)/8;}
export function frontWalkLean(walk:number){return Math.sin(walk*Math.PI/2)*.003;}
type Foot={left:number;right:number;top:number;bottom:number};
type Box={x:number;y:number;w:number;h:number;left:number;right:number;top:number;bottom:number;feet?:Foot[];hand?:{x:number;y:number}};
/** Find the left painted fist, not a percentage of the changing coat width. */
export function frontHandAnchor(pixels:Uint8ClampedArray,width:number,box:{x:number;y:number;left:number;right:number;top:number;bottom:number}){
 const height=box.bottom-box.top,span=box.right-box.left;
 const skin=(x:number,y:number)=>{const p=((box.y+y)*width+box.x+x)*4,r=pixels[p],g=pixels[p+1],b=pixels[p+2];return pixels[p+3]>160&&r>160&&g>75&&b>70&&r>g*1.25&&g>b*1.12&&g<b*1.9;};
 const x0=Math.ceil(box.left),x1=Math.floor(box.left+span*.33),y0=Math.ceil(box.top+height*.43),y1=Math.floor(box.top+height*.77);
 const seen=new Set<number>();let best:{x:number;y:number;score:number}|undefined;
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const key=y*width+x;if(seen.has(key)||!skin(x,y))continue;
  const queue=[{x,y}];seen.add(key);let sx=0,sy=0;
  for(let i=0;i<queue.length;i++){const p=queue[i];sx+=p.x;sy+=p.y;for(const[dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=p.x+dx,ny=p.y+dy,k=ny*width+nx;if(nx<x0||nx>x1||ny<y0||ny>y1||seen.has(k)||!skin(nx,ny))continue;seen.add(k);queue.push({x:nx,y:ny});}}
  if(queue.length<8)continue;const cx=sx/queue.length,cy=sy/queue.length,score=queue.length/(1+((cy-box.top-height*.62)/(height*.14))**2);
  if(!best||score>best.score)best={x:cx,y:cy,score};
 }
 return best?{x:best.x,y:best.y}:undefined;
}
const registrations=new WeakMap<HTMLImageElement,Box[]>();
const shoeLayers=new WeakMap<HTMLImageElement,HTMLCanvasElement>();
function register(image:HTMLImageElement){
 let boxes=registrations.get(image);if(boxes)return boxes;
 const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
 const c=canvas.getContext('2d')!;c.drawImage(image,0,0);const pixels=c.getImageData(0,0,canvas.width,canvas.height).data;
 boxes=[];
 for(let i=0;i<4;i++){
  const x=Math.floor(i%2*canvas.width/2),y=Math.floor(Math.floor(i/2)*canvas.height/2),w=Math.floor(canvas.width/2),h=Math.floor(canvas.height/2);
  let left=w,right=0,top=h,bottom=0;
  for(let py=0;py<h;py++)for(let px=0;px<w;px++)if(pixels[((y+py)*canvas.width+x+px)*4+3]>60){left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py);}
  const box:Box={x,y,w,h,left,right,top,bottom};
  box.hand=frontHandAnchor(pixels,canvas.width,box);
  // The expansion outfits all use blue reference boots. Register the actual
  // painted pair instead of reusing Forest Explorer's foot coordinates.
  if(NEW_OUTFITS.some(o=>image.src.includes(`/${o.id}-front-walk-`))){
   const mid=(left+right)/2,width=right-left,height=bottom-top;
   box.feet=[0,1].map(side=>{
    let fl=w,fr=0,ft=h,fb=0;
    for(let py=Math.floor(top+height*.79);py<=bottom;py++)for(let px=Math.floor(left+width*.20);px<=left+width*.80;px++){
     if((px<mid)!==(side===0))continue;
     const p=((y+py)*canvas.width+x+px)*4;
     if(pixels[p+3]>100&&pixels[p+2]>pixels[p]*1.25&&pixels[p+2]>pixels[p+1]*1.12){fl=Math.min(fl,px);fr=Math.max(fr,px);ft=Math.min(ft,py);fb=Math.max(fb,py);}
    }
    // Include white soles and anti-aliased edges, but not the other boot.
    return {left:Math.max(left,fl-12),right:Math.min(right,fr+12),top:ft-2,bottom:Math.min(bottom,fb+15)};
   });
  }
  boxes.push(box);
 }
 registrations.set(image,boxes);return boxes;
}

export function drawFrontArtwork(ctx:CanvasRenderingContext2D,image:HTMLImageElement,walk:number,shoes?:HTMLImageElement|null,identity?:CharacterIdentity){
 const frames=register(image),index=frontArtworkFrame(walk),box=frames[index];
 const scale=frontArtworkScale(frames.map(f=>f.bottom-f.top+1),index);
 const left=280-(box.left+box.right)*scale/2,top=512-box.bottom*scale;
 // A tiny continuous weight shift bridges the four painted poses. The shear
 // pivots at the floor: no vertical scaling, floating feet or blended ghosts.
 const lean=frontWalkLean(frontArtworkPhase(walk));
 ctx.save();ctx.transform(1,0,lean,1,-512*lean,0);
 ctx.drawImage(image,box.x,box.y,box.w,box.h,left,top,box.w*scale,box.h*scale);
 // Coordinates are registered to the painted poses, not to an artificial sway.
 const point=(x:number,y:number)=>({x:left+(box.left+x*(box.right-box.left))*scale,y:top+(box.top+y*(box.bottom-box.top))*scale});
 const hand=box.hand?{x:left+box.hand.x*scale,y:top+box.hand.y*scale}:point([.13,.147,.163,.146][index],[.59,.619,.543,.619][index]);
 if(shoes){
  let layer=shoeLayers.get(shoes);if(!layer){layer=document.createElement('canvas');layer.width=layer.height=512;drawShoeLayer(layer.getContext('2d')!,shoes,0);shoeLayers.set(shoes,layer);}
  if(box.feet?.every(f=>f.right>f.left&&f.bottom>f.top)){
   const placements=box.feet.map((f,i)=>({i,x:left+f.left*scale,y:top+f.top*scale,w:(f.right-f.left+1)*scale,h:(f.bottom-f.top+1)*scale}));
   for(const f of placements)ctx.clearRect(f.x,f.y,f.w,f.h);
   placements.sort((a,b)=>a.y+a.h-b.y-b.h).forEach(f=>ctx.drawImage(layer!,f.i?299:174,446,f.i?96:105,66,f.x,f.y,f.w,f.h));
  }else{
  const feet=[[[.375,1],[.61,.938]],[[.415,1],[.585,.96]],[[.393,.933],[.63,1]],[[.415,1],[.59,.966]]][index];
  const placements=feet.map(([x,y],i)=>({...point(x,y),i}));
  // Clear the original pair before drawing either replacement: passing feet
  // overlap, so clearing the second shoe afterward would cut the first in half.
  // Chunky original boots are wider than some replacements. Remove their
  // complete silhouette first, otherwise a brown toe survives at the edge.
  for(const foot of placements)ctx.clearRect(foot.x-44,foot.y-78,88,83);
  placements.sort((a,b)=>a.y-b.y).forEach(foot=>ctx.drawImage(layer,foot.i?299:174,446,foot.i?96:105,66,foot.x-31,foot.y-80,62,80));
  }
 }
 const region=DERIVED_HEADS[identitySourceName(image)]?.[index];
 const canonicalHead=identity&&region?drawCharacterIdentity(ctx,identity,mappedIdentityRegion(region,left,top,scale)):undefined;
 ctx.restore();
 const shifted=(p:{x:number;y:number})=>({x:p.x+lean*(p.y-512),y:p.y});
 return {hand:shifted(hand),head:shifted(canonicalHead||point(.5,.14))};
}
