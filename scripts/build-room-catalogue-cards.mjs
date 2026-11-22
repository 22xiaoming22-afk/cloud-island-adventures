import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {progressTestModules} from './server-progress-test-loader.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const {catalogueThumbnail,rooms,friends}=progressTestModules().roomCatalogueArtwork();
const targets=new Set();
for(const [group,sources,width,height,budget] of [['rooms',rooms,480,290,60000],['friends',friends,224,224,35000]]){
 let originalBytes=0,cardBytes=0;
 for(const source of [...new Set(sources)].sort()){
  const url=catalogueThumbnail(source);
  if(!url||targets.has(url))throw Error('Ambiguous room thumbnail: '+source);
  targets.add(url);
  const input=path.join(root,'public',source),output=path.join(root,'public',url);
  const bytes=await sharp(input,{failOn:'error'}).resize({width,height,fit:'inside',withoutEnlargement:true}).webp({quality:group==='rooms'?74:78,alphaQuality:85}).toBuffer();
  if(bytes.length>budget)throw Error('Room card exceeds its budget: '+source+' ('+bytes.length+')');
  await fs.mkdir(path.dirname(output),{recursive:true});
  await fs.writeFile(output,bytes);
  originalBytes+=(await fs.stat(input)).size;cardBytes+=bytes.length;
 }
 console.log(group+': '+new Set(sources).size+' cards; '+originalBytes+' → '+cardBytes+' bytes (source art vs cards, not per visit)');
}
