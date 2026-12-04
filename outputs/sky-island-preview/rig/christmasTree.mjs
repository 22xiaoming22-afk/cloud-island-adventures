import {drawContactShadow} from './artPolish.mjs';
import {adventureArtwork} from './decodedArtwork.mjs';
import {drawLocalOcclusion} from './localOcclusion.mjs';

const artwork='/assets/cultivation/christmas-tree-v1.webp';
const height=320;
const cloudSites=[{x:52,y:46},{x:53,y:46},{x:52,y:47},{x:53,y:47},{x:52,y:48}];
export const snowChristmasTree={x:41,y:28};

export function cloudChristmasTree(state){
 // Existing construction takes priority over this seasonal decoration.
 return cloudSites.find(({x,y})=>!state.tiles.has(`${x},${y}`));
}

let nextLoadAt=0;
export function christmasTreeActor(site,ctx,project,hero,zoom,width,viewportHeight){
 if(!site)return null;
 const p=project(site.x,site.y),h=height*zoom;
 if(p.x< -h||p.x>width+h||p.y< -20*zoom||p.y>viewportHeight+h)return null;
 const image=adventureArtwork.get(artwork);
 if(!image){
  if(!adventureArtwork.isPending(artwork)&&performance.now()>=nextLoadAt){
   nextLoadAt=performance.now()+5000;
   void adventureArtwork.load(artwork,2).catch(()=>{});
  }
  return null;
 }
 const w=h*image.naturalWidth/image.naturalHeight;
 return {depth:site.x+site.y,draw(){
  const occludes=p.y>hero.y&&p.y-hero.y<h&&Math.abs(p.x-hero.x)<w*.55;
  drawContactShadow(ctx,p,41,zoom);
  drawLocalOcclusion(ctx,hero,zoom,occludes,()=>ctx.drawImage(image,p.x-w/2,p.y-h,w,h));
 }};
}
