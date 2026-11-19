import test from 'node:test';
import assert from 'node:assert/strict';
import {woodenDepthStroke,woodenShoulderPose} from '../outputs/sky-island-preview/rig/registeredWeaponPose.mjs';
test('blue robe wooden sword lifts the whole painted arm around its shoulder',()=>{
 for(const [hand,center]of [[{x:243,y:334},240],[{x:357,y:295},260],[{x:330,y:302},247],[{x:323,y:297},252]]){
  const shoulder={x:center+20,y:229};
  const pose=woodenShoulderPose('wooden-spirit-sword',.25,hand,shoulder,center,true);
  assert.deepEqual(pose.pivot,shoulder);
  assert.ok(pose.grip.y<shoulder.y);
  assert.ok(pose.grip.x<shoulder.x-45);
  assert.ok(Math.abs(Math.hypot(hand.x-shoulder.x,hand.y-shoulder.y)-Math.hypot(pose.grip.x-shoulder.x,pose.grip.y-shoulder.y))<1e-8);
  assert.ok(pose.polygon.every(([,y])=>y>211&&y<365));
  for(const p of [0,1])assert.equal(woodenShoulderPose('practice',p,hand,shoulder,center,true),null);
  assert.equal(woodenShoulderPose('cloud-trident',.25,hand,shoulder,center,true),null);
 }
});

test('front and rear shoulders raise each painted arm outwards without changing its length',()=>{
 for(const [hand,shoulder,center]of [
  [{x:199,y:332},{x:211,y:229},280],
  [{x:194,y:325},{x:214,y:229},280],
  [{x:340,y:330},{x:320,y:229},256],
 ]){
  for(const id of ['practice','wooden-spirit-sword']){
   const pose=woodenShoulderPose(id,.25,hand,shoulder,center,false);
   assert.ok(pose.grip.y<shoulder.y);
   assert.ok(Math.abs(pose.grip.x-shoulder.x)<1e-8);
   assert.ok(Math.abs(Math.hypot(hand.x-shoulder.x,hand.y-shoulder.y)-Math.hypot(pose.grip.x-shoulder.x,pose.grip.y-shoulder.y))<1e-8);
   for(const p of [0,1])assert.equal(woodenShoulderPose(id,p,hand,shoulder,center,false),null);
  }
 }
});

test('north and south sword contacts point at the facing target, never screen-left',()=>{
 for(const rear of [false,true])for(const p of [.50,.60,.70]){
  const pose=woodenDepthStroke(p,rear);
  assert.ok(Math.abs(Math.cos(pose.direction))<1e-8);
  assert.equal(Math.sign(Math.sin(pose.direction)),rear?-1:1);
 }
});
