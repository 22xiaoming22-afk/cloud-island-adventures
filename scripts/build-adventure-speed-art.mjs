// Offline copies derived from existing art; originals are never overwritten.
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {terrainDeliveryStems} from '../outputs/sky-island-preview/rig/entryAtlas.mjs';
import {storyLevels,storyWords} from '../src/modules/PhraseAdventure/storyTrail.mjs';

const publicFile=path=>new URL('../public'+path,import.meta.url);
if(!process.argv.includes('--write'))throw Error('Pass --write to build delivery art.');
const dir='/assets/cultivation/lantern-map-v1/';
await fs.mkdir(publicFile(dir),{recursive:true});
const words=[...new Set(storyLevels.flatMap(level=>level.beats.slice(0,3).map(beat=>beat.word)))];
for(const word of words){
 if(!/^[a-z]+$/.test(word))throw Error('Unexpected map illustration ID: '+word);
 await sharp(fileURLToPath(publicFile(storyWords[word].image)),{failOn:'error'}).resize(192,192,{fit:'inside',withoutEnlargement:true})
  .webp({quality:79,alphaQuality:95}).toFile(fileURLToPath(publicFile(dir+word+'.webp')));
}
for(const stem of terrainDeliveryStems){
 // The cave already has its verified delivery files. Do not replace them.
 if(stem.startsWith('cultivation/cave-'))continue;
 const original=await fs.readFile(publicFile('/assets/'+stem+'.png'));
 const webp=await sharp(original).webp({quality:87,alphaQuality:100,smartSubsample:true,effort:5}).toBuffer();
 if(webp.length>=original.length)throw Error('Delivery art is not smaller: '+stem);
 await fs.writeFile(publicFile('/assets/island-entry-v1/'+stem.replaceAll('/','--')+'.webp'),webp);
 console.log(stem,original.length,'→',webp.length);
}
console.log(words.length,'Lantern Trail map illustrations');
