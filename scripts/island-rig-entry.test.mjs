import assert from 'node:assert/strict';
import test from 'node:test';
import {prepareRig} from '../outputs/sky-island-preview/rig/rigPreparation.mjs';

test('entry and background together still prepare every original pose exactly once',async()=>{
 const old=globalThis.document;
 globalThis.document={createElement(){const canvas={dataset:{}};canvas.getContext=()=>({canvas,clearRect(){}});return canvas;}};
 try{
  const run=async stage=>{const poses=[];const result=await prepareRig((c,p,size,l,w,moving,face,time,phase,hurt,walk,side,motion)=>{
   c.canvas.dataset.rigReady='true';poses.push(JSON.stringify([motion.facing,moving,phase,hurt,walk,motion.airborne]));
  },{},'practice',()=>false,stage);assert.equal(result.ready,true);return poses;};
  const entry=await run('entry'),rest=await run('remaining'),all=await run('all');
  assert.equal(entry.length,3);assert.equal(all.length,44);
  assert.deepEqual([...entry,...rest].sort(),all.sort());
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old;}
});
