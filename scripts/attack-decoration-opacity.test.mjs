import test from 'node:test';
import assert from 'node:assert/strict';
import {attackDecorationOpacity} from '../outputs/sky-island-preview/rig/registeredWeaponPose.mjs';

test('decorations fade smoothly only during a strike and recover fully',()=>{
 for(const id of ['wooden-spirit-sword','jade-training-axe','jade-flute']){
  for(const rear of [false,true]){
   for(const p of [0,1])assert.deepEqual(attackDecorationOpacity(id,p,true,rear),{aura:1,back:1});
   assert.deepEqual(attackDecorationOpacity(id,.5,false,rear),{aura:1,back:1});
   let previous=attackDecorationOpacity(id,0,true,rear);
   for(let n=1;n<=100;n++){
    const value=attackDecorationOpacity(id,n/100,true,rear);
    assert.ok(value.aura>=.58&&value.aura<=1);
    assert.ok(value.back>=.70&&value.back<=1);
    if(!rear)assert.equal(value.back,1);
    assert.ok(Math.abs(value.aura-previous.aura)<.03);
    previous=value;
   }
  }
 }
});

test('trident, absent weapons and invalid progress retain existing appearance',()=>{
 for(const id of ['cloud-trident',undefined])for(const p of [0,.2,.5,.8,1])
  assert.deepEqual(attackDecorationOpacity(id,p,true,true),{aura:1,back:1});
 assert.deepEqual(attackDecorationOpacity('practice',NaN,true,true),{aura:1,back:1});
});
