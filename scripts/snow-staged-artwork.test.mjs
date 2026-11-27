import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {once} from 'node:events';
import sharp from 'sharp';
import {createIslandServer} from '../outputs/sky-island-preview/server.mjs';
import {newSnowRun,newSnowHallRun} from '../outputs/sky-island-preview/cave/snowIsland.mjs';
import {snowDeliveryImages,snowEntryArtwork,snowApproachArtwork,loadConnectedSnowArtwork,prepareSnowVisit} from '../outputs/sky-island-preview/rig/snowPreparation.mjs';
import {snowMotionPlacement} from '../outputs/sky-island-preview/rig/snowMotion.mjs';
import {SNOW_MOTION_FITS} from '../outputs/sky-island-preview/rig/snowMotionFits.mjs';
import {islandEntryImages} from './island-entry-images.mjs';

test('camp, Ice Gate and boss routes only prepare the nearby stage',()=>{
 const camp=newSnowRun(5),hall=newSnowHallRun(5),entry=snowEntryArtwork(camp),hallEntry=snowEntryArtwork(hall);
 assert.ok(entry.includes('ground-soft')&&entry.includes('snow-puff-walk'));
 for(const id of ['ground','hall-ground','snow-king','snow-king-walk']){
  assert.ok(!entry.includes(id),id+' does not block camp');
  assert.ok(!snowApproachArtwork(camp).includes(id),id+' does not compete with camp');
 }
 camp.hero={x:53,y:25};
 const approach=snowApproachArtwork(camp);
 for(const id of [...hallEntry,'portal','snow-king','snow-king-walk'])assert.ok(approach.includes(id),id+' is ready on approach');
 assert.ok(!hallEntry.includes('ground-soft')&&!hallEntry.includes('snow-king'));
 hall.hero={x:28,y:7};
 assert.ok(snowEntryArtwork(hall).includes('snow-king-walk'));
});

test('pending walk keeps the real creature visible, with its original action poses',()=>{
 const im={naturalWidth:1536,naturalHeight:1024},enemy={kind:'snow-puff',moving:true,walk:1};
 const args=[{x:20,y:30},100,0,{'snow-puff':im},SNOW_MOTION_FITS];
 assert.deepEqual(snowMotionPlacement(enemy,...args).pose,{bank:'action',frame:0});
 assert.deepEqual(snowMotionPlacement({...enemy,warn:.5},...args).pose,{bank:'action',frame:3});
});

test('connected Snow Island and Ice Hall can open before optional walk frames download',async()=>{
 for(const run of [newSnowRun(5),newSnowHallRun(5)]){
  const requests=[];
  assert.equal(await loadConnectedSnowArtwork(run,async id=>{
   requests.push(id);
   return id.endsWith('-walk')?new Promise(()=>{}):true;
  },50),true);
  assert.ok(requests.includes(run.layout.id==='snow-hall'?'hall-ground':'ground-soft'));
  assert.ok(requests.every(id=>!id.endsWith('-walk')));
 }
});

test('connected snow preparation times out and can retry a missing essential image',async()=>{
 const run=newSnowRun(5);
 assert.equal(await loadConnectedSnowArtwork(run,id=>id==='ground-soft'?new Promise(()=>{}):true,5),false);
 assert.equal(await loadConnectedSnowArtwork(run,async id=>id!=='ground-soft'),false);
 assert.equal(await loadConnectedSnowArtwork(run,async()=>true),true);
});

test('a failed or cancelled loading stage does not release the scene',async()=>{
 const prepareBody=()=>assert.fail('character preparation should not start');
 assert.equal((await prepareSnowVisit({loadArt:async()=>false,prepareBody})).reason,'artwork');
 assert.equal((await prepareSnowVisit({loadArt:async()=>true,prepareBody,cancelled:()=>true})).reason,'cancelled');
});

test('snow WebP keeps all 20 canvas dimensions and alpha masks; Next and preview agree',async()=>{
 const asset=url=>new URL('../public'+url,import.meta.url);
 assert.equal(Object.keys(snowDeliveryImages).length,20);
 for(const [url,webp] of Object.entries(snowDeliveryImages)){
  assert.equal(webp,islandEntryImages[url]);
  const [pngBytes,webpBytes]=await Promise.all([fs.readFile(asset(url)),fs.readFile(asset(webp))]);
  assert.ok(webpBytes.length<pngBytes.length*.4,url);
  const read=bytes=>sharp(bytes).ensureAlpha().extractChannel(3).raw().toBuffer({resolveWithObject:true});
  const [png,next]=await Promise.all([read(pngBytes),read(webpBytes)]);
  assert.deepEqual(next.info,png.info,url);
  assert.ok(next.data.equals(png.data),url+' alpha');
 }
 const server=createIslandServer({networkPreview:true,assetRoot:null});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 try{
  for(const url of Object.keys(snowDeliveryImages))for(const format of ['webp','png']){
   const response=await fetch(`http://127.0.0.1:${server.address().port}${url}`,{method:'HEAD',headers:{Accept:'image/'+format}});
   assert.equal(response.status,200,url);
   assert.equal(response.headers.get('content-type'),'image/'+format,url);
   assert.equal(response.headers.get('vary'),'Accept',url);
   assert.equal(Number(response.headers.get('content-length')),(await fs.stat(asset(format==='webp'?snowDeliveryImages[url]:url))).size,url);
  }
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
