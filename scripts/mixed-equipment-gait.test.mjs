import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mixedStrideLifts} from '../outputs/sky-island-preview/rig/adventureRig.mjs';

test('mixed gear step moves only one boot at a time and settles without switching frames',()=>{
 for(const side of [false,true]){
  const height=side?26:30;
  assert.deepEqual(mixedStrideLifts(1,1,side),[0,height]);
  assert.deepEqual(mixedStrideLifts(3,1,side),[height,0]);
  assert.deepEqual(mixedStrideLifts(1,.25,side),[0,height/4]);
  assert.deepEqual(mixedStrideLifts(1,0,side),[0,0]);
  assert.deepEqual(mixedStrideLifts(NaN,Infinity,side),[0,0]);
  for(let i=0;i<80;i++){
   const a=mixedStrideLifts(i/20,1,side),b=mixedStrideLifts((i+1)/20,1,side);
   assert.equal(a[0]*a[1],0);
   assert.ok(Math.max(...a.map((value,j)=>Math.abs(value-b[j])))<3);
  }
 }
});
