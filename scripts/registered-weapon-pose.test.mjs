import test from 'node:test';
import assert from 'node:assert/strict';
import {createRegisteredWeaponSleeves,drawRegisteredBody,groundedWeaponLean,paintedForearmPose,paintRegisteredForearm,registeredWeaponLean,rigidWeaponWrist,usesRigidWeaponBody} from '../outputs/sky-island-preview/rig/registeredWeaponPose.mjs';
import {woodenSwordChop,equipmentWrist,equipmentGesture} from '../outputs/sky-island-preview/rig/equipmentAction.mjs';
import {weapons} from '../outputs/sky-island-preview/equipment.mjs';
import {isActiveGear} from '../outputs/sky-island-preview/rig/archivedGear.mjs';

test('wooden sword anticipates then follows through without changing the trident',()=>{
 for(const id of ['practice','wooden-spirit-sword']){
  assert.ok(groundedWeaponLean(id,.22,'right')<0);
  assert.ok(groundedWeaponLean(id,.48,'right')>.07);
  assert.equal(groundedWeaponLean(id,0,'right'),0);
  assert.equal(groundedWeaponLean(id,1,'right'),0);
  assert.equal(groundedWeaponLean(id,.22,'left'),-groundedWeaponLean(id,.22,'right'));
 }
});

test('all available weapons key the body across anticipation, contact and recovery in four directions',()=>{
 for(const id of Object.keys(weapons).filter(isActiveGear))
  for(const [facing,sign] of [['left',-1],['right',1],['front',1],['back',-1]]){
   const angle=p=>registeredWeaponLean(id,p,facing)*sign;
   assert.equal(Math.abs(angle(0))+Math.abs(angle(1)),0,id);
   assert.ok(angle(.18)<0&&angle(.54)>0&&angle(.9)<angle(.54),id+':'+facing);
  }
});

test('wood points down at contact; trident projects forward without scaling the rig',()=>{
 assert.ok(woodenSwordChop(.5).angle<woodenSwordChop(.28).angle-1);
 assert.ok(equipmentWrist('cloud-trident',.46,true)<-1);
 assert.ok(registeredWeaponLean('practice',.52,'right')>.09);
 assert.ok(registeredWeaponLean('cloud-trident',.45,'right')>.07);
 const out=[],ctx=Object.fromEntries(['save','restore','rotate','drawImage'].map(name=>[name,(...a)=>out.push([name,...a])]));
 const asset={};drawRegisteredBody(ctx,asset,-768,-752,.06);
 assert.deepEqual(out,[['save'],['rotate',.06],['drawImage',asset,-768,-752],['restore']]);
});

test('paired spear reach moves the cuff with the weapon, not the face or waist',()=>{
 const hand={x:204,y:340}, shoulder={x:235,y:229};
 const action=createRegisteredWeaponSleeves({weapon:'cloud-trident',progress:.46,frame:2,supportAngle:-Math.PI/2},hand,shoulder);
 assert.ok(action.grip.x<hand.x-30);
 assert.deepEqual(action.map(hand),action.grip);
 for(const p of [{x:213,y:187},{x:286,y:246},{x:265,y:394},{x:202,y:475}])assert.equal(action.map(p),p);
 const rear=createRegisteredWeaponSleeves({weapon:'cloud-trident',progress:.46,frame:0,rear:true},hand,shoulder);
 assert.ok(rear.grip.y<hand.y-35);
 assert.ok(rear.grip.x<hand.x&&rear.grip.x>=hand.x-8);
 assert.deepEqual(rear.map(hand),rear.grip);
 for(const p of [{x:213,y:187},shoulder,{x:286,y:246},{x:265,y:394},{x:202,y:475}])assert.deepEqual(rear.map(p),p);
 for(const progress of [0,1]){
  const resting=createRegisteredWeaponSleeves({weapon:'cloud-trident',progress,frame:0,rear:true},hand,shoulder);
  assert.deepEqual(resting.grip,hand);
 }
});

test('active weapons protect the painted outfit, while trident keeps its original pose',()=>{
 for(const id of Object.keys(weapons).filter(isActiveGear))
  assert.equal(usesRigidWeaponBody(id),id!=='cloud-trident',id);
 assert.equal(usesRigidWeaponBody(undefined),false);
});

test('axe and fan keep distinct wrist arcs and the flute stays at its held grip',()=>{
 const axe='jade-training-axe',fan='cloud-folding-fan';
 assert.ok(usesRigidWeaponBody(axe)&&usesRigidWeaponBody(fan));
 assert.equal(usesRigidWeaponBody('cloud-trident'),false);
 for(const id of [axe,fan])for(const [side,rear] of [[true,false],[false,false],[false,true]]){
  const wrist=p=>rigidWeaponWrist(id,p,side,rear);
  assert.ok(Math.abs(wrist(0))+Math.abs(wrist(1))<1e-10);
  assert.ok(Math.abs(wrist(.46)-wrist(.27))>.3);
 }
 assert.equal(rigidWeaponWrist('jade-flute',0,true,false),0);
 assert.equal(rigidWeaponWrist('jade-flute',1,true,false),0);
 assert.ok(rigidWeaponWrist('jade-flute',.46,true,false)>.3);
});

test('swords and axes commit at contact; sweeps and spells do not lunge',()=>{
 for(const dir of ['left','right','front','back']){
  for(const [id,contact] of [['practice',.48],['jade-training-axe',.53]]){
   const angle=p=>groundedWeaponLean(id,p,dir);
   if(dir==='front'||dir==='back'||id==='practice')assert.ok(Math.abs(angle(.27))>0&&Math.abs(angle(.27))<.023);
   else assert.equal(Math.abs(angle(.27)),0);
   assert.ok(Math.abs(angle(contact))>=.022);
   assert.equal(Math.abs(angle(.88)),0);
  }
  for(const id of ['jade-flute','lotus-wand','jade-compass-staff']){
   assert.equal(groundedWeaponLean(id,.48,dir),0,id+':'+dir);
   if(equipmentGesture(id)==='cast')assert.equal(rigidWeaponWrist(id,.48,dir==='left'||dir==='right',dir==='back'),0);
   else assert.ok(Math.abs(rigidWeaponWrist(id,.48,dir==='left'||dir==='right',dir==='back'))>.15);
  }
  for(const phase of [0,.18,.45,.61,.8,1])
   assert.equal(groundedWeaponLean('cloud-trident',phase,dir),registeredWeaponLean('cloud-trident',phase,dir));
 }
 assert.equal(groundedWeaponLean('cloud-folding-fan',.48,'right'),0);
 assert.ok(groundedWeaponLean('cloud-folding-fan',.48,'front')<0);
 assert.ok(groundedWeaponLean('cloud-folding-fan',.48,'back')>0);
});

test('front and back cuts prepare before contact with a bounded rigid weight transfer',()=>{
 for(const id of ['practice','wooden-spirit-sword','jade-training-axe','mist-flower-sword','bamboo-training-mallet']){
  const heavy=id==='jade-training-axe'||id==='bamboo-training-mallet';
  for(const [dir,sign]of [['front',1],['back',-1]]){
   assert.ok(groundedWeaponLean(id,.22,dir)*sign<-.015,id+dir);
   assert.ok(groundedWeaponLean(id,heavy?.53:.48,dir)*sign>.05,id+dir);
   assert.equal(Math.abs(groundedWeaponLean(id,0,dir)),0);
   assert.equal(Math.abs(groundedWeaponLean(id,1,dir)),0);
   for(let n=0;n<=100;n++)assert.ok(Math.abs(groundedWeaponLean(id,n/100,dir))<.057);
  }
 }
});

test('painted cuff and grip turn together outside the torso, without scaling pixels',()=>{
 const hand={x:201,y:330},shoulder={x:223,y:229},center=280;
 const cue=paintedForearmPose('moon-tambourine',.23,hand,shoulder,center,false);
 assert.equal(paintedForearmPose('cloud-trident',.46,hand,shoulder,center,false),null);
 assert.equal(paintedForearmPose('moon-tambourine',.23,{x:265,y:330},shoulder,center,false),null);
 assert.ok(paintedForearmPose('moon-tambourine',.23,hand,shoulder,center,true));
 assert.ok(cue.grip.x<hand.x-20);
 assert.ok(cue.polygon.every(([x,y])=>x<=center-28&&y<365));
 assert.ok(Math.abs(Math.hypot(hand.x-cue.pivot.x,hand.y-cue.pivot.y)-Math.hypot(cue.grip.x-cue.pivot.x,cue.grip.y-cue.pivot.y))<1e-8);
 const ops=[],ctx=Object.fromEntries(['save','restore','translate','rotate','drawImage','beginPath','rect','moveTo','lineTo','closePath','fill','clip'].map(name=>[name,(...a)=>ops.push([name,...a])]));
 assert.deepEqual(paintRegisteredForearm(ctx,{},cue),cue.grip);
 assert.deepEqual(ops.find(x=>x[0]==='rect'),['rect',0,0,center-24,365]);
 const [, , , ,w,h, , ,dw,dh]=ops.find(x=>x[0]==='drawImage');
 assert.equal(w,dw);assert.equal(h,dh);
 assert.ok(Math.abs(paintedForearmPose('pearl-maraca',.23,hand,shoulder,center,false).angle)<cue.angle);
});

test('profile forearms keep their length and cover the vacated cuff, not the waist',()=>{
 const hand={x:243,y:334},shoulder={x:260,y:229};
 for(const id of Object.keys(weapons).filter(isActiveGear)){
  if(id==='cloud-trident'||['cast','carry'].includes(equipmentGesture(id))){
   assert.equal(paintedForearmPose(id,.46,hand,shoulder,240,false,true),null);
   continue;
  }
  const pose=paintedForearmPose(id,.46,hand,shoulder,240,false,true);
  assert.ok(pose,id);
  assert.ok(pose.repair>0,id);
  assert.ok(pose.polygon.every(([,y])=>y<=365),id);
  assert.ok(Math.abs(Math.hypot(hand.x-pose.pivot.x,hand.y-pose.pivot.y)-Math.hypot(pose.grip.x-pose.pivot.x,pose.grip.y-pose.pivot.y))<1e-8,id);
  assert.equal(paintedForearmPose(id,0,hand,shoulder,240,false,true),null);
  assert.equal(paintedForearmPose(id,1,hand,shoulder,240,false,true),null);
 }
});

test('wooden sword lifts the painted fist and keeps it up through blade contact',()=>{
 const hand={x:243,y:334},shoulder={x:260,y:229};
 for(const id of ['practice','wooden-spirit-sword']){
  const raised=paintedForearmPose(id,.28,hand,shoulder,240,false,true);
  const contact=paintedForearmPose(id,.48,hand,shoulder,240,false,true);
  assert.ok(raised.grip.y<hand.y-45);
  assert.ok(contact.grip.y<hand.y-30);
  assert.ok(raised.grip.x<hand.x-30);
  assert.ok(raised.polygon.every(([,y])=>y<365));
  assert.equal(paintedForearmPose(id,1,hand,shoulder,240,false,true),null);
 }
});

test('side walking wrists behind the torso still raise toward the facing direction',()=>{
 for(const [hand,center]of [[{x:357,y:295},260],[{x:330,y:302},247],[{x:323,y:297},252]]){
  const pose=paintedForearmPose('wooden-spirit-sword',.28,hand,{x:center+20,y:229},center,false,true);
  assert.ok(pose.grip.x<hand.x-30);
  assert.ok(pose.grip.y<hand.y-45);
  assert.equal(pose.repair,0);
 }
});

test('remaining heavy tools and poles hold contact before recovering; trident is unchanged',()=>{
 for(const id of ['bamboo-training-mallet','cloud-wood-paddle','cloud-rake','silk-lantern-pole','jade-compass-staff']){
  for(const side of [false,true]){
   const wrist=p=>rigidWeaponWrist(id,p,side,false);
   assert.equal(wrist(.46),wrist(.62),id);
   assert.equal(Math.abs(wrist(0)),0);assert.equal(Math.abs(wrist(1)),0);
   assert.ok(Math.abs(wrist(.90))<Math.abs(wrist(.62)),id);
  }
 }
 for(const p of [0,.16,.26,.46,.62,.80,1])for(const side of [false,true])
  assert.equal(rigidWeaponWrist('cloud-trident',p,side,false),equipmentWrist('cloud-trident',p,side));
 for(let i=0;i<=100;i++){
  const p=i/100;
  assert.ok(Math.abs(rigidWeaponWrist('amber-bell-staff',p,true,false))<=.071);
  assert.ok(Math.abs(rigidWeaponWrist('moon-lantern',p,true,false))<=.056);
 }
});

test('long net and flower wand point forward; other sweeps hold their follow-through',()=>{
 assert.ok(rigidWeaponWrist('bamboo-butterfly-net',.47,true,false)<-1.5);
 assert.equal(rigidWeaponWrist('lotus-wand',.47,true,false),0);
 for(const id of ['bamboo-butterfly-net','lotus-wand','feather-whisk','ribbon-gym-baton','cloud-pinwheel']){
  for(const side of [false,true])for(const rear of [false,true]){
   assert.equal(Math.abs(rigidWeaponWrist(id,0,side,rear)),0);
   assert.equal(Math.abs(rigidWeaponWrist(id,1,side,rear)),0);
  }
 }
 for(const id of ['feather-whisk','ribbon-gym-baton','cloud-pinwheel'])
  assert.equal(rigidWeaponWrist(id,.46,true,false),rigidWeaponWrist(id,.60,true,false));
});

test('upright quest swords cut down and hold below the grip before recovery',()=>{
 for(const id of ['mist-flower-sword','sky-seal-sword'])for(const side of [false,true])for(const rear of [false,true]){
  assert.ok(rigidWeaponWrist(id,.25,side,rear)>0);
  assert.ok(rigidWeaponWrist(id,.50,side,rear)<-1.8);
  assert.equal(rigidWeaponWrist(id,.50,side,rear),rigidWeaponWrist(id,.65,side,rear));
  assert.equal(Math.abs(rigidWeaponWrist(id,0,side,rear)),0);
  assert.equal(Math.abs(rigidWeaponWrist(id,1,side,rear)),0);
 }
});
