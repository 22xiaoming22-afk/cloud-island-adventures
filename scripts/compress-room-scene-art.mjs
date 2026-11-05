// Offline delivery conversion only; never overwrite authored PNGs or touch saves.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {roomSceneStems} from '../outputs/sky-island-preview/rig/entryAtlas.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
if(!process.argv.includes('--write'))throw Error('Pass --write to generate the four delivery copies.');
for(const stem of roomSceneStems){
 const source=path.join(root,'public/assets',stem+'.png');
 const target=path.join(root,'public/assets/island-entry-v1',stem.replaceAll('/','--')+'.webp');
 const lossless=!stem.startsWith('room/backgrounds/');
 const input=await fs.readFile(source);
 const output=await sharp(input).webp(lossless?{lossless:true,effort:4}:{quality:88,alphaQuality:100,smartSubsample:true,effort:4}).toBuffer();
 const original=await sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const candidate=await sharp(output).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 if(JSON.stringify(original.info)!==JSON.stringify(candidate.info))throw Error('Geometry changed: '+stem);
 for(let i=0;i<original.data.length;i+=4){
  if(original.data[i+3]!==candidate.data[i+3])throw Error('Alpha changed: '+stem);
  if(lossless&&original.data[i+3]&&[0,1,2].some(c=>original.data[i+c]!==candidate.data[i+c]))throw Error('Visible pixels changed: '+stem);
 }
 if(output.length>=input.length)throw Error('Delivery copy is not smaller: '+stem);
 await fs.mkdir(path.dirname(target),{recursive:true});
 await fs.writeFile(target,output);
 console.log(JSON.stringify({stem,lossless,originalBytes:input.length,deliveryBytes:output.length}));
}
