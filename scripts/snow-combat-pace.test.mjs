import test from 'node:test';
import assert from 'node:assert/strict';
import {caveAttack,caveStrikeDuration,caveTravelPace} from '../outputs/sky-island-preview/cave/caveEngine.mjs';
import {attackSnow,newSnowHallRun,newSnowRun,snowTravelPace,stepSnow} from '../outputs/sky-island-preview/cave/snowIsland.mjs';
const sword={id:'practice',kind:'sword',cooldown:.8,range:1.85};

test('snow eases from full speed to 86% at mid-swing and back; cave pace is unchanged',()=>{
 for(const weapon of [sword,{...sword,duration:.6}]){
  const duration=caveStrikeDuration(weapon),strike={time:0,weapon};
  assert.equal(snowTravelPace(strike),1);
  assert.equal(caveTravelPace(strike),.55);
  assert.equal(snowTravelPace({...strike,time:duration/2}),.86);
  assert.equal(snowTravelPace({...strike,time:duration}),1);
  assert.equal(snowTravelPace(null),1);
 }
});

test('snow sword preserves keyboard and tap-path walking and does not change cooldown or release timing',()=>{
 for(const create of [newSnowRun,newSnowHallRun])for(const usePath of [false,true]){
  const run=create();run.enemies=[];
  const start={...run.hero};
  if(usePath)run.path.push({x:start.x+4,y:start.y});
  assert.equal(caveAttack(run,sword),true);
  assert.equal(run.cooldown,.8);
  let minimum=1,releases=0;
  for(let n=0;n<20;n++){
   const x=run.hero.x;
   stepSnow(run,.04,sword,usePath?null:{x:1,y:0});
   minimum=Math.min(minimum,(run.hero.x-x)/(.04*run.moveSpeed));
   assert.equal(run.moving,true);
   if(n<8)assert.ok(run.events.every(e=>e.name!=='release'));
   if(n===8)assert.equal(run.events.filter(e=>e.name==='release').length,1);
   releases+=run.events.splice(0).filter(e=>e.name==='release').length;
  }
  assert.ok(minimum>=.86-1e-9&&minimum<.87);
  assert.ok(run.cooldown<1e-9);
  assert.equal(releases,1);
  assert.equal(run.strike,null);
 }
});

test('walking into a live snow creature still lands one ordinary sword hit',()=>{
 const run=newSnowRun(),[foe]=run.enemies;
 run.enemies=[foe];
 Object.assign(foe,{x:11,y:38,home:{x:11,y:38}});
 run.target=foe.id;
 assert.ok(caveAttack(run,sword));
 for(let n=0;n<9;n++)stepSnow(run,.04,sword,{x:1,y:0});
 assert.equal(foe.hp,foe.maxHp-1);
 assert.equal(run.events.filter(e=>e.name==='hit').length,1);
 assert.equal(run.moving,true);
});

test('one snow attack swings once, even when it first has to approach the target',()=>{
 for(const distance of [1,4]){
  const run=newSnowRun(),[foe]=run.enemies;
  run.enemies=[foe];
  Object.assign(foe,{x:run.hero.x+distance,y:run.hero.y,moveSpeed:0,attackReach:0});
  run.target=foe.id;
  assert.equal(attackSnow(run,sword),distance===1);
  for(let n=0;n<70;n++)stepSnow(run,.05,sword);
  assert.equal(run.events.filter(e=>e.name==='release').length,1);
  assert.equal(run.events.filter(e=>e.name==='hit').length,1);
  assert.equal(run.target,null);
 }
});
