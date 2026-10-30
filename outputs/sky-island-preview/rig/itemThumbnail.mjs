import {drawShoeLayer} from './shoeLayers.mjs';
export function thumbnailRegion(item,width,height){
 if(item.category==='outfit')return [0,0,width/3,height/2];
 if(item.id==='leaf-headband'||item.id==='cloud-crown')return [0,item.id==='cloud-crown'?height/2:0,width/2,height/2];
 if(item.id==='moon-tiara'||item.id==='phoenix-circlet')return [0,item.id==='phoenix-circlet'?height/2:0,width/2,height/2];
 return [0,0,width,height];
}
export function drawItemThumbnail(canvas,image,item){
 const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);
 let source=image,region=thumbnailRegion(item,image.naturalWidth,image.naturalHeight);
 if(item.category==='outfit'){
  // Registered wardrobe silhouettes: keep fabric, omit face, hands and shoes.
  // The live character remains the place to preview a complete outfit.
  source=document.createElement('canvas');source.width=source.height=512;
  const outfit=source.getContext('2d');outfit.beginPath();
  const outline=[[244,213],[306,213],[334,235],[350,276],[322,288],[330,364],[365,434],[291,444],[279,397],[260,444],[205,434],[226,365],[231,288],[201,277],[215,245]];
  outline.forEach(([x,y],i)=>i?outfit.lineTo(x,y):outfit.moveTo(x,y));outfit.closePath();outfit.clip();
  outfit.drawImage(image,...region,0,0,512,512);region=[187,205,186,247];
 }
 if(item.category==='shoes'){
  // These files are wearable animation sheets, not shop icons. Reuse the
  // shoe-only mask so trousers and the six little avatars never enter a card.
  source=document.createElement('canvas');source.width=source.height=512;
  drawShoeLayer(source.getContext('2d'),image,0);
  region=[166,438,232,74];
 }
 const[x,y,w,h]=region,scale=Math.min((canvas.width-20)/w,(canvas.height-20)/h);
 ctx.drawImage(source,x,y,w,h,(canvas.width-w*scale)/2,(canvas.height-h*scale)/2,w*scale,h*scale);
}
