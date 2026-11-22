import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {progressTestModules} from './server-progress-test-loader.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const {catalog:{ROOM_DECORATIONS,ROOM_BACKGROUNDS},furniture:{furnitureImage,furnitureThumbnail}}=progressTestModules();
const sources=new Set(ROOM_BACKGROUNDS.flatMap(({id})=>ROOM_DECORATIONS.map(item=>furnitureImage(id,item.id))));
const targets=new Set();
let before=0,after=0;
for(const source of [...sources].sort()){
 const url=furnitureThumbnail(source);
 if(!url||targets.has(url))throw Error('Ambiguous furniture card: '+source);
 targets.add(url);
 const input=path.join(root,'public',source),output=path.join(root,'public',url);
 const bytes=await sharp(input,{failOn:'error'}).resize({width:192,height:192,fit:'inside',withoutEnlargement:true}).webp({quality:78,alphaQuality:85}).toBuffer();
 if(bytes.length>22000)throw Error('Furniture preview exceeds the per-card budget: '+source);
 await fs.mkdir(path.dirname(output),{recursive:true});
 await fs.writeFile(output,bytes);
 before+=(await fs.stat(input)).size;after+=bytes.length;
}
console.log(targets.size+' furniture previews: '+before+' → '+after+' bytes (full source vs catalogue art, not per visit).');
