import assert from 'node:assert/strict';
import {test} from 'node:test';
import {usesWoodenSwordChop,woodenSwordChop,woodenForearm,woodenStrikeWeight,woodenUpperShift} from '../outputs/sky-island-preview/rig/equipmentAction.mjs';
import {baseEquipmentHead,rearStrideLifts} from '../outputs/sky-island-preview/rig/adventureRig.mjs';

for(const facing of ['front','left','right','back'])test(`wooden sword: ${facing} raises, cuts down and returns to the equipped pose`,()=>{
 const side=facing==='left'||facing==='right',rear=facing==='back';
 const hand={x:side?243:185,y:332},shoulder={x:side?260:211,y:229};
 const sample=phase=>{
  const {grip,pivot,length}=woodenForearm(phase,hand,shoulder),key=woodenSwordChop(phase,rear);
  assert.ok(Math.abs(Math.hypot(grip.x-pivot.x,grip.y-pivot.y)-length)<1e-8,'forearm preserves its length');
  // Approximate reference vector from the PNG grip to its tip.
  const ray=Math.atan2(-.535*1.5,.46)+key.angle;
  return{grip,tipY:grip.y+Math.sin(ray)*150,tipX:grip.x+Math.cos(ray)*150};
 };
 const ready=sample(.28),contact=sample(.46),end=sample(.60);
 for(const phase of [0,.12,.28]){const frame=sample(phase);assert.ok(frame.tipY<frame.grip.y,'first visible blade is already raised');}
 assert.ok(ready.grip.y<contact.grip.y&&contact.grip.y<end.grip.y);
 assert.ok(ready.tipY<contact.tipY&&contact.tipY<end.tipY);
 assert.ok(contact.tipX<contact.grip.x,'edge crosses the outward side of the wrist');
 assert.deepEqual(sample(0).grip,hand);
 assert.deepEqual(sample(1).grip,hand);
 assert.ok(sample(.93).tipY>sample(.93).grip.y,'recovery does not cut upwards a second time');
});

test('rear gait alternates feet and always keeps at least one boot planted',()=>{
 const steps=Array.from({length:12},(_,i)=>rearStrideLifts((i+.1)/3));
 assert.deepEqual(steps[0],[0,0]);
 assert.ok(steps.some(([l,r])=>l===34&&r===0));
 assert.ok(steps.some(([l,r])=>l===0&&r===34));
 assert.ok(steps.every(([l,r])=>l*r===0));
 assert.deepEqual(rearStrideLifts(NaN),[0,0]);
});

test('walking head bounds exclude the coat on Phoenix and Patchwork side strides',()=>{
 for(const id of ['phoenix-robes','patchwork-poncho']){
  const poses=[3,4,5].map(i=>baseEquipmentHead(id,i));
  assert.ok(poses.every(p=>p.neck.y>=172&&p.neck.y<=185&&p.h<184));
  assert.ok(poses[0].neck.x>poses[1].neck.x&&poses[1].neck.x>poses[2].neck.x);
 }
});

test('the dedicated chop does not replace other swords or polearm attacks',()=>{
 for(const id of ['practice','wooden-spirit-sword'])assert.equal(usesWoodenSwordChop(id),true);
 for(const id of ['moon-practice-sword','bamboo-sheath-sword','cloud-trident'])assert.equal(usesWoodenSwordChop(id),false);
});

test('wooden sword transfers weight back, forward at contact, then returns to neutral',()=>{
 assert.equal(Math.abs(woodenStrikeWeight(0)),0);
 assert.ok(woodenStrikeWeight(.28)<0);
 assert.equal(woodenStrikeWeight(.56),1);
 assert.ok(woodenStrikeWeight(.6)>woodenStrikeWeight(.8));
 assert.equal(woodenStrikeWeight(1),0);
 for(const edge of [.28,.56,.60])assert.ok(Math.abs(woodenStrikeWeight(edge-.001)-woodenStrikeWeight(edge+.001))<.02);
 const left=woodenUpperShift(.46,'left'),right=woodenUpperShift(.46,'right');
 assert.ok(right.x>0&&left.x===-right.x&&right.y===left.y);
 assert.ok(woodenUpperShift(.46,'front').y>0&&woodenUpperShift(.46,'back').y<0);
});
