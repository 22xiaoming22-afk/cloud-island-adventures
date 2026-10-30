import {adventureArtwork} from './decodedArtwork.mjs';
export const ISLAND_FLOWER_ART='/assets/cultivation/island-task-flowers-v2.png';
let pending,retained=null;const cells=new WeakMap();
function flowerCells(image){if(typeof document==='undefined')return null;let bank=cells.get(image);if(bank)return bank;const sw=image.naturalWidth/2,sh=image.naturalHeight,ratio=Math.min(1,512/Math.max(sw,sh));bank=[0,1].map(frame=>{const layer=document.createElement('canvas');layer.width=Math.ceil(sw*ratio);layer.height=Math.ceil(sh*ratio);const brush=layer.getContext('2d');if(!brush)return null;brush.imageSmoothingEnabled=true;brush.imageSmoothingQuality='high';brush.drawImage(image,frame*sw,0,sw,sh,0,0,layer.width,layer.height);try{brush.getImageData?.(0,0,1,1);}catch{}return layer;});cells.set(image,bank);return bank;}
export function prepareIslandFlowers(){if(typeof window==='undefined'||window.document!==document||typeof Image!=='function')return Promise.resolve(null);return pending||=(adventureArtwork.load(ISLAND_FLOWER_ART,5).then(image=>{retained=image;flowerCells(image);return image;}).catch(()=>{pending=null;return null;}));}
// Real cutout artwork, no circular placeholder blooms and no save mutations.
export function drawIslandFlowers(c,p,z,bloom=false){
 const image=retained||adventureArtwork.get(ISLAND_FLOWER_ART);if(!image?.naturalWidth)return false;
 const sw=image.naturalWidth/2,sh=image.naturalHeight,w=130*z,h=w*sh/sw;
 const cell=flowerCells(image)?.[bloom?1:0];c.save();if(cell)c.drawImage(cell,p.x-w/2,p.y-h*.84,w,h);else c.drawImage(image,bloom?sw:0,0,sw,sh,p.x-w/2,p.y-h*.84,w,h);c.restore();return true;
}
export function islandFlowerActor(c,project,z,task,bloom){return{depth:task.x+task.y-.1,draw:()=>drawIslandFlowers(c,project(task.x,task.y),z,bloom)};}
