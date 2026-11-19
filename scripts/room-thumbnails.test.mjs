import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import sharp from 'sharp';
import {progressTestModules} from './server-progress-test-loader.mjs';
const {catalog:{ROOM_AVATARS,ROOM_ACCESSORIES,ROOM_BACKGROUNDS}}=progressTestModules();
const dir=new URL('../public/assets/room/room-preview-v1/',import.meta.url);
const original=url=>new URL('../public'+url,import.meta.url);
test('complete My Room catalogue has compact, decodable static art',async()=>{
 const all=[...ROOM_AVATARS,...ROOM_ACCESSORIES];
 for(const item of all){
  const file=new URL(item.id+'.webp',dir),encoded=await fs.readFile(file),meta=await sharp(encoded).metadata();
  assert.equal(meta.format,'webp',item.id);
  assert(meta.width>0&&meta.width<=240&&meta.height>0&&meta.height<=328,item.id);
  assert(encoded.length<=85000,item.id);
  assert((await fs.stat(original(item.image))).size>0,item.id+' original asset retained');
 }
});
test('smaller room entry backdrops keep the same displayed composition',async()=>{
 const defaultRoom=ROOM_BACKGROUNDS[0],limit=450000;
 for(const source of [defaultRoom.shell,defaultRoom.distance]){
  const stem=source.split('/').at(-1).replace(/\.png$/,'');
  const encoded=await fs.readFile(new URL('scene-'+stem+'.webp',dir)),old=await sharp(await fs.readFile(original(source))).metadata(),next=await sharp(encoded).metadata();
  assert(encoded.length<limit);
  assert(Math.abs(old.width/old.height-next.width/next.height)<.004);
 }
});
