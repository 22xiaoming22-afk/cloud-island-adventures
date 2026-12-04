import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {randomUUID as id} from 'node:crypto';
import {buildSpeakingCoinCatalog,realCoinMission} from './speaking-coins-catalog.mjs';
import {createCoinFixture,demoCoinAccounts} from './speaking-coin-fixture.mjs';
import {createLiveCoinService} from './speaking-coins-live.mjs';
import inventory from '../src/modules/Cultivation/questionReview.generated.json' with {type:'json'};

const {missions,artwork,audioFiles,levels}=buildSpeakingCoinCatalog();
const all=[...missions.values()];
test('coin trial covers every written mission and level, with real turn IDs and local audio',()=>{
 const levelIds=levels.map(l=>l.level);
 assert.deepEqual(levelIds,[1,2,2.5,3,4,5,6,7,8,9,10]);
 assert.equal(new Set(all.map(m=>m.world+':'+m.sceneKey)).size,156);
 const bridge=all.filter(m=>m.level===2.5);
 assert.equal(bridge.length,all.filter(m=>m.level===2).length);
 for(const m of bridge){
  const live=realCoinMission(m.id);
  assert.deepEqual(live?.turns.map(t=>t.prompt),m.turns.map(t=>t.prompt),m.id);
  for(const turn of m.turns)assert.ok(turn.audio&&existsSync(audioFiles.get(turn.audio)),turn.id);
 }
 assert.equal(missions.size,945+bridge.length);
 const authored=new Map(all.map(m=>[m.world+':'+m.sceneKey+':'+m.level,m]));
 assert.equal(authored.size,missions.size);
 let expected=0;
 for(const s of inventory.scenes){
  for(const level of levelIds){
   const turns=s.turns.filter(t=>t.levels.includes(level));
   if(!turns.length)continue;
   expected++;
   const mission=authored.get(s.world+':'+s.id+':'+level);
   assert.ok(mission,s.id+' '+level);
   assert.ok(mission.opening&&mission.friend&&existsSync(artwork.get(mission.art)),mission.id);
   assert.deepEqual(mission.turns.map(t=>t.id),turns.map(t=>t.id),mission.id);
   const live=realCoinMission(`${s.world}-${s.id}-level-${level}`);
   assert.ok(live,s.id+' has a real game mission');
   assert.deepEqual(live.turns.map(t=>[t.id,t.prompt,t.goal]),mission.turns.map(t=>[t.id,t.prompt,t.goal]));
   for(const turn of mission.turns){
    assert.ok(turn.prompt&&turn.goal&&turn.model,turn.id);
    assert.ok(turn.audio&&existsSync(audioFiles.get(turn.audio)),turn.id);
   }
  }
 }
 assert.equal(expected+bridge.length,missions.size);
 assert.equal(audioFiles.size,1509+bridge.reduce((sum,m)=>sum+m.turns.length,0));
 assert.equal(missions.get('cloud-fox-level-4').turns.length,3);
 assert.equal(missions.get('berry-hamster-level-4').turns.length,4);
 assert.equal(missions.get('island-mist-trail-level-1').opening,'I am lost. Follow the blue flowers.');
 assert.equal(missions.get('cave-moss-den-level-1').opening,'A vine holds my tail. Water makes it soft.');
 for(const key of ['cave-stormhorn-vault-level-1','cave-unknown-level-1','palace-cultivation-cloud-fox-water-level-99','guided-water-level-1','island-guided-snack-level-1','__proto__'])
  assert.equal(realCoinMission(key),null,key);
});

test('every new mission group uses the same wallet and retains its own run after retry or reconnect',async()=>{
 const f=await createCoinFixture();
 try{
  const {learner,operator}=demoCoinAccounts;
  const picked=['palace-cultivation-moon-bunny-lantern-level-4','island-water-level-4','cave-moss-den-level-6','guided-guided-snack-level-1'].map(key=>missions.get(key));
  await f.grant(operator,learner.id,picked.length,id());
  let accepted=false,clock=0,probes=0;
  const service=createLiveCoinService({db:f,now:()=>clock,transport:{
   ready:true,probe:async()=>{probes++;return true;},evaluate:async()=>accepted,
  }});
  const signal=new AbortController().signal;
  const pcm=Buffer.alloc(18000);for(let i=0;i<pcm.length;i+=2)pcm.writeInt16LE(350,i);
  let balance=picked.length;
  for(const mission of picked){
   clock+=600001;
   const start=(nonce=id())=>service.open({actor:learner,mission,nonce,seen:null,signal});
   const opened=await start();
   assert.equal(opened.state,'opened',mission.id);assert.equal(opened.balance,--balance,mission.id);
   const reply=(turn)=>service.answer({actor:learner,mission,run:opened.id,turn,pcm,signal});
   accepted=false;assert.equal((await reply(0)).state,'retry');
   assert.equal((await start()).id,opened.id);
   assert.equal((await f.status(learner,mission.id)).balance,balance);
   accepted=true;
   for(let turn=0;turn<mission.turns.length;turn++){
    const result=await reply(turn);
    assert.equal(result.state,turn===mission.turns.length-1?'completed':'next');
   }
   assert.deepEqual(await f.status(learner,mission.id),{balance,run:null,lastCompleted:opened.id});
  }
  assert.equal(probes,picked.length);
 }finally{await f.db.close();}
});
