import {newSnowRun} from '../outputs/sky-island-preview/cave/snowIsland.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import WebSocket from 'ws';
import {randomUUID} from 'node:crypto';
import {attachWorldSocket} from '../src/modules/ServerProgress/world-socket.mjs';
import {openLiveWorld} from '../src/modules/ServerProgress/world-live.mjs';
import {freshServerWorld,applyWorldIntent} from '../src/modules/ServerProgress/world-engine.mjs';
import {CAVES} from '../outputs/sky-island-preview/cave/caveContent.mjs';
import {packWorld} from '../src/modules/ServerProgress/world-service.mjs';
import {createLiveWorldClient} from '../outputs/sky-island-preview/rig/liveWorldClient.mjs';
const uid='11111111-1111-4111-8111-111111111111',sid='22222222-2222-4222-8222-222222222222';
async function fixture(t,{initial=freshServerWorld(1000),guard,beforeCheckpoint}={}){
 const server=http.createServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 let now=1000,actor;const row={revision:1,roomRevision:1,room:{},snapshot:packWorld(initial),nowMs:now};
 const transport=attachWorldSocket(server,{origin,clock:()=>now,tickMs:100000,authorize:async()=>({accountId:uid,sessionId:sid,expiresAt:1000000}),createActor:async(identity,onEvent)=>{
  actor=await openLiveWorld({...identity,onEvent,clock:()=>now,io:{load:async()=>structuredClone(row),commit:async(id,base,room,command,snapshot)=>{
   if(command.kind==='live_checkpoint')await beforeCheckpoint?.();
   if(row.revision!==base)return {error:'conflict'};row.revision++;row.snapshot=structuredClone(snapshot);return {ok:true,replayed:false,revision:row.revision};
  }}});return actor;
 }});
 const sockets=[];class Socket extends WebSocket{constructor(url){super(url,{headers:{origin}});sockets.push(this);}}
 const clients=[];const client=(accountId=uid)=>{const c=createLiveWorldClient({accountId,url:origin.replace('http:','ws:')+'/api/game-world/live',Socket,guard,makeId:randomUUID,timeoutMs:1500});clients.push(c);return c;};
 t.after(async()=>{clients.forEach(c=>c.close());await transport.close();await new Promise(resolve=>server.close(resolve));});
 return {client,actor:()=>actor,setTime:n=>{now=n;},row,sockets};
}
test('live browser client applies full and delta frames, keeping acceptance separate from durability',async t=>{
 const f=await fixture(t),c=f.client();await c.refresh();c.presence(true);f.setTime(1400);
 const first=await c.submit({kind:'step',x:1,y:0});assert.equal(first.saved,false);assert.equal(first.snapshot.island.world.hero.x,8);
 f.setTime(1800);const second=await c.submit({kind:'step',x:1,y:0});assert.equal(second.snapshot.island.world.hero.x,9);assert.equal(second.sequence,2);
 await f.actor().flush();await new Promise(r=>setTimeout(r,10));assert.equal(c.current().saved,true);assert.equal(c.current().durableSequence,2);
});
test('ordinary cave accepts turn and stop during a pending attack and does not replay either after reconnect',async t=>{
 const base=freshServerWorld(1000),def=CAVES[0];base.state.hero={x:def.x,y:def.y};
 const initial=applyWorldIntent(base,{kind:'cave_enter',id:def.id},1000).next;
 const f=await fixture(t,{initial}),client=f.client(),start=await client.refresh();
 assert.equal(client.caveDirection(1,0),false);
 client.presence(true);assert.equal(client.snowDirection(1,0),false);
 const seen=[];client.subscribe(frame=>seen.push(frame.snapshot.cave?.input));
 // A state frame precedes its input receipt on the socket. Refresh is only
 // valid once the final stop receipt has arrived, including on a busy runner.
 const stopReceipt=new Promise(resolve=>{
  const socket=f.sockets[0],onMessage=raw=>{
   const message=JSON.parse(raw);
   if(message.type==='ack'&&message.intent===4){socket.off('message',onMessage);resolve();}
  };
  socket.on('message',onMessage);
 });
 const attack=client.submit({kind:'cave_attack',target:initial.cave.run.enemies[0].id});
 for(const [x,y] of [[1,0],[0,1],[0,0]])assert.equal(client.caveDirection(x,y),true);
 await attack;
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('missing stop')),500);
  const check=()=>{if(client.current().sequence<start.sequence+4)return;clearTimeout(timer);off();resolve();};
  const off=client.subscribe(check);check();
 });
 assert.deepEqual(seen.slice(-3),[{x:1,y:0},{x:0,y:1},null]);
 await stopReceipt;await f.actor().flush();const restored=await client.refresh();
 assert.notEqual(restored.epoch,start.epoch);assert.equal(restored.sequence,0);assert.equal(restored.snapshot.cave.input,null);
});
test('snow accepts a turn and stop before the first receipt and keeps later actions ordered',async t=>{
 const initial=freshServerWorld(1000);
 initial.cave={id:'snow-island',snow:true,hall:false,run:newSnowRun(),input:null};
 const f=await fixture(t,{initial}),client=f.client();
 const start=await client.refresh();
 assert.equal(client.snowDirection(1,0),false);
 client.presence(true);
 for(const [x,y] of [[1,0],[0,1],[0,0]])assert.equal(client.snowDirection(x,y),true);
 const next=await client.submit({kind:'snow_walk',x:12,y:38});
 assert.equal(next.epoch,start.epoch);assert.equal(next.sequence,start.sequence+4);
 assert.equal(next.snapshot.cave.input,null);
 assert.deepEqual(next.snapshot.cave.run.path.at(-1),{x:12,y:38});
});
test('snow does not wait for an attack receipt to turn or release the direction',async t=>{
 const initial=freshServerWorld(1000),run=newSnowRun();
 const enemy=run.enemies[0];
 Object.assign(enemy,{x:run.hero.x+1,y:run.hero.y});
 initial.cave={id:'snow-island',snow:true,hall:false,run,input:null};
 const f=await fixture(t,{initial}),client=f.client();
 const start=await client.refresh();
 client.presence(true);
 const swing=client.submit({kind:'cave_attack',target:enemy.id});
 assert.equal(client.snowDirection(1,-1),true);
 assert.equal(client.snowDirection(0,0),true);
 await swing;
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(f.actor().current().sequence,start.sequence+3);
 assert.equal(f.actor().current().snapshot.cave.input,null);
});
test('snow holds the same connection through a late checkpoint and drops inputs during the pause',async t=>{
 const initial=freshServerWorld(1000),run=newSnowRun();
 initial.cave={id:'snow-island',snow:true,hall:false,run,input:null};
 let release;
 const delayed=new Promise(resolve=>{release=resolve;});
 const f=await fixture(t,{initial,beforeCheckpoint:()=>delayed});
 const client=f.client(),start=await client.refresh();
 const signals=[];client.onFailure(e=>signals.push(e.code));
 client.presence(true);f.setTime(1400);
 await client.submit({kind:'cave_input',x:1,y:0});
 const firstWrite=f.actor().flush();
 await client.submit({kind:'cave_input',x:0,y:1});
 f.setTime(6500);
 const swing=client.submit({kind:'cave_attack',target:run.enemies[0].id});
 assert.equal(client.snowDirection(-1,0),true);
 await assert.rejects(swing,{code:'checkpoint_wait'});
 assert.equal(client.waitingForSave(),true);
 assert.equal(client.snowDirection(1,0),false);
 await assert.rejects(client.submit({kind:'cave_attack',target:run.enemies[0].id}),{code:'checkpoint_wait'});
 release();await firstWrite;
 assert.equal(f.actor().current().saved,false);
 await f.actor().flush();
 for(let i=0;i<50&&client.waitingForSave();i++)await new Promise(r=>setTimeout(r,10));
 assert.equal(client.waitingForSave(),false);assert.equal(client.connected(),true);
 assert.deepEqual(signals,['checkpoint_wait']);assert.equal(f.sockets.length,1);
 const after=await client.submit({kind:'cave_input',x:0,y:-1});
 assert.equal(after.epoch,start.epoch);assert.equal(after.sequence,3);
 assert.deepEqual(after.snapshot.cave.input,{x:0,y:-1});
});
test('a client cannot accept a different account and cannot continue after close',async t=>{
 const f=await fixture(t),c=f.client('33333333-3333-4333-8333-333333333333');await assert.rejects(c.refresh(),{code:'invalid_response'});c.close();
 await assert.rejects(c.submit({kind:'step',x:1,y:0}));
});
test('an outdoor monster can hit an away player, who can resume on the same socket',async t=>{
 const initial=freshServerWorld(1000),foe=initial.state.objects.find(o=>o.id==='wild-slime0');initial.state.objects=[foe];
 initial.state.hero={x:foe.x+.5,y:foe.y};
 let allowed=true;const f=await fixture(t,{initial,guard:()=>{if(!allowed)throw Error('session_blocked');}}),c=f.client(),start=await c.refresh();
 const actor=f.actor(),sent=[],failures=[];c.onFailure(e=>failures.push(e.code));
 const ws=f.sockets[0],send=ws.send.bind(ws);ws.send=value=>{sent.push(JSON.parse(value));return send(value);};
 c.presence(true);await new Promise(resolve=>setTimeout(resolve,15));
 allowed=false;c.background();c.background();await new Promise(resolve=>setTimeout(resolve,15));
 assert.deepEqual(sent,[{type:'presence',active:true},{type:'presence',active:true,background:true}]);
 await assert.rejects(c.submit({kind:'step',x:1,y:0}),/session_blocked/);
 for(let now=1200;now<=5000;now+=200){f.setTime(now);actor.tick();await new Promise(resolve=>setImmediate(resolve));}
 const away=actor.current();
 assert.equal(away.snapshot.last,5000,'regular outdoor ticks continue beyond the old 3s presence timeout');
 assert.ok(away.snapshot.island.world.hp<start.snapshot.island.world.hp,'the enemy landed a hit');
 assert.deepEqual(away.snapshot.island.world.hero,start.snapshot.island.world.hero);
 assert.equal(away.snapshot.island.world.objects[0].hp,start.snapshot.island.world.objects[0].hp,'no unattended player strike');
 assert.throws(()=>actor.accept({intent:1,requestId:randomUUID(),command:{kind:'step',x:1,y:0}}),{code:'world_paused'});
 allowed=true;c.presence(true);f.setTime(5400);
 const resumed=await c.submit({kind:'step',x:-1,y:0});
 assert.equal(resumed.snapshot.island.world.hero.x,initial.state.hero.x-.5);
 assert.equal(resumed.epoch,start.epoch);assert.equal(f.sockets.length,1);assert.deepEqual(failures,[]);
});
test('a definitive cooldown rejection does not poison the next command or duplicate damage',async t=>{
 const f=await fixture(t),c=f.client();await c.refresh();c.presence(true);f.setTime(1400);await c.submit({kind:'step',x:1,y:0});
 await assert.rejects(c.submit({kind:'step',x:1,y:0}),{code:'cooldown'});
 f.setTime(1800);assert.equal((await c.submit({kind:'step',x:1,y:0})).snapshot.island.world.hero.x,9);
});
test('refresh reconnects from the checkpoint without replaying an action in a new epoch',async t=>{
 const f=await fixture(t),c=f.client();const old=await c.refresh();c.presence(true);f.setTime(1400);await c.submit({kind:'step',x:1,y:0});
 const restored=await c.refresh();assert.notEqual(restored.epoch,old.epoch);assert.equal(restored.sequence,0);assert.equal(restored.snapshot.island.world.hero.x,8);
});
test('an abrupt socket loss reports once and a fresh socket does not repeat the last action',async t=>{
 const f=await fixture(t),c=f.client();const old=await c.refresh();
 c.presence(true);f.setTime(1400);await c.submit({kind:'step',x:1,y:0});
 let resolve;const lost=new Promise(r=>{resolve=r;}),failures=[];
 c.onFailure(error=>{failures.push(error.code);resolve();});f.sockets[0].terminate();await lost;
 const restored=await c.refresh();
 assert.deepEqual(failures,['unavailable']);assert.notEqual(restored.epoch,old.epoch);
 assert.equal(restored.sequence,0);assert.equal(restored.snapshot.island.world.hero.x,8);
});
test('a new same-account socket reports replacement, not a generic connection loss',async t=>{
 const f=await fixture(t),first=f.client(),second=f.client();const old=await first.refresh();
 const lost=new Promise(resolve=>first.onFailure(resolve));
 const next=await second.refresh();assert.notEqual(next.epoch,old.epoch);
 assert.equal((await lost).code,'connection_replaced');
});
test('durable confirmation waits for the DB receipt, without delaying ordinary input acceptance',async t=>{
 const f=await fixture(t),c=f.client();await c.refresh();c.presence(true);f.setTime(1400);
 const accepted=await c.submit({kind:'step',x:1,y:0});let confirmed=false;
 const confirmation=c.confirm(accepted.sequence).then(v=>{confirmed=true;return v;});
 await new Promise(r=>setTimeout(r,10));assert.equal(confirmed,false);
 await f.actor().flush();assert.equal((await confirmation).saved,true);
});
test('closing or replacing the transport cannot falsely confirm pending rewards',async t=>{
 const f=await fixture(t),c=f.client();await c.refresh();c.presence(true);f.setTime(1400);
 const accepted=await c.submit({kind:'step',x:1,y:0}),pending=assert.rejects(c.confirm(accepted.sequence),{code:'closed'});
 c.close();await pending;
});
