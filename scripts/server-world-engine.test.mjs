import test from 'node:test';
import assert from 'node:assert/strict';
import {freshServerWorld,applyWorldIntent} from '../src/modules/ServerProgress/world-engine.mjs';
import {packWorld,unpackWorld} from '../src/modules/ServerProgress/world-service.mjs';
import {BOSS_RESPAWN_SECONDS,ELITE_RESPAWN_SECONDS,encounterReward} from '../outputs/sky-island-preview/rig/encounters.mjs';
import {stepEliteRespawns} from '../outputs/sky-island-preview/rig/eliteRespawn.mjs';
import {recoverEnemy} from '../outputs/sky-island-preview/cave/enemyRecovery.mjs';
import {SNOW_GATE,SNOW_ID,newSnowRun,stepSnow,claimSnowVictory} from '../outputs/sky-island-preview/cave/snowIsland.mjs';
import {flightState} from '../outputs/sky-island-preview/rig/islandFlight.mjs';
import {SNOW_ICE_GATE} from '../outputs/sky-island-preview/rig/snowPreparation.mjs';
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
 const defeatedBoss=again.cave.run.enemies.find(e=>e.boss),deadline=defeatedBoss.respawnAt;
 assert.ok(deadline>600);again.cave.run.clock=deadline;
 const beside=act(again,{kind:'cave_input',x:0,y:0},1650).next;
 assert.equal(beside.cave.run.enemies.find(e=>e.boss).hp,0,'boss cannot reappear beside the player');
 beside.cave.run.hero={...beside.cave.run.layout.start};
 const restored=unpackWorld(JSON.parse(JSON.stringify(packWorld(beside))));
 const rematch=act(restored,{kind:'cave_input',x:0,y:0},1700).next;
 const live=rematch.cave.run.enemies.find(e=>e.boss);
 assert.equal(live.hp,live.maxHp);assert.equal(rematch.state.defeated,1);
 live.hp=1;rematch.cave.run.hero={x:live.x-.5,y:live.y};rematch.cave.run.cooldown=0;
 const second=act(rematch,{kind:'cave_attack',target:live.id},1700).next;
 const won=act(second,{kind:'cave_input',x:0,y:0},2200).next;
 assert.equal(won.cave.run.enemies.find(e=>e.boss).hp,0);
 assert.equal(won.state.materials.crystal,12,'first-clear prize is not duplicated');
});

test('all permanent outdoor elite and boss residents respawn from a saved cooldown in a safe spot',()=>{
 for(const [kind,key,delay] of [
  ...['mountain-warden','mirage-fox','thorn-knight'].map(k=>[k,'eliteRespawnRemaining',ELITE_RESPAWN_SECONDS]),
  ...['ruin-tortoise','stormhorn-guardian'].map(k=>[k,'bossRespawnRemaining',BOSS_RESPAWN_SECONDS])
 ]){
  const w=freshServerWorld(0);let o=w.state.objects.find(e=>e.id==='encounter-'+kind);
  assert.ok(o,kind);w.state.objects=[o];o.hp=0;
  encounterReward(w.state,o);assert.equal(o[key],delay);
  const firstMaterials={...w.state.materials};o[key]=.2;
  const saved=unpackWorld(JSON.parse(JSON.stringify(packWorld(w))));o=saved.state.objects[0];
  assert.equal(o[key],.2);assert.equal(stepEliteRespawns(saved.state,{...saved.defense,paused:true},.1),null);assert.equal(o[key],.2);
  const first=act(saved,{kind:'outdoor_tick'},200);
  assert.equal(first.next.state.objects[0].hp,o.maxHp,kind);
  o[key]=.3;
  const waiting=act(saved,{kind:'outdoor_tick'},200).next.state.objects[0];
  assert.equal(waiting.hp,0);assert.ok(Math.abs(waiting[key]-.1)<1e-7,'timer advances only once per step');
  saved.state.hero={...o.home};o[key]=.1;
  assert.equal(stepEliteRespawns(saved.state,saved.defense,.1),null);assert.equal(o.hp,0);
  saved.state.hero={x:7,y:9};o[key]=0;
  assert.equal(stepEliteRespawns(saved.state,saved.defense,.1),o,kind);
  assert.equal(o.hp,o.maxHp);assert.equal(o.rematch,true);
  o.hp=0;encounterReward(saved.state,o);
  assert.deepEqual(saved.state.materials,firstMaterials,'first-clear materials only');
 }
});
test('disengagement accelerates healing after a grace period, not during a continuous attack or after death',()=>{
 const a={hp:2,maxHp:34,cloudRecovery:null},b={...a};
 for(let i=0;i<70;i++){recoverEnemy(a,.1,true);recoverEnemy(b,.1,false);}
 assert.ok(a.hp>2);assert.equal(b.hp,2);
 for(let i=0;i<180;i++)recoverEnemy(a,.1,true);
 assert.equal(a.hp,a.maxHp);
 b.hp=0;for(let i=0;i<250;i++)recoverEnemy(b,.1,true);assert.equal(b.hp,0);
});
test('Snow King can return after victory without a duplicate first-time gift',()=>{
 const world=freshServerWorld(0),run=newSnowRun(5),boss=run.enemies.find(e=>e.boss);
 boss.hp=0;assert.equal(claimSnowVictory(world.state,run).first,true);
 const weapon={id:'practice',kind:'blade',range:2,cooldown:.7};
 stepSnow(run,.05,weapon);assert.ok(boss.respawnAt>600);run.clock=boss.respawnAt;
 stepSnow(run,.05,weapon);assert.equal(boss.hp,boss.maxHp);assert.equal(run.victory,false);
 boss.hp=0;assert.equal(claimSnowVictory(world.state,run).first,false);
 assert.equal(world.state.materials.crystal,20);
});

test('lethal cave, snow and aerial combat return to the same home after reconnect',()=>{
 const seed=freshServerWorld(1000);
 seed.state.materials={wood:999,stone:999,crystal:0};
 const built=act(seed,{kind:'blueprint',plan:'family',x:13,y:7,turn:0});
 assert.ok(built.ok);
 const origin=built.next,homeId='15,10';
 origin.state.hp=1;
 origin.state.materials.wood=87;
 for(const scene of ['cave','snow','hall','flight']){
  let world=structuredClone(origin),command={kind:'cave_input',x:0,y:0};
  if(scene==='flight'){
   const position={x:-1,y:4};
   world.flight={...flightState(),active:true,anchor:{x:14,y:14},position,input:{x:0,y:0},foes:[{id:'sky-bat',kind:'sky-bat',hp:3,maxHp:3,x:-1,y:4,homeX:-1,homeY:4}],shots:[{...position,dx:0,dy:0,life:1,owner:'sky-bat'}]};
   command={kind:'flight_input',x:0,y:0};
  }else{
   const cave=CAVES[0];
   world.state.hero=scene==='cave'?{x:cave.x,y:cave.y}:{...SNOW_GATE};
   const entered=act(world,{kind:'cave_enter',id:scene==='cave'?cave.id:SNOW_ID});
   assert.ok(entered.ok,scene);world=entered.next;
   if(scene==='hall'){
    world.cave.run.hero={...SNOW_ICE_GATE};
    const hall=act(world,{kind:'snow_hall'});assert.ok(hall.ok);world=hall.next;
   }
   const run=world.cave.run,enemy=run.enemies[0];
   run.enemies=[enemy];Object.assign(run.hero,{x:enemy.x,y:enemy.y});enemy.warn=.01;
  }
  if(scene==='cave'){
   const q=encounters[world.cave.id];
   const answer={kind:'cave_phrase_rescue',question:q.id,answer:q.answer};
   assert.equal(act(world,answer,1050).reason,'not_alive');
   assert.deepEqual(world.state.caveAdventure.rescued,[]);
  }
  const alive=structuredClone(world);
  const advanced=act(world,command,1050);
  assert.ok(advanced.ok,scene);
  const saved=unpackWorld(JSON.parse(JSON.stringify(packWorld(advanced.next))));
  assert.equal(saved.cave?.id??null,null,scene);
  assert.equal(saved.flight?.active??false,false,scene);
  assert.equal(saved.state.hp,5,scene);
  assert.deepEqual(saved.state.homestead.location,{kind:'house',id:homeId,floor:0,x:2,y:3},scene);
  assert.equal(saved.state.materials.wood,87,scene);
  assert.equal(saved.state.fortifications.openGates.includes(homeId),false,scene);
  assert.ok(act(saved,{kind:'home_leave'},1100).ok,scene);
  if(scene!=='flight'){
   const left=act(alive,{kind:'cave_leave'},1000).next;
   assert.deepEqual(left.state.hero,alive.state.hero,scene);
   assert.equal(left.state.homestead.location,null,scene);
   assert.equal(left.state.hp,1,scene);
  }
 }
});

test('a player with no finished home returns to the safe Cloudhaven clearing',()=>{
 let s=freshServerWorld(1000);
 const cave=CAVES[0];s.state.hero={x:cave.x,y:cave.y};s.state.hp=1;
 s=act(s,{kind:'cave_enter',id:cave.id}).next;
 const run=s.cave.run,enemy=run.enemies[0];run.enemies=[enemy];
 Object.assign(enemy,run.hero,{warn:.01});
 const next=act(s,{kind:'cave_input',x:0,y:0},1050).next;
 assert.equal(next.cave,null);
 assert.equal(next.state.homestead.location,null);
 assert.deepEqual(next.state.hero,{x:7,y:9,moving:false});
 assert.equal(next.state.hp,5);
});
