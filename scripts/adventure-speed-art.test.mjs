import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import sharp from 'sharp';
import {once} from 'node:events';
import {storyLevels,storyWords} from '../src/modules/PhraseAdventure/storyTrail.mjs';
import {createIslandServer} from '../outputs/sky-island-preview/server.mjs';
import {animationStems,islandEntranceWebP,terrainDeliveryStems,losslessRigDeliveryStems} from '../outputs/sky-island-preview/rig/entryAtlas.mjs';
import {islandEntryImages} from './island-entry-images.mjs';

const publicFile=url=>new URL('../public'+url,import.meta.url);
test('every map illustration has its own small WebP; lesson art stays separate',async()=>{
 const words=new Set(storyLevels.flatMap(level=>level.beats.slice(0,3).map(beat=>beat.word).filter(word=>!storyWords[word].image.includes('/lantern-life-v1/')&&!storyWords[word].image.includes('/lantern-phonics-v1/'))));
 for(const word of words){
  const url='/assets/cultivation/lantern-map-v1/'+word+'.webp';
  const bytes=await fs.readFile(publicFile(url)),image=await sharp(bytes).metadata();
  assert.notEqual(url,storyWords[word].image);
  assert.ok(bytes.length<=32000,url);assert.ok(image.width<=192&&image.height<=192,url);assert.equal(image.format,'webp');
 }
});

test('terrain and animated sprites keep their geometry and alpha with a PNG fallback',async()=>{
 const server=createIslandServer({assetRoot:null});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 try{
  for(const stem of [...terrainDeliveryStems,...animationStems]){
   const url='/assets/'+stem+'.png';
   const [before,after]=await Promise.all([fs.readFile(publicFile(url)),fs.readFile(publicFile(islandEntryImages[url]))]);
   assert.ok(after.length<before.length*.5,url);
   const alpha=bytes=>sharp(bytes).ensureAlpha().extractChannel(3).raw().toBuffer({resolveWithObject:true});
   const [a,b]=await Promise.all([alpha(before),alpha(after)]);
   assert.deepEqual(b.info,a.info,url);assert.ok(b.data.equals(a.data),url);
   for(const format of ['webp','png']){
    const response=await fetch(`http://127.0.0.1:${server.address().port}${url}`,{method:'HEAD',headers:{Accept:'image/'+format}});
    assert.equal(response.status,200,url);
    assert.equal(response.headers.get('content-type'),'image/'+format,url);
    assert.equal(response.headers.get('vary'),'Accept',url);
    assert.equal(Number(response.headers.get('content-length')),(format==='webp'?after:before).length,url);
   }
  }
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});

test('both map entrances have small, transparent images on the standalone server',async()=>{
 const server=createIslandServer({assetRoot:null});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 try{
  for(const url of Object.values(islandEntranceWebP)){
   const response=await fetch(`http://127.0.0.1:${server.address().port}${url}`);
   assert.equal(response.status,200,url);
   const bytes=Buffer.from(await response.arrayBuffer()),image=await sharp(bytes).metadata();
   assert.ok(bytes.length<100000&&image.hasAlpha&&image.width<=480&&image.height<=480,url);
  }
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});

test('large standalone modules transfer compressed without changing Javascript bytes',async()=>{
 const server=createIslandServer({assetRoot:null});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 try{
  const url=`http://127.0.0.1:${server.address().port}/rig/characterIdentityFits.mjs`;
  const [gzip,identity]=await Promise.all(['gzip','gzip;q=0, identity'].map(value=>fetch(url,{headers:{'Accept-Encoding':value}})));
  assert.equal(gzip.headers.get('content-encoding'),'gzip');assert.equal(identity.headers.get('content-encoding'),null);
  assert.equal(gzip.headers.get('vary'),'Accept-Encoding');assert.equal(identity.headers.get('vary'),'Accept-Encoding');
  assert.equal(await gzip.text(),await identity.text());
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});

test('opening rig WebP preserves every visible color and alpha sample at the same sprite coordinates',async()=>{
 const server=createIslandServer({assetRoot:null});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 try{
  for(const stem of losslessRigDeliveryStems){
   const url='/assets/'+stem+'.png',target=islandEntryImages[url];
   const original=await fs.readFile(publicFile(url)),webp=await fs.readFile(publicFile(target));
   assert.ok(webp.length<original.length,url);
   const read=bytes=>sharp(bytes).ensureAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true});
   const [a,b]=await Promise.all([read(original),read(webp)]);
   assert.deepEqual(a.info,b.info,url);
   for(let i=0;i<a.data.length;i+=4){
    const alpha=a.data[i+3];
    if(alpha!==b.data[i+3]||(alpha&&(a.data[i]!==b.data[i]||a.data[i+1]!==b.data[i+1]||a.data[i+2]!==b.data[i+2])))assert.fail(`${url}: changed pixel at ${i/4}`);
   }
   const endpoint=`http://127.0.0.1:${server.address().port}${url}`;
   const [accepted,fallback]=await Promise.all(['webp','png'].map(format=>fetch(endpoint,{headers:{Accept:'image/'+format}})));
   assert.equal(accepted.headers.get('content-type'),'image/webp',url);
   assert.equal(fallback.headers.get('content-type'),'image/png',url);
   assert.equal(accepted.headers.get('vary'),'Accept',url);
   assert.ok(Buffer.from(await accepted.arrayBuffer()).equals(webp),url);
   assert.ok(Buffer.from(await fallback.arrayBuffer()).equals(original),url);
  }
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
