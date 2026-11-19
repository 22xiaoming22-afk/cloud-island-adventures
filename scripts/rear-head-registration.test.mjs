import test from 'node:test';
import assert from 'node:assert/strict';
import {rearHeadScale} from '../outputs/sky-island-preview/rig/rearHeadRegistration.mjs';
test('rear head scale uses the outfit width without enlarging or warping a head',()=>{
 const canonical={w:179,h:185};
 const region={h:171,outline:[{x:100,y:0},{x:301,y:171}]};
 const scale=rearHeadScale(region,canonical);
 assert.ok(Math.abs(scale-179*1.02/201)<1e-10);
 assert.equal(rearHeadScale({...region,outline:[{x:100,y:0},{x:260,y:171}]},canonical),1);
 assert.equal(rearHeadScale(undefined,canonical),1);
 assert.equal(rearHeadScale(region,undefined),1);
});
