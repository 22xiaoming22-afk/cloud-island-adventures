import test from 'node:test';
import assert from 'node:assert/strict';
import {applyWorldIntent,freshServerWorld} from '../src/modules/ServerProgress/world-engine.mjs';
import {packWorld,unpackWorld} from '../src/modules/ServerProgress/world-service.mjs';
import {REALMS} from '../outputs/sky-island-preview/rig/realmState.mjs';
import {REALM_PHRASES,realmPhrase} from '../outputs/sky-island-preview/rig/realmPhrases.mjs';
import {taskDefinition} from '../outputs/sky-island-preview/rig/islandTasks.mjs';
const cycle=s=>unpackWorld(JSON.parse(JSON.stringify(packWorld(s))));
test('thirty authored scene questions have distinct IDs, prompts, complete hints and unique answers',()=>{
 const qs=Object.values(REALM_PHRASES).flat();assert.equal(qs.length,30);assert.equal(new Set(qs.map(q=>q.id)).size,30);assert.equal(new Set(qs.map(q=>q.prompt)).size,30);
 for(const q of qs){assert.equal(new Set(q.choices).size,3);assert.ok(q.choices[q.answer]);assert.ok(q.clue.length>10);}
});
for(const realm of REALMS)test(realm.id+': two answers, optional practice, ordered physical steps, entrance, exactly one gear',()=>{
 let w=freshServerWorld(1000);const op=(cmd,ms=0)=>{const r=applyWorldIntent(w,cmd,w.last+ms);if(r.ok)w=cycle(r.next);return r;};
 const cmd={kind:'realm_enter',id:realm.id};assert.equal(op(cmd).reason,'out_of_range');const site=taskDefinition(realm.id);w.state.hero={x:site.x,y:site.y};assert.ok(op(cmd).ok);
 assert.equal(op({kind:'realm_begin'}).reason,'out_of_range');assert.equal(op({kind:'realm_claim'}).ok,false);
 // Isolate map navigation from combat (combat has its own suite). No teleporting over task steps.
 w.cave.run.enemies=[];
 function go(p){assert.ok(op({kind:'realm_walk',x:p.x,y:p.y}).ok);for(let i=0;i<180&&Math.hypot(w.cave.run.hero.x-p.x,w.cave.run.hero.y-p.y)>.15;i++){assert.ok(op({kind:'cave_input',x:0,y:0},500).ok);}assert.ok(Math.hypot(w.cave.run.hero.x-p.x,w.cave.run.hero.y-p.y)<.2);}
 go(realm.goals[0]);assert.ok(op({kind:'realm_begin'}).ok);
 const ids=new Set();for(let n=0;n<10;n++){
  const q=realmPhrase(w.state,realm.id);assert.ok(!ids.has(q.id));ids.add(q.id);
  const choose=(choice,question=q.id)=>op({kind:'realm_answer',question,choice});
  assert.equal(choose((q.answer+1)%3).reason,'wrong_answer');assert.equal(choose(q.answer,'other').ok,false);
  assert.equal(realmPhrase(cycle(w).state,realm.id).id,q.id);assert.ok(choose(q.answer).ok);
  assert.equal(choose(q.answer).ok,false);assert.equal(w.state.realmProgress.runs[realm.id].phase,n===0?'talk':'work');assert.equal(w.state.realmProgress.runs[realm.id].step,0);
 }
 assert.equal(op({kind:'realm_work',step:1}).ok,false);assert.equal(op({kind:'realm_claim'}).ok,false);
 for(let i=0;i<realm.goals.length;i++){go(realm.goals[i]);assert.ok(op({kind:'realm_work',step:i}).ok);}
 assert.equal(op({kind:'realm_claim'}).ok,false);go(w.cave.run.layout.start);
 assert.ok(op({kind:'realm_claim'}).ok);assert.equal(w.cave,null);assert.deepEqual(w.state.rareGear.owned,[realm.reward]);assert.ok(op({kind:'equip_realm',id:realm.reward,wear:true}).ok);assert.ok(w.state.weapon===realm.reward||w.state.rareGear.armor===realm.reward);assert.ok(op(cmd).ok);assert.equal(op({kind:'realm_claim'}).ok,false);
});
