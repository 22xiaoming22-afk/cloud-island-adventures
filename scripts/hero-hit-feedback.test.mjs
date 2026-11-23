import test from 'node:test';
import assert from 'node:assert/strict';
import {createHeroHitFeedback,heroHitOutcome} from '../outputs/sky-island-preview/rig/heroHitFeedback.mjs';
import {newSnowRun,stepSnow} from '../outputs/sky-island-preview/cave/snowIsland.mjs';

function canvasSpy(calls){
 return new Proxy({}, {get:(target,key)=>target[key]??((...args)=>calls.push([key,...args]))});
}
test('player hit feedback distinguishes actual damage, a block, and a dodge',()=>{
 assert.deepEqual(heroHitOutcome(5,3),{kind:'hurt',amount:2});
 assert.deepEqual(heroHitOutcome(5,5,'shield'),{kind:'shield',amount:0});
 assert.equal(heroHitOutcome(5,5,'dodge'),null);
 assert.equal(heroHitOutcome(4,5,'hurt'),null);
 assert.equal(heroHitOutcome(null,5),null);
});
test('damage paints sparks and the actual amount, while a shield never paints a damage number',()=>{
 const fx=createHeroHitFeedback(),p={x:200,y:290},calls=[],ctx=canvasSpy(calls);
 fx.record(4,2,10);assert.equal(fx.draw(ctx,p,160,10).kind,'hurt');
 assert.ok(calls.some(([name])=>name==='arc'));assert.ok(calls.some(([name,text])=>name==='fillText'&&text==='−2'));
 calls.length=0;fx.draw(ctx,p,160,10.3);assert.ok(!calls.some(([name])=>name==='arc'));
 assert.equal(fx.draw(ctx,p,160,10.8),null);
 calls.length=0;fx.record(2,2,12,'shield');assert.equal(fx.draw(ctx,p,160,12).kind,'shield');
 assert.ok(calls.some(([name])=>name==='quadraticCurveTo'));assert.ok(!calls.some(([name])=>name==='fillText'));
});
test('reduced motion keeps the number at a fixed height; edge placement stays in the viewport',()=>{
 const fx=createHeroHitFeedback(),viewport={reduced:true,width:240,height:240},calls=[],ctx=canvasSpy(calls);
 fx.record(5,4,2);fx.draw(ctx,{x:236,y:29},160,2,viewport);fx.draw(ctx,{x:236,y:29},160,2.3,viewport);
 const nums=calls.filter(([name])=>name==='fillText');
 assert.equal(nums.length,2);assert.deepEqual(nums[0],nums[1]);assert.ok(nums[0][2]<236&&nums[0][3]>=20);
});
test('server snapshots do not replay a hit on repeat, healing, or a scene change',()=>{
 const fx=createHeroHitFeedback();
 assert.equal(fx.observe(5,0,{reset:true}),null);
 assert.deepEqual(fx.observe(4,1),{kind:'hurt',amount:1});
 assert.equal(fx.observe(4,1.5),null);
 assert.equal(fx.observe(5,2),null);
 assert.equal(fx.observe(2,3,{reset:true}),null);
 assert.equal(fx.draw(canvasSpy([]),{x:50,y:50},100,3),null);
});
test('Snow King area attack emits a shield instead of false damage when blocked',()=>{
 for(const shield of [false,true]){
  const run=newSnowRun();
  const boss=run.enemies.find(e=>e.boss);run.hero={x:boss.x-3,y:boss.y};run.enemies=[boss];run.guard=()=>shield;
  run.pulse=.01;run.pulsePoint={...run.hero};
  stepSnow(run,.05,{id:'practice'});
  assert.equal(run.hp,shield?5:4);
  assert.equal(run.events.some(e=>e.name==='shield'),shield);
  assert.equal(run.events.some(e=>e.name==='hurt'),!shield);
 }
});

test('one short red tint follows real damage only and respects reduced motion',()=>{
 const fx=createHeroHitFeedback(),ctx={filter:'none'};
 fx.observe(5,0,{reset:true});
 assert.equal(fx.tint(ctx,0),false);
 fx.observe(4,1);
 assert.equal(fx.tint(ctx,1),true);
 assert.match(ctx.filter,/sepia/);
 fx.observe(4,1.1);
 assert.equal(fx.tint(ctx,1.17),false);
 fx.record(4,4,2,'shield');
 assert.equal(fx.tint(ctx,2),false);
 fx.record(4,4,3,'dodge');
 assert.equal(fx.tint(ctx,3),false);
 fx.record(4,3,4);
 assert.equal(fx.tint(ctx,4,{reduced:true}),false);
});
