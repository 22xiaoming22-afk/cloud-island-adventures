import test from 'node:test';
import assert from 'node:assert/strict';
import {freshServerWorld,applyWorldIntent} from '../src/modules/ServerProgress/world-engine.mjs';
import {CAVES} from '../outputs/sky-island-preview/cave/caveContent.mjs';
import {encounters} from '../outputs/sky-island-preview/cave/phraseRescue.mjs';
test('all three rescues require the right phrase at the living friend; practicing or visiting the boss earns nothing',()=>{
 for(const def of CAVES){
  const q=encounters[def.id]||encounters['glow-grotto'],state=freshServerWorld(10);
  const choose=(answer=q.answer)=>({kind:'cave_phrase_rescue',question:q.id,answer});
  assert.equal(applyWorldIntent(state,choose(),10).reason,'wrong_scene');
  state.state.hero={x:def.x,y:def.y};const scene=applyWorldIntent(state,{kind:'cave_enter',id:def.id},10).next;
  assert.equal(applyWorldIntent(scene,choose(),10).reason,'out_of_range');
  Object.assign(scene.cave.run.hero,scene.cave.run.layout.friend);
  if(def.dungeon){assert.equal(applyWorldIntent(scene,choose(),10).reason,'out_of_range');continue;}
  assert.equal(applyWorldIntent(scene,{...choose(),question:'other-scene'},10).reason,'invalid_command');
  assert.equal(applyWorldIntent(scene,choose(q.choices.find(([id])=>id!==q.answer)[0]),10).reason,'wrong_answer');
  assert.deepEqual(scene.state.caveAdventure.rescued,[]);
  const saved=applyWorldIntent(scene,choose(),10).next;
  assert.deepEqual(saved.state.caveAdventure.rescued,[def.id]);assert.equal(saved.cave.run.enemies.length,0);
  assert.equal(applyWorldIntent(saved,choose(),10).reason,'out_of_range');
 }
});
const act=(state,command,now=1000)=>applyWorldIntent(state,command,now);
test('only intentions are accepted; no warp, borrowed clock, creative flag, damage, or forged reward',()=>{
 const s=freshServerWorld(100);
 for(const c of [{kind:'step',x:6,y:0},{kind:'gather',target:'tree0',now:100000},{kind:'attack',target:'slime0',damage:99},{kind:'grant',crystal:12},{kind:'build',x:3,y:6,piece:'floor',turn:0,creative:true}])assert.equal(act(s,c).ok,false);
 const step=act(s,{kind:'step',x:1,y:0});assert.equal(step.ok,true);assert.equal(act(step.next,{kind:'step',x:1,y:0},1100).reason,'cooldown');assert.deepEqual(s.state.hero,{x:7,y:9});
});
test('harvesting checks range, depletion and cooldown; repeated builds and demolitions cannot mint materials',()=>{
 let s=freshServerWorld(0);const g={kind:'gather',target:'tree0'};
 assert.equal(act(s,g).reason,'out_of_range');s.state.hero={x:3,y:6};
 let gathered=act(s,g).next;assert.equal(gathered.state.materials.wood,26);assert.equal(act(gathered,g,1001).reason,'cooldown');
 gathered=act(gathered,g,1800).next;gathered=act(gathered,g,2600).next;assert.equal(act(gathered,g,3400).reason,'unknown_target');assert.equal(gathered.state.materials.wood,30);
 const build={kind:'build',x:3,y:6,piece:'floor',turn:0};let built=act(s,build).next;assert.equal(built.state.materials.wood,22);assert.equal(act(built,build).ok,false);
 const remove={kind:'remove',x:3,y:6,piece:'floor'};built=act(built,remove).next;assert.equal(built.state.materials.wood,24);assert.equal(act(built,remove).ok,false);
 assert.equal(act(s,{...build,x:11,y:8}).ok,false);assert.equal(act(s,{...build,piece:'__proto__'}).ok,false);
});
test('enemy deaths come from weapon and live target, not a client claim or a safe-zone shot',()=>{
 const s=freshServerWorld(0),o=s.state.objects.find(x=>x.type==='slime'&&x.id==='wild-slime0');
 const kill={kind:'attack',target:o.id};assert.equal(act(s,kill).ok,false);
 Object.assign(s.state.hero,{x:o.x,y:o.y});o.hp=1;
 const r=act(s,kill);assert.equal(r.ok,true);assert.equal(r.next.state.defeated,1);assert.equal(r.next.state.materials.crystal,3);
 assert.equal(act(r.next,kill,9999).ok,false);assert.equal(s.state.defeated,0);
});
test('caves are reached from the island; accepted inputs advance the shared combat engine on server time alone',()=>{
 for(const cave of CAVES){
  const s=freshServerWorld(0),enter={kind:'cave_enter',id:cave.id};assert.equal(act(s,enter).ok,false);s.state.hero={x:cave.x,y:cave.y};
  const entered=act(s,enter).next;assert.equal(entered.cave.id,cave.id);assert.equal(entered.state.caveAdventure.visits,1);
  const input=act(entered,{kind:'cave_input',x:1,y:0},1000).next;
  assert.equal(act(input,{kind:'cave_input',x:1,y:0,seconds:1000}).ok,false);
  const after=act(input,{kind:'cave_input',x:0,y:0},60000).next;
  assert.ok(Math.abs(after.cave.run.clock-.5)<.0001);assert.equal(after.cave.run.enemies.some(e=>e.boss),!!cave.dungeon);
  assert.equal(act(after,{kind:'cave_leave'},60001).next.cave,null);
 }
});
test('vault payout requires the server simulation to kill the boss and is never paid twice',()=>{
 const s=freshServerWorld(0),c=CAVES.find(c=>c.dungeon);s.state.hero={x:c.x,y:c.y};
 const entered=act(s,{kind:'cave_enter',id:c.id}).next;const boss=entered.cave.run.enemies.find(e=>e.boss);
 Object.assign(entered.cave.run.hero,{x:boss.x-.5,y:boss.y});boss.hp=1;
 const swing=act(entered,{kind:'cave_attack',target:boss.id}).next;
 const result=act(swing,{kind:'cave_input',x:0,y:0},1500).next;
 assert.equal(result.cave.run.enemies.find(e=>e.boss).hp,0);assert.equal(result.state.materials.crystal,12);
 const again=act(result,{kind:'cave_input',x:0,y:0},1600).next;assert.equal(again.state.materials.crystal,12);
});
