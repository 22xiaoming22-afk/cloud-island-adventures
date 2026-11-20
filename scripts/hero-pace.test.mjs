import test from 'node:test';
import assert from 'node:assert/strict';
import {WALK_SPEED,locomotionSpeed} from '../outputs/sky-island-preview/animation.mjs';
import {stepSnow,newSnowRun} from '../outputs/sky-island-preview/cave/snowIsland.mjs';
import {caveStep,newCaveRun,CAVE_WALK_SPEED} from '../outputs/sky-island-preview/cave/caveEngine.mjs';
import {HERO_PACE,STEP_MS,TILE_STEP_MS,steerPoint} from '../outputs/sky-island-preview/rig/steering.mjs';
import {applyWorldIntent,freshServerWorld} from '../src/modules/ServerProgress/world-engine.mjs';
import {packWorld,unpackWorld} from '../src/modules/ServerProgress/world-service.mjs';
const weak={id:'practice',kind:'sword',range:1.85,cooldown:.66};

test('ground pace is up by 30% locally and for authoritative steering',()=>{
 assert.equal(HERO_PACE,1.3);assert.ok(Math.abs(WALK_SPEED/2.8-1.3)<1e-12);
 let speed=0;for(let i=0;i<20;i++)speed=locomotionSpeed(speed,true,.01);
 assert.ok(Math.abs(speed-WALK_SPEED)<1e-12);
 const start={x:7,y:9},point=steerPoint(start,2,()=>false);
 assert.equal((point.x-start.x)/(160/1024),1.3);
 assert.equal(steerPoint({x:7.42,y:9.42},3,(x,y)=>x===8&&y===9),null,'no diagonal corner cutting');
 assert.ok(Math.abs(300/TILE_STEP_MS-1.3)<.003);
 const world=freshServerWorld(1000);
 const cmd={kind:'steer_path',fromX:world.state.hero.x,fromY:world.state.hero.y,dirs:'2'};
 const result=applyWorldIntent(world,cmd,1000);
 assert.ok(result.ok);
 assert.equal(result.next.state.hero.x-world.state.hero.x,208/1024);
 assert.equal(result.next.nextStep,1000+STEP_MS);
});

test('cave and snow use the same 30% increase, unaffected by an older snapshot',()=>{
 for(const [run,step] of [[newCaveRun(),caveStep],[newSnowRun(),stepSnow]]){
  assert.equal(run.moveSpeed,CAVE_WALK_SPEED);assert.ok(Math.abs(run.moveSpeed/3.1-1.3)<1e-12);
  const begin={...run.hero};
  for(let i=0;i<3;i++)step(run,.05,weak,{x:1,y:0});
  assert.ok(Math.abs(run.hero.x-begin.x-CAVE_WALK_SPEED*.15)<1e-10);
 }
 const world=freshServerWorld(1000);
 const run=newCaveRun();run.moveSpeed=3.1;
 world.cave={id:'glow-grotto',run,input:null};
 const old=packWorld(world),loaded=unpackWorld(old);
 assert.equal(old.cave.run.moveSpeed,3.1);assert.equal(loaded.cave.run.moveSpeed,CAVE_WALK_SPEED);
 assert.deepEqual(loaded.cave.run.hero,run.hero);
});

