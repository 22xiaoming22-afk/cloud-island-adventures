import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';

// This publishes catalogue previews only. Never overwrite an original atlas.
const root=fileURLToPath(new URL('../',import.meta.url));
const source=process.argv[2]?path.resolve(process.argv[2]):root;
const output=process.argv[3]?path.resolve(process.argv[3]):source;
const {progressTestModules}=await import(path.join(source,'scripts/server-progress-test-loader.mjs'));
const {catalog:{ROOM_AVATARS,ROOM_ACCESSORIES}}=progressTestModules();
const fits=JSON.parse(await fs.readFile(path.join(source,'src/modules/Room/outfitThumbnailFits.json'),'utf8'));
const dir=path.join(output,'public/assets/room/room-preview-v1');
const entries=[...ROOM_AVATARS.map(item=>({...item,slot:'outfit'})),...ROOM_ACCESSORIES];
if(new Set(entries.map(x=>x.id)).size!==entries.length)throw Error('Duplicate room item ID');
await fs.mkdir(dir,{recursive:true});
const alpha=(viewBox,polygons)=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="${viewBox}">${polygons.map(points=>`<polygon points="${points}" fill="white"/>`).join('')}</svg>`);
const shoeMask=alpha('0 0 512 512',['213,448 258,453 269,512 178,512 178,473','306,450 349,446 390,480 390,512 303,512']);
const crowns=new Map([['leaf-headband',0],['cloud-crown',1],['moon-tiara',0],['phoenix-circlet',1]]);
const inputPath=(url)=>{
 if(!/^\/assets\/room\/[\w/-]+\.(png|webp|jpe?g)$/.test(url))throw Error('Unexpected room image');
 return path.join(source,'public'+url);
};
let before=0,after=0;
for(const item of entries){
 if(!/^[a-z0-9][a-z0-9-]*$/.test(item.id))throw Error('Invalid room item ID');
 const input=inputPath(item.image);
 before+=(await fs.stat(input)).size;
 let image=sharp(input,{failOn:'error'});
 const {width,height}=await image.metadata();
 if(!width||!height)throw Error('Missing image size: '+item.id);
 if(item.slot==='outfit'){
  const fit=fits[item.id];
  if(fit?.image!==item.image||fit.width!==width||fit.height!==height)throw Error('Missing registered outfit crop: '+item.id);
  const [left,top,w,h]=fit.bounds.map(Math.round);
  image=image.extract({left,top,width:w,height:h});
 }else if(item.slot==='shoes'){
  const first=await image.extract({left:0,top:0,width:Math.floor(width/3),height:Math.floor(height/2)})
   .resize(512,512,{fit:'fill'}).ensureAlpha().png().toBuffer();
  const clipped=await sharp(first).composite([{input:shoeMask,blend:'dest-in'}]).png().toBuffer();
  image=sharp(clipped).extract({left:177,top:443,width:217,height:69});
 }else if(crowns.has(item.id)){
  image=image.extract({left:0,top:Math.floor(height/2)*crowns.get(item.id),width:Math.floor(width/2),height:Math.floor(height/2)});
 }
 const result=await image.resize({width:240,height:328,fit:'inside',withoutEnlargement:true}).webp({quality:81,alphaQuality:90}).toBuffer();
 if(result.length>85000)throw Error('Oversized catalogue preview: '+item.id);
 after+=result.length;await fs.writeFile(path.join(dir,item.id+'.webp'),result);
}
for(const file of ['jade-empty-v5','mountain-distance-v3']){
 const dst=path.join(dir,'scene-'+file+'.webp');
 const input=inputPath('/assets/room/backgrounds/'+file+'.png');
 const data=await sharp(input).resize({width:1440,withoutEnlargement:true}).webp({quality:84,alphaQuality:93}).toBuffer();
 await fs.writeFile(dst,data);
 console.log(file+': '+(await fs.stat(input)).size+' → '+data.length+' bytes');
}
console.log(entries.length+' thumbnails: '+before+' → '+after+' bytes (sum across catalogue cards, not one page load)');
