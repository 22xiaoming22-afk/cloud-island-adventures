import assert from 'node:assert/strict';
import {test} from 'node:test';
import {weaponMenuEntries} from '../outputs/sky-island-preview/equipment.mjs';
import {flightAttackFrame} from '../outputs/sky-island-preview/rig/flightAttackArt.mjs';
import {flightIdentityFit} from '../outputs/sky-island-preview/rig/flightIdentity.mjs';
import {flightTurnFrame} from '../outputs/sky-island-preview/rig/flightTurn.mjs';
import {flightNeckContact,flightNeckPins} from '../outputs/sky-island-preview/rig/flightNeckFit.mjs';

const alphaBox=(width,height,rects)=>{
 const data=new Uint8ClampedArray(width*height*4);
 for(const [left,top,right,bottom] of rects)for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++)data[(y*width+x)*4+3]=255;
 return {data,width,height};
};

test('a neckline uses the real lower head pixels and moves just far enough to touch solid collar art',()=>{
 const head=alphaBox(60,60,[[18,14,42,36],[26,28,34,40]]);
 const pins=flightNeckPins(head,[30,40]);
 assert.equal(pins.filter(pin=>pin[1]===0).length,4);
 const body=alphaBox(100,100,[[40,52,60,80],[47,42,54,42]]);
 const match=flightNeckContact(body,pins,{neck:[50,44],densityRatio:1,mirror:false});
 assert.deepEqual(match.neck,[50,53]);
 assert.equal(match.contact,.5);
});

test('an isolated old hair line cannot be mistaken for the collar join',()=>{
 const body=alphaBox(100,100,[[42,45,58,45]]);
 const result=flightNeckContact(body,[[-4,0],[-2,0],[0,0],[2,0],[4,0]],{neck:[50,45],densityRatio:1,mirror:true});
 assert.deepEqual(result,{neck:[50,45],contact:0});
});

test('every equipped flight weapon uses the same registered idle head per role and direction',()=>{
 for(const bodyAtlas of [undefined,'water-armor'])for(const heroGender of ['boy','girl'])for(const view of ['front','back','left','right']){
  const loadout={outfit:'cloud-robes',bodyAtlas,heroGender};
  let source;
  for(const [weapon] of [...weaponMenuEntries(),['wooden-spirit-sword']])for(const progress of [0,.31,.51,.83]){
   const label=[weapon,bodyAtlas??loadout.outfit,heroGender,view,progress].join('/');
   const pose=flightAttackFrame(loadout,weapon,view,progress);
   assert.ok(pose,label);
   const fit=flightIdentityFit(pose,view);
   assert.ok(fit,label);source??=fit.source;
   assert.equal(fit.source,source,label);
   const [,,w,h]=pose.cell;
   assert.ok(fit.neck[0]>=0&&fit.neck[0]<w&&fit.neck[1]>=0&&fit.neck[1]<h,label);
   assert.ok(fit.edge.length>=6&&fit.edge.length%2===0&&fit.edge.every((v,i)=>Number.isInteger(v)&&v>=0&&v<(i%2?h:w)),label);
   assert.ok(Math.abs(fit.densityRatio*.94/pose.body.density-.94/239.5)<1e-12,label);
  }
 }
});
test('flight turns show real directional poses before the current attack, without interrupting a same-direction swing',()=>{
 assert.deepEqual(flightTurnFrame('front','back',-1,0),{facing:'left',progress:0,turning:true});
 assert.deepEqual(flightTurnFrame('front','back',1,.10),{facing:'back',progress:0,turning:true});
 assert.deepEqual(flightTurnFrame('front','back',1,.19),{facing:'back',progress:0,turning:false});
 assert.equal(flightTurnFrame('front','back',1,1).progress,1);
 assert.deepEqual(flightTurnFrame('back','back',1,.3),{facing:'back',progress:.3,turning:false});
 assert.deepEqual(flightTurnFrame('right','front',1,.05),{facing:'front',progress:0,turning:true});
 assert.deepEqual(flightTurnFrame('right','left',1,.05),{facing:'front',progress:0,turning:true});
});
