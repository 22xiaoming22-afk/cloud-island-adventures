// Resize existing illustrations for the guide; do not modify combat artwork.
import sharp from 'sharp';
import fs from 'node:fs/promises';
import {encounters} from '../outputs/sky-island-preview/rig/encounters.mjs';
import {encounterCrop} from '../outputs/sky-island-preview/rig/encounterPose.mjs';
import {COASTAL_CREATURES} from '../outputs/sky-island-preview/rig/coastalWildlife.mjs';
const path=url=>new URL('../public'+url,import.meta.url);
const folder='/assets/cultivation/field-guide-v1/';
await fs.mkdir(path(folder),{recursive:true});
const jobs=[
 ...Object.entries(encounters).filter(([,def])=>!def.skyOnly).map(([kind,def])=>[kind,`/assets/cultivation/cloudhaven-${kind}-v1.png`,!def.singleArt]),
 ...Object.entries(COASTAL_CREATURES).map(([kind,def])=>[kind,def.portrait,false]),
];
for(const [kind,source,sheet] of jobs){
 let image=sharp(path(source).pathname);
 if(sheet){
  const {width,height}=await image.metadata();
  const {x,y,w,h}=encounterCrop(kind,0,width,height);
  image=sharp(await image.extract({left:x,top:y,width:w,height:h}).png().toBuffer());
 }
 await image.resize(128,128,{fit:'inside',withoutEnlargement:true}).webp({quality:77}).toFile(path(folder+kind+'.webp').pathname);
}
