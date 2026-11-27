import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {openLiveWorld} from '../src/modules/ServerProgress/world-live.mjs';
import {freshServerWorld,applyWorldIntent} from '../src/modules/ServerProgress/world-engine.mjs';
import {packWorld} from '../src/modules/ServerProgress/world-service.mjs';
import {CAVES} from '../outputs/sky-island-preview/cave/caveContent.mjs';
import {flightState} from '../outputs/sky-island-preview/rig/islandFlight.mjs';
import {newSnowRun} from '../outputs/sky-island-preview/cave/snowIsland.mjs';

const accountId='11111111-1111-4111-8111-111111111111',sessionId='22222222-2222-4222-8222-222222222222';
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};};
const drain=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(initial=freshServerWorld(1000)){
 let now=1000,delay=null,denied=null,uncertain=false,activeWrites=0,maxWrites=0;
 const row={revision:1,snapshot:packWorld(initial),roomRevision:1,room:{},nowMs:now};
 const receipts=new Map(),calls=[],events=[];
 const io={load:async()=>structuredClone(row),async commit(requestId,base,room,command,snapshot){
  calls.push({requestId,base,room,command,snapshot:structuredClone(snapshot)});activeWrites++;maxWrites=Math.max(maxWrites,activeWrites);
  try{if(delay)await delay.promise;if(denied)return {error:denied};
   const old=receipts.get(requestId);if(old)return {...old,replayed:true};
   if(base!==row.revision||room!==row.roomRevision)return {error:'conflict'};
   row.snapshot=structuredClone(snapshot);row.revision++;
   const receipt={ok:true,replayed:false,revision:row.revision};receipts.set(requestId,receipt);
   if(uncertain){uncertain=false;throw Error('response_lost');}return receipt;
  }finally{activeWrites--;}
 }};
 return {row,calls,events,io,clock:()=>now,setTime:n=>{now=n;},delay:()=>{delay=deferred();return delay;},resume:()=>{const p=delay;delay=null;p?.resolve();},deny:value=>{denied=value;},uncertain:()=>{uncertain=true;},maxWrites:()=>maxWrites,
  open:()=>openLiveWorld({accountId,sessionId,io,clock:()=>now,onEvent:e=>events.push(e)})};
}
const packet=(intent,command)=>({intent,requestId:randomUUID(),command});
test('flight keeps held direction through delayed refresh; landing clears it immediately',async()=>{
 const initial=freshServerWorld(1000);
 initial.flight={...flightState(),active:true,position:{x:-1,y:5},anchor:{x:3,y:6},input:{x:0,y:0}};
 const f=fixture(initial),actor=await f.open();
 assert.equal(actor.accept(packet(1,{kind:'flight_input',x:-1,y:0})).ok,true);
 let previous=-1;
 for(const time of [1200,1400,1600,1800,2000,2200]){
  f.setTime(time);actor.presence(true);actor.tick();
  const x=actor.current().snapshot.flight.position.x;
  assert.ok(x<previous);previous=x;
 }
 assert.equal(actor.accept(packet(2,{kind:'land'})).ok,true);
 const landed=actor.current().snapshot.flight;
 assert.equal(landed.active,false);assert.equal(landed.position,null);assert.deepEqual(landed.input,{x:0,y:0});
});
test('Snow Island keeps walking through a delayed receipt and follows a tapped route after input expires',async()=>{
 const initial=freshServerWorld(1000),run=newSnowRun();
 initial.cave={id:'snow-island',snow:true,hall:false,input:null,run};
 const f=fixture(initial),actor=await f.open();
 const tick=time=>{f.setTime(time);actor.presence(true);actor.tick();return actor.current().snapshot.cave.run.hero.x;};
 assert.ok(actor.accept(packet(1,{kind:'cave_input',x:1,y:0})).ok);
 const at800=tick(1800),at1200=tick(2200);
 assert.ok(at1200>at800);
 const atExpiry=tick(2800);assert.equal(atExpiry,at1200);
 assert.ok(actor.accept(packet(2,{kind:'snow_walk',x:19,y:38})).ok);
 const routeStart=tick(3000);
 assert.ok(tick(3400)>routeStart);
 const stopped=actor.current().snapshot.cave.run.hero.x;
 actor.presence(false);f.setTime(3800);actor.presence(true);
 assert.equal(tick(4000),stopped);
 await actor.close();
});
test('live actor acknowledges legal input while DB is stalled, without claiming a durable save',async()=>{
 const f=fixture(),actor=await f.open();const starting=actor.current().snapshot.island.world.hero;
 f.setTime(1400);assert.equal(actor.accept(packet(1,{kind:'step',x:1,y:0})).ok,true);
 f.delay();const saving=actor.flush();
 f.setTime(1800);const next=actor.accept(packet(2,{kind:'step',x:1,y:0}));assert.equal(next.ok,true);assert.equal(next.durable,false);
 assert.equal(actor.current().snapshot.island.world.hero.x,starting.x+2);
 assert.equal(actor.status().durableSequence,0);assert.equal(f.maxWrites(),1);
 f.resume();await saving;assert.equal(actor.status().durableSequence,1);assert.equal(actor.current().saved,false);
 await actor.flush();assert.equal(actor.current().saved,true);assert.equal(f.row.snapshot.island.world.hero.x,starting.x+2);
});
test('autonomous monsters and pets advance without waiting for another HTTP input or database reply',async()=>{
 const f=fixture(),actor=await f.open();f.setTime(1200);actor.tick();f.delay();const saving=actor.flush();
 for(let n=1400;n<=2800;n+=200){f.setTime(n);actor.presence(true);actor.tick();}
 // presence must not reset the simulation clock when it is already active.
 assert.ok(actor.status().sequence>=2);assert.equal(actor.status().durableSequence,0);
 f.resume();await saving;await actor.close();
});
test('duplicate attacks cannot deal damage twice; reusing an intent with changed content is rejected',async()=>{
 const state=freshServerWorld(1000),foe=state.state.objects.find(o=>o.id==='wild-slime0');state.state.hero={x:foe.x,y:foe.y};foe.hp=20;
 const f=fixture(state),actor=await f.open(),p=packet(1,{kind:'attack',target:foe.id});
 assert.equal(actor.accept(p).ok,true);const hp=actor.current().snapshot.island.world.objects.find(o=>o.id===foe.id).hp;
 f.setTime(2000);assert.equal(actor.accept(p).replayed,true);assert.equal(actor.current().snapshot.island.world.objects.find(o=>o.id===foe.id).hp,hp);
 assert.throws(()=>actor.accept({...p,command:{kind:'gather',target:'tree0'}}),{code:'request_reused'});
 assert.throws(()=>actor.accept(packet(3,{kind:'step',x:1,y:0})),{code:'intent_out_of_order'});
});
test('invalid commands do not change the world or call the database',async()=>{
 const f=fixture(),actor=await f.open(),before=actor.current();
 for(const [i,command] of [{kind:'attack',target:'wild-slime0',damage:1000},{kind:'grant',crystal:99},{kind:'step',x:99,y:0}].entries())assert.equal(actor.accept(packet(i+1,command)).ok,false);
 assert.deepEqual(actor.current().snapshot,before.snapshot);assert.equal(f.calls.length,1);
 assert.throws(()=>actor.accept({...packet(4,{}),accountId:'other'}),{code:'invalid_command'});
});
test('unknown commit result retries exact request, base, payload and bytes without replaying combat',async()=>{
 const f=fixture(),actor=await f.open();f.setTime(1400);actor.accept(packet(1,{kind:'step',x:1,y:0}));f.uncertain();await actor.flush();
 assert.equal(actor.current().saved,false);assert.equal(f.row.revision,3);
 f.setTime(2000);await actor.flush();assert.equal(actor.current().saved,true);assert.equal(f.row.revision,3);
 assert.deepEqual(f.calls[1],f.calls[2]);assert.equal(actor.status().sequence,1);
});
test('a slow DB cannot accumulate infinite provisional progress, then resumes only after catching up',async()=>{
 const f=fixture(),actor=await f.open();f.setTime(1400);actor.accept(packet(1,{kind:'step',x:1,y:0}));f.delay();const saving=actor.flush();
 f.setTime(1800);actor.accept(packet(2,{kind:'step',x:1,y:0}));
 f.setTime(6400);actor.tick();assert.equal(actor.status().phase,'saving');
 assert.throws(()=>actor.accept(packet(3,{kind:'step',x:1,y:0})),{code:'save_pending'});
 f.resume();await saving;assert.equal(actor.status().phase,'saving');
 await actor.flush();assert.equal(actor.status().phase,'active');assert.equal(actor.current().saved,true);
 assert.throws(()=>actor.accept(packet(3,{kind:'step',x:1,y:0})),{code:'world_paused'});
});
test('healthy background checkpoints do not trigger a periodic five-second freeze',async()=>{
 const f=fixture(),actor=await f.open();
 for(let n=1200;n<21000;n+=200){f.setTime(n);actor.presence(true);actor.tick();await drain();assert.equal(actor.status().phase,'active');}
 assert.ok(f.calls.length>10);assert.equal(await actor.close(),true);
});
test('same account in another process claims a new revision and fences old writes',async()=>{
 const f=fixture(),old=await f.open();f.setTime(1400);old.accept(packet(1,{kind:'step',x:1,y:0}));
 const replacement=await f.open();assert.equal(replacement.current().snapshot.island.world.hero.x,7);
 await old.flush();assert.equal(old.status().phase,'stopped');assert.equal(old.status().lastError,'conflict');
 assert.equal(f.row.snapshot.live.epoch,replacement.current().epoch);
 assert.throws(()=>old.accept(packet(2,{kind:'step',x:1,y:0})),{code:'conflict'});
});
test('revoked access stops input and never reports uncommitted progress as saved',async()=>{
 const f=fixture(),actor=await f.open();f.setTime(1400);actor.accept(packet(1,{kind:'step',x:1,y:0}));f.deny('access_required');await actor.flush();
 assert.equal(actor.status().phase,'stopped');assert.equal(actor.current().saved,false);assert.equal(f.row.revision,2);
});
test('room revision changes stop the actor instead of overwriting another equipment update',async()=>{
 const f=fixture(),actor=await f.open();f.setTime(1400);actor.accept(packet(1,{kind:'step',x:1,y:0}));f.row.roomRevision++;
 await actor.flush();assert.equal(actor.status().lastError,'conflict');assert.equal(f.row.revision,2);
});
test('hidden/disconnected clients do not continue held cave movement or attack targets',async()=>{
 const s=freshServerWorld(1000),def=CAVES[0];s.state.hero={x:def.x,y:def.y};const cave=applyWorldIntent(s,{kind:'cave_enter',id:def.id},1000).next;
 const f=fixture(cave),actor=await f.open();actor.accept(packet(1,{kind:'cave_input',x:1,y:0}));
 actor.presence(false);const before=actor.current().snapshot.cave.run.hero;
 f.setTime(3000);actor.tick();assert.deepEqual(actor.current().snapshot.cave.run.hero,before);
 assert.equal(actor.current().snapshot.cave.input,null);
 f.setTime(5000);actor.presence(true);assert.equal(actor.current().snapshot.last,5000);
});
test('background presence cannot activate a paused island or keep an indoor or flight scene running',async()=>{
 const ground=fixture(),open=await ground.open();
 open.presence(false);open.presence(true,true);ground.setTime(1400);open.tick();assert.equal(open.current().sequence,0);
 const room=freshServerWorld(1000),def=CAVES[0];room.state.hero={x:def.x,y:def.y};
 const entered=applyWorldIntent(room,{kind:'cave_enter',id:def.id},1000).next;
 const inside=fixture(entered),cave=await inside.open();
 cave.accept(packet(1,{kind:'cave_input',x:1,y:0}));cave.presence(true,true);
 const before=cave.current();inside.setTime(3000);cave.tick();
 assert.equal(cave.current().sequence,before.sequence);assert.equal(cave.current().snapshot.cave.input,null);
 const initial=freshServerWorld(1000);
 initial.flight={...flightState(),active:true,position:{x:-1,y:5},anchor:{x:3,y:6},input:{x:0,y:0}};
 const flight=fixture(initial),sky=await flight.open();
 sky.accept(packet(1,{kind:'flight_input',x:-1,y:0}));sky.presence(true,true);
 flight.setTime(3000);sky.tick();assert.deepEqual(sky.current().snapshot.flight.position,{x:-1,y:5});
 assert.deepEqual(sky.current().snapshot.flight.input,{x:0,y:0});
});
test('public snapshots cannot mutate authoritative state or disclose construction undo data',async()=>{
 const f=fixture(),actor=await f.open(),s=actor.current();s.snapshot.island.world.objects[0].hp=9999;
 assert.notEqual(actor.current().snapshot.island.world.objects[0].hp,9999);
 assert.equal(Object.hasOwn(s.snapshot,'buildHistory'),false);assert.equal(Object.hasOwn(s.snapshot,'live'),false);
});
test('no legacy migration or offline catchup is performed by the live actor',async()=>{
 const f=fixture();f.row.snapshot=null;await assert.rejects(f.open(),{code:'not_initialized'});assert.equal(f.calls.length,0);
 const g=fixture();g.setTime(1000000);const actor=await g.open();assert.equal(actor.current().snapshot.last,1000000);
 assert.equal(actor.current().snapshot.island.world.defeated,0);
});
test('live grid paths consume legal movement credit despite an intervening monster tick',async()=>{
 const f=fixture(),actor=await f.open();f.setTime(1400);actor.tick();f.setTime(1600);
 const answer=actor.accept(packet(1,{kind:'walk_path',fromX:7,fromY:9,dirs:'EE'}));assert.equal(answer.ok,true);
 assert.equal(actor.current().snapshot.island.world.hero.x,9);
 assert.equal(actor.accept(packet(2,{kind:'step',x:1,y:0})).error,'cooldown');
});
test('request IDs cannot be replayed with a different transport sequence',async()=>{
 const f=fixture(),actor=await f.open(),p=packet(1,{kind:'step',x:1,y:0});f.setTime(1400);actor.accept(p);
 f.setTime(1800);assert.throws(()=>actor.accept({...p,intent:2}),{code:'request_reused'});
});
test('shutdown resolves an uncertain receipt then saves all later accepted actions',async()=>{
 const f=fixture(),actor=await f.open();f.setTime(1400);actor.accept(packet(1,{kind:'step',x:1,y:0}));
 f.uncertain();await actor.flush();f.setTime(1800);actor.accept(packet(2,{kind:'step',x:1,y:0}));
 assert.equal(await actor.close(),true);assert.equal(f.row.snapshot.island.world.hero.x,9);
 assert.equal(actor.status().sequence,actor.status().durableSequence);assert.deepEqual(f.calls[1],f.calls[2]);
});
test('shutdown fails closed after bounded database failures instead of claiming progress saved',async()=>{
 const f=fixture(),actor=await f.open();f.setTime(1400);actor.accept(packet(1,{kind:'step',x:1,y:0}));
 f.deny('unavailable');assert.equal(await actor.close(),false);assert.equal(f.calls.length,4);
 assert.equal(actor.current().saved,false);assert.equal(f.row.revision,2);
});
