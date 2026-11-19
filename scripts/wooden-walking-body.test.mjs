import test from 'node:test';
import assert from 'node:assert/strict';
import {drawWalkingAttackBody,equipmentGesture,equipmentUpperShift,woodenUpperShift} from '../outputs/sky-island-preview/rig/equipmentAction.mjs';
import {isActiveGear} from '../outputs/sky-island-preview/rig/archivedGear.mjs';
import {weapons} from '../outputs/sky-island-preview/equipment.mjs';
import {paintedGearDirections} from '../outputs/sky-island-preview/rig/paintedGearFrames.mjs';

test('default boy outfit resolves to four painted wooden sword directions without changing the loadout',()=>{
 const loadout=Object.freeze({heroGender:'boy'});
 for(const weapon of ['practice','wooden-spirit-sword']){
  const directions=paintedGearDirections(loadout,weapon);
  assert.deepEqual([...directions].sort(),['back','front','left','right']);
  assert.deepEqual(directions,paintedGearDirections({...loadout,outfit:'cloud-robes'},weapon));
  assert.deepEqual(paintedGearDirections({...loadout,head:'moon-tiara',back:'star-cape'},weapon),[]);
 }
});

test('walking wooden chop winds up and follows its heading before returning to the original stance',()=>{
 for(const [facing,axis,sign] of [['left','x',-1],['right','x',1],['back','y',-1],['front','y',1]]){
  const at=p=>woodenUpperShift(p,facing)[axis]*sign;
  assert.ok(Math.abs(at(0))<1e-8 && Math.abs(at(1))<1e-8);
  assert.ok(at(.28)<-4 && at(.52)>=16);
  assert.ok(at(.8)>0 && at(.8)<at(.52));
 }
});

test('walking chop draws an uncut body with unchanged height and a planted sole',()=>{
 const calls=[],sprite={width:1536,height:1024},shift={x:42,y:3};
 const ctx=Object.fromEntries(['drawImage','save','restore','translate','transform'].map(name=>[name,(...args)=>calls.push([name,...args])]));
 drawWalkingAttackBody(ctx,sprite,-768,-752,0,shift);
 const draws=calls.filter(([name])=>name==='drawImage');
 assert.deepEqual(draws,[['drawImage',sprite,0,-752]]);
 assert.deepEqual(calls.find(([name])=>name==='translate'),['translate',-768,0]);
 assert.deepEqual(calls.find(([name])=>name==='transform'),['transform',1,0,-.09,1,0,0]);
});

test('all active weapons anticipate and settle in all four directions',()=>{
 const kinds=new Set();
 for(const id of Object.keys(weapons).filter(isActiveGear)){
  kinds.add(equipmentGesture(id));
  for(const [facing,axis,sign] of [['left','x',-1],['right','x',1],['front','y',1],['back','y',-1]]){
   const values=Array.from({length:101},(_,i)=>equipmentUpperShift(id,i/100,facing)[axis]*sign);
   assert.equal(Math.abs(values[0])+Math.abs(values.at(-1)),0,id+':'+facing);
   assert.ok(Math.min(...values)<0&&Math.max(...values)>0&&values.every(Number.isFinite),id+':'+facing);
  }
 }
 for(const kind of ['slash','thrust','cleave','sweep','cast','flute'])assert.ok(kinds.has(kind));
});

test('trident commits to a straight poke; axe winds up longer and drops at impact',()=>{
 const thrust=equipmentUpperShift('cloud-trident',.45,'front');
 assert.deepEqual(thrust,{x:0,y:23});
 assert.equal(equipmentUpperShift('cloud-trident',.45,'right').y,0);
 assert.ok(equipmentUpperShift('jade-training-axe',.56,'right').y>0);
 assert.ok(equipmentUpperShift('jade-training-axe',.27,'right').x<0);
 assert.ok(equipmentUpperShift('cloud-trident',.27,'right').x>equipmentUpperShift('jade-training-axe',.27,'right').x);
});
