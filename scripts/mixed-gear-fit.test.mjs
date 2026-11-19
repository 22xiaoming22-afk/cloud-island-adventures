import test from 'node:test';
import assert from 'node:assert/strict';
import {haloAboveHeadwear,paintedHeadwearTop} from '../outputs/sky-island-preview/rig/mixedGearFit.mjs';
import {createHeadEquipment} from '../outputs/sky-island-preview/rig/headEquipment.mjs';

test('an overhead effect clears tall headwear while short accessories and floor effects stay put',()=>{
 const head={x:275,y:80};
 assert.equal(haloAboveHeadwear('jade-halo','halo',head,30,240),head);
 assert.equal(haloAboveHeadwear('lotus-circle','floor',head,-85,240),head);
 assert.equal(haloAboveHeadwear('star-halo','halo',head,undefined,240),head);
 assert.deepEqual(haloAboveHeadwear('jade-halo','halo',head,-60,240),{x:275,y:0});
 assert.deepEqual(haloAboveHeadwear('crystal-snow-canopy','halo',head,-60,240),{x:275,y:-51});
});

test('halo clearance leaves room at the canvas edge, and follows the actual hat box',async()=>{
 const art={width:256,height:360},record=[];
 const hats=createHeadEquipment(async()=>art);
 hats.get('cloud-chef-toque');
 await Promise.resolve();
 const c={save(){},restore(){},drawImage(...args){record.push(args);}};
 const y=hats.draw(c,'cloud-chef-toque',260,75,138,false,Infinity,.12);
 assert.equal(y,record[0][2]);
 const anchor=haloAboveHeadwear('crystal-snow-canopy','halo',{x:260,y:75},y,240);
 assert.ok(anchor.y<75);
 assert.ok(anchor.y-17<=y-8);
 const tallest=haloAboveHeadwear('crystal-snow-canopy','halo',{x:260,y:75},-350,240);
 assert.equal(tallest.y-127,-237);
});

test('a crown uses its visible cells rather than the surrounding transparent padding',()=>{
 const head={x:260,y:76};
 assert.equal(haloAboveHeadwear('jade-halo','halo',head,head.y+paintedHeadwearTop('moon-tiara',false),240),head);
 for(const side of [false,true]){
  const cloudTop=head.y+paintedHeadwearTop('cloud-crown',side);
  const adjusted=haloAboveHeadwear('jade-halo','halo',head,cloudTop,240);
  assert.equal(adjusted.y-68,cloudTop-8);
 }
});
