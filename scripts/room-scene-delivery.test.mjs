import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {once} from 'node:events';
import sharp from 'sharp';
import {roomSceneStems} from '../outputs/sky-island-preview/rig/entryAtlas.mjs';
import {islandEntryImages} from './island-entry-images.mjs';
import {createIslandServer} from '../outputs/sky-island-preview/server.mjs';
import nextConfig from '../next.config.mjs';

const publicFile=url=>new URL('../public'+url,import.meta.url);
test('four delivery copies preserve dimensions and alpha; equipment remains lossless',async()=>{
 assert.equal(roomSceneStems.length,4);
 for(const stem of roomSceneStems){
  const url='/assets/'+stem+'.png',target=islandEntryImages[url];
  assert.ok(target,stem);
  const input=await fs.readFile(publicFile(url)),output=await fs.readFile(publicFile(target));
  assert.ok(output.length<input.length,stem+' must be smaller');
  const a=await sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const b=await sharp(output).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual(a.info,b.info,stem+' frame geometry');
  const lossless=!stem.startsWith('room/backgrounds/');
  let alphaChanges=0,visibleChanges=0;
  for(let i=0;i<a.data.length;i+=4){
   if(a.data[i+3]!==b.data[i+3])alphaChanges++;
   if(a.data[i+3]&&[0,1,2].some(c=>a.data[i+c]!==b.data[i+c]))visibleChanges++;
  }
  assert.equal(alphaChanges,0,stem+' alpha');
  if(lossless)assert.equal(visibleChanges,0,stem+' visible RGB');
 }
});

test('Next delivery keeps original URLs with WebP negotiation and cache separation',async()=>{
 const {beforeFiles}=await nextConfig.rewrites(),headers=await nextConfig.headers();
 for(const stem of roomSceneStems){
  const url='/assets/'+stem+'.png',rule=beforeFiles.find(r=>r.source===url);
  assert.equal(rule.destination,islandEntryImages[url]);
  assert.ok(rule.has.some(h=>h.type==='header'&&h.key==='accept'&&h.value.includes('image/webp')));
  assert.ok(headers.some(h=>h.source===url&&h.headers.some(v=>v.key==='Vary'&&v.value==='Accept')));
 }
});

test('standalone preview serves the exact smaller bytes and keeps PNG fallback',async()=>{
 const server=createIslandServer({networkPreview:true});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 try{
  const base='http://127.0.0.1:'+server.address().port;
  for(const stem of roomSceneStems){
   const url='/assets/'+stem+'.png';
   for(const webp of [true,false]){
    const response=await fetch(base+url,{headers:{Accept:webp?'image/webp':'image/png'}});
    assert.equal(response.status,200,url);
    assert.equal(response.headers.get('content-type'),webp?'image/webp':'image/png');
    assert.equal(response.headers.get('vary'),'Accept');
    assert.deepEqual(Buffer.from(await response.arrayBuffer()),await fs.readFile(publicFile(webp?islandEntryImages[url]:url)));
   }
  }
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
