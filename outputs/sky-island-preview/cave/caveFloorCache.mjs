import {drawCaveGround} from './caveArt.mjs';

// A floor tile never animates. Keep its authored texture crop and shading once,
// at the same scale and pixel density as the visible canvas.
export function createCaveFloorCache(tiles,makeCanvas=()=>document.createElement('canvas')){
 const slots=new Map(tiles.map((tile,index)=>[`${tile.x},${tile.y}`,index]));
 const columns=Math.max(1,Math.ceil(Math.sqrt(tiles.length*40/74)));
 let atlas=null,context=null,image=null,imageWidth=-1,imageHeight=-1,rasterScale=0,cellWidth=0,cellHeight=0;
 const ready=new Set();
 function prepare(im,scale=1,pixelRatio=1){
  const nextScale=Math.max(.1,scale)*Math.max(1,pixelRatio);
  if(atlas&&image===im&&imageWidth===(im?.naturalWidth||0)&&imageHeight===(im?.naturalHeight||0)&&rasterScale===nextScale)return;
  image=im;imageWidth=im?.naturalWidth||0;imageHeight=im?.naturalHeight||0;rasterScale=nextScale;
  // A one-pixel gutter keeps adjacent atlas cells out of filtered samples.
  cellWidth=Math.ceil(74*rasterScale)+2;cellHeight=Math.ceil(40*rasterScale)+2;
  atlas ||= makeCanvas();atlas.width=columns*cellWidth;atlas.height=Math.max(1,Math.ceil(tiles.length/columns))*cellHeight;
  context=atlas.getContext('2d');ready.clear();
 }
 function slotFor(x,y){
  const index=slots.get(`${x},${y}`);if(index===undefined)return null;
  const left=index%columns*cellWidth+1,top=Math.floor(index/columns)*cellHeight+1;
  if(!ready.has(index)){
   context.save();context.translate(left+37*rasterScale,top+20*rasterScale);
   drawCaveGround(context,image,{x:0,y:0},rasterScale,x,y);context.restore();ready.add(index);
  }
  return{left,top};
 }
 function draw(c,im,p,scale,x,y,pixelRatio=1){
  prepare(im,scale,pixelRatio);const slot=slotFor(x,y);if(!slot){drawCaveGround(c,im,p,scale,x,y);return;}
  c.drawImage(atlas,slot.left,slot.top,74*rasterScale,40*rasterScale,p.x-37*scale,p.y-20*scale,74*scale,40*scale);
 }
 function warm(im,scale,pixelRatio,near,radius=5){
  prepare(im,scale,pixelRatio);const squared=radius*radius;
  for(const tile of tiles)if((tile.x-near.x)**2+(tile.y-near.y)**2<=squared)slotFor(tile.x,tile.y);
 }
 return{draw,warm,stats:()=>({tiles:ready.size,total:tiles.length,pixels:atlas?atlas.width*atlas.height:0})};
}

export const caveFloorVisible=(p,scale,width,height)=>p.x+37*scale>=0&&p.x-37*scale<=width&&p.y+20*scale>=0&&p.y-20*scale<=height;
