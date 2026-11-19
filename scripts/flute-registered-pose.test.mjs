import test from 'node:test';
import assert from 'node:assert/strict';
import {createFluteSleeves,drawFluteBody,fluteLean} from '../outputs/sky-island-preview/rig/flutePose.mjs';

test('flute pose has a directional lift, lean and recovery without a sprite-scale change',()=>{
 for(const [dir,sign] of [['left',-1],['right',1],['front',1],['back',-1]]){
  assert.equal(Math.abs(fluteLean(0,dir)),0);
  assert.ok(sign*fluteLean(.46,dir)>.03);
  assert.ok(Math.abs(fluteLean(.8,dir))<Math.abs(fluteLean(.46,dir)));
  assert.equal(Math.abs(fluteLean(1,dir)),0);
 }
 const log=[],context=Object.fromEntries(['save','restore','rotate','drawImage'].map(name=>[name,(...a)=>log.push([name,...a])]));
 const figure={};drawFluteBody(context,figure,-768,-752,.056);
 assert.deepEqual(log,[['save'],['rotate',.056],['drawImage',figure,-768,-752],['restore']]);
});

test('when in reach the blow end points to the mouth on the same frame',()=>{
 const mouth={x:195,y:145},hand={x:205,y:330},shoulder={x:205,y:230};
 const p=createFluteSleeves({progress:.46,weapon:'jade-flute',frame:2,rear:false},hand,shoulder,mouth);
 assert.ok(Math.abs(p.grip.x+Math.sin(p.angle)*47.5-mouth.x)<.001);
 assert.ok(Math.abs(p.grip.y-Math.cos(p.angle)*47.5-mouth.y)<.001);
 assert.deepEqual(p.map(hand),p.grip);
});

test('flute leaves the chest core, collar and legs unchanged and the cuff follows its grip',()=>{
 const wrist={x:206,y:330},shoulder={x:205,y:230};
 const sleeve=createFluteSleeves({progress:.46,weapon:'jade-flute',frame:0,rear:false},wrist,shoulder);
 for(const p of [{x:280,y:200},{x:290,y:256},{x:250,y:315},{x:220,y:384},{x:220,y:465}])assert.equal(sleeve.map(p),p);
 assert.ok(sleeve.grip.y<wrist.y-30);
 assert.deepEqual(sleeve.map(wrist),sleeve.grip);
});
