import {statSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import {encounters} from '../outputs/sky-island-preview/rig/encounters.mjs';
import {COASTAL_CREATURES} from '../outputs/sky-island-preview/rig/coastalWildlife.mjs';
import {fileURLToPath} from 'node:url';

test('each listed land and sky creature uses a small, separate guide thumbnail',async()=>{
 const ids=[...Object.keys(encounters).filter(id=>!encounters[id].skyOnly),...Object.keys(COASTAL_CREATURES)];
 let bytes=0;
 for(const id of ids){
  const file=fileURLToPath(new URL('../public/assets/cultivation/field-guide-v1/'+id+'.webp',import.meta.url));
  const {format,width,height}=await sharp(file).metadata(),size=statSync(file).size;
  assert.equal(format,'webp',id);
  assert.ok(Math.max(width,height)<=128&&Math.min(width,height)>0,id);
  assert.ok(size<=12*1024,id);
  bytes+=size;
 }
 assert.ok(bytes<165*1024);
});
