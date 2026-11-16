import test from 'node:test';
import assert from 'node:assert/strict';
import {equipmentAttackFrame,equipmentGesture,articulatedHandTarget,woodenSwordChop} from '../outputs/sky-island-preview/rig/equipmentAction.mjs';
import {registeredAccessoryHead} from '../outputs/sky-island-preview/rig/adventureRig.mjs';

test('all eight attack keys are stable and the wooden chop lowers the blade after the windup',()=>{
 const keys=new Set(Array.from({length:100},(_,i)=>equipmentAttackFrame(i/100).index));
 assert.deepEqual([...keys],[0,1,2,3,4,5,6,7]);
 assert.equal(equipmentAttackFrame(.46).progress,.46);
 assert.equal(equipmentAttackFrame(.59).progress,.60);
 assert.ok(woodenSwordChop(.60).y>woodenSwordChop(.28).y);
});

test('rear trident follows its thrust axis and then returns to its exact grip',()=>{
 assert.equal(equipmentGesture('cloud-trident'),'thrust');
 const hand={x:120,y:350},shoulder={x:140,y:229};
 const grip=progress=>articulatedHandTarget({weapon:'cloud-trident',rear:true,progress,frame:0},hand,shoulder);
 assert.equal(grip(.46).x,hand.x);
 assert.ok(grip(.46).y<grip(.28).y);
 assert.deepEqual(grip(1),hand);
});

test('headwear and halos share the actual armor head registration and gait baseline',()=>{
 const id='waterfall-jade-armor';
 const front=registeredAccessoryHead(id,0,0,0),rear=registeredAccessoryHead(id,2,2,0);
 assert.ok(front&&rear);
 assert.notDeepEqual(front,rear);
 const rearStep=registeredAccessoryHead(id,2,5,0),lifted=registeredAccessoryHead(id,2,5,15);
 assert.deepEqual(lifted,{x:rearStep.x,y:rearStep.y+15});
 assert.equal(registeredAccessoryHead('unknown',0,0,0),undefined);
});
