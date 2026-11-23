import {normalizeTrailReview,normalizeTrailExposure,pickupQuestions,recordTrailReview} from '../outputs/sky-island-preview/rig/trailReview.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {applyWorldIntent,freshServerWorld} from '../src/modules/ServerProgress/world-engine.mjs';
import {packWorld,unpackWorld} from '../src/modules/ServerProgress/world-service.mjs';
import {SNOW_GATE,SNOW_HALL_START} from '../outputs/sky-island-preview/cave/snowIsland.mjs';
import {SNOW_ICE_GATE} from '../outputs/sky-island-preview/rig/snowPreparation.mjs';
import {CAVES} from '../outputs/sky-island-preview/cave/caveContent.mjs';
import {encounters} from '../outputs/sky-island-preview/cave/phraseRescue.mjs';
import {listeningQuestion} from '../outputs/sky-island-preview/cave/caveListening.mjs';
import fs from 'node:fs';
const answers=['guide','walk','pour'];
test('connected listening uses the original three verified rescue answers and exact new audio',()=>{
 const manifest=Object.values(JSON.parse(fs.readFileSync(new URL('../public/assets/cultivation/speech-mini-v1/manifest.json',import.meta.url))).entries);
 for(const [i,cave] of CAVES.filter(c=>!c.dungeon).entries()){
  const q=listeningQuestion(cave.id),original=encounters[cave.id];
  assert.equal(q.id,original.id);assert.equal(q.answer,answers[i]);assert.equal(q.answer,original.answer);
  assert.equal(manifest.find(e=>e.url===q.audio).text,q.scene);
  for(const choice of q.choices)assert.ok(fs.existsSync(new URL('../public'+choice.icon,import.meta.url)),choice.icon);
 }
});
test('Snow Island requires access at the gate and round-trips its outdoor run through Ice Hall',()=>{
 const before=freshServerWorld(0);before.state.objects=[];
 const home={...before.state.hero};
 assert.equal(applyWorldIntent(before,{kind:'cave_enter',id:'snow-island'},0).reason,'out_of_range');
 Object.assign(before.state.hero,SNOW_GATE);
 const joined=applyWorldIntent(before,{kind:'cave_enter',id:'snow-island'},0);
 assert.ok(joined.ok,joined.reason);assert.ok(joined.next.state.snowIsland.visited);
 assert.deepEqual(joined.next.state.hero,{...home,...SNOW_GATE});
 assert.equal(applyWorldIntent(joined.next,{kind:'snow_hall'},0).reason,'out_of_range');
 Object.assign(joined.next.cave.run.hero,SNOW_ICE_GATE);
 const hall=applyWorldIntent(joined.next,{kind:'snow_hall'},1).next;
 assert.ok(hall.cave.hall);assert.deepEqual(hall.cave.run.hero,SNOW_HALL_START);
 const restored=unpackWorld(packWorld(hall));
 assert.equal(restored.cave.run.layout.id,'snow-hall');
 const outdoor=applyWorldIntent(restored,{kind:'snow_hall'},2).next;
 assert.deepEqual(outdoor.cave.run.hero,SNOW_ICE_GATE);
 assert.equal(outdoor.cave.run.layout.id,'snow-island');
});
test('connected finds require proximity and persist bounded rewards without replay duplication',()=>{
 const start=freshServerWorld(0);start.state.objects=[];const h=start.state.hero;
 const pile={id:1,kind:'chest',scene:'island',x:h.x+3,y:h.y,expires:400,amount:4,solved:[]};
 start.trailFinds={active:200,next:350,serial:1,piles:[pile]};
 const begin=world=>applyWorldIntent(world,{kind:'trail_begin',words:['apple','car','cat'],pileId:1},0);
 const answer=(world,word,choice=word)=>applyWorldIntent(world,{kind:'trail_answer',word,choice,pileId:1},0);
 assert.equal(begin(start).reason,'out_of_range');
 assert.equal(answer(start,'apple').reason,'invalid_command');
 pile.x=h.x;
 const offered=begin(start).next;
 assert.equal(answer(offered,'apple','car').reason,'wrong_answer');
 const original=start.state.materials.wood;
 const one=answer(offered,'apple').next;
 assert.equal(one.state.materials.wood,original);
 assert.equal(answer(one,'apple').reason,'invalid_command');
 const two=unpackWorld(packWorld(answer(one,'car').next));
 const completed=answer(two,'cat').next;
 assert.equal(completed.state.materials.wood,original+5);
 assert.equal(answer(completed,'cat').reason,'invalid_command');
});

test('a new player can open chests and then unlock the next word group',()=>{
 const state=normalizeTrailReview(),trail=normalizeTrailExposure();
 const first=pickupQuestions(state,trail,'chest');
 assert.deepEqual(first.map(row=>row.word),['apple','car','cat']);
 for(const question of first){
  assert.equal(question.intro,true);
  assert.equal(question.choices.length,2);
  assert.equal(recordTrailReview(state,question,question.choices.find(word=>word!==question.word),{pickup:true}).done,false);
  assert.equal(recordTrailReview(state,question,question.word,{pickup:true}).correct,true);
 }
 const next=pickupQuestions(state,trail,'chest');
 assert.deepEqual(next.map(row=>row.word),['apple','car','cat']);
 for(const question of next){
  assert.equal(question.intro,false);
  assert.equal(question.choices.length,3);
  assert.equal(recordTrailReview(state,question,question.word,{pickup:true}).correct,true);
 }
 const later=pickupQuestions(state,trail,'chest');
 assert.deepEqual(later.map(row=>row.word),['banana','bread','cup']);
 assert.ok(later.every(row=>row.intro));
 assert.deepEqual(pickupQuestions(state,trail,'chest',['banana']).map(row=>row.word),['bread','cup']);
});
