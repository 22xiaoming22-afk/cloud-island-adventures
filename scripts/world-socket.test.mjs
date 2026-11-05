import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import WebSocket from 'ws';
import {attachWorldSocket} from '../src/modules/ServerProgress/world-socket.mjs';
import {openLiveWorld} from '../src/modules/ServerProgress/world-live.mjs';
import {freshServerWorld} from '../src/modules/ServerProgress/world-engine.mjs';
import {packWorld} from '../src/modules/ServerProgress/world-service.mjs';

const accountId='11111111-1111-4111-8111-111111111111',sessionId='22222222-2222-4222-8222-222222222222';
const origin='https://game.example';
async function setup(t){
 const server=http.createServer((req,res)=>res.end('fixture'));let now=1000,stall=null,opens=0;
 const row={revision:1,roomRevision:1,room:{},snapshot:packWorld(freshServerWorld(1000)),nowMs:1000};
 const io={load:async()=>structuredClone(row),async commit(id,base,room,cmd,snapshot){if(stall)await stall;if(base!==row.revision)return {error:'conflict'};row.snapshot=structuredClone(snapshot);row.revision++;return {ok:true,replayed:false,revision:row.revision};}};
 let actor;
 const transport=attachWorldSocket(server,{origin,clock:()=>now,tickMs:100000,authorize:async req=>{
  if(req.headers.cookie!=='synthetic-auth=yes')throw Error('no_auth');return {accountId,sessionId,expiresAt:1000000};
 },createActor:async(identity,onEvent)=>{opens++;actor=await openLiveWorld({...identity,io,clock:()=>now,onEvent});return actor;}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(async()=>{await transport.close();await new Promise(resolve=>server.close(resolve));});
 const url=`ws://127.0.0.1:${server.address().port}/api/game-world/live`;
 function connect(headers={origin,cookie:'synthetic-auth=yes'}){
  const ws=new WebSocket(url,{headers});const frames=[],waiters=[];
  ws.on('message',raw=>{const message=JSON.parse(raw);frames.push(message);for(const f of [...waiters])f(message);});ws.on('error',()=>{});
  const wait=type=>{const present=frames.find(m=>m.type===type);if(present)return Promise.resolve(present);return new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>{waiters.splice(waiters.indexOf(f),1);reject(Error('frame_timeout:'+type));},2000);
   const f=message=>{if(message.type===type){clearTimeout(timeout);waiters.splice(waiters.indexOf(f),1);resolve(message);}};waiters.push(f);
  });};return {ws,frames,wait};
 }
 return {connect,row,transport,url,actor:()=>actor,opens:()=>opens,setTime:n=>{now=n;},stall:()=>{let release;stall=new Promise(resolve=>{release=()=>{stall=null;resolve();};});return release;}};
}
test('real WebSocket accepts input while a previous checkpoint is delayed; messages cannot choose an account',async t=>{
 const f=await setup(t),c=f.connect();const ready=await c.wait('ready');assert.equal(ready.value.accountId,accountId);
 c.ws.send(JSON.stringify({type:'presence',active:true}));
 f.setTime(1400);c.ws.send(JSON.stringify({type:'command',value:{intent:1,requestId:randomUUID(),command:{kind:'step',x:1,y:0}}}));
 assert.equal((await c.wait('ack')).durable,false);assert.equal(f.row.revision,2);
 const release=f.stall(),saving=f.actor().flush();f.setTime(1800);c.frames.length=0;
 c.ws.send(JSON.stringify({type:'command',value:{intent:2,requestId:randomUUID(),command:{kind:'step',x:1,y:0}}}));
 const ack=await c.wait('ack');assert.equal(ack.intent,2);assert.equal(ack.ok,true);assert.equal(f.row.revision,2);
 release();await saving;
 c.ws.send(JSON.stringify({type:'command',value:{accountId:'other',intent:3,requestId:randomUUID(),command:{kind:'step',x:1,y:0}}}));
 assert.equal((await c.wait('error')).error,'invalid_command');assert.equal(f.opens(),1);
});
test('cross-origin upgrades are rejected before authentication or loading a checkpoint',async t=>{
 const f=await setup(t),c=f.connect({origin:'https://attacker.example',cookie:'synthetic-auth=yes'});
 await once(c.ws,'error');assert.equal(f.opens(),0);assert.equal(f.transport.size(),0);
});
test('missing authentication is rejected before the WebSocket opens',async t=>{
 const f=await setup(t),c=f.connect({origin});await once(c.ws,'error');assert.equal(f.opens(),0);
});
test('replacement connection flushes accepted progress and closes the old connection',async t=>{
 const f=await setup(t),first=f.connect();await first.wait('ready');f.setTime(1400);
 first.ws.send(JSON.stringify({type:'presence',active:true}));
 first.ws.send(JSON.stringify({type:'command',value:{intent:1,requestId:randomUUID(),command:{kind:'step',x:1,y:0}}}));await first.wait('ack');
 const closed=once(first.ws,'close'),second=f.connect();const ready=await second.wait('ready');
 assert.equal((await closed)[0],4001);assert.equal(ready.value.snapshot.island.world.hero.x,8);assert.equal(f.transport.size(),1);
});
test('binary frames close only their own connection',async t=>{
 const f=await setup(t),c=f.connect();await c.wait('ready');const close=once(c.ws,'close');c.ws.send(Buffer.from('binary'));
 assert.equal((await close)[0],1008);
});
test('oversized requests are rejected before command processing',async t=>{
 const f=await setup(t),c=f.connect();await c.wait('ready');const close=once(c.ws,'close');c.ws.send('x'.repeat(1025));
 assert.equal((await close)[0],1009);assert.equal(f.row.revision,2);
});
test('shutdown waits for an in-progress actor claim and closes that actor once',async t=>{
 const server=http.createServer();let finish,start,closed=0;
 const starting=new Promise(resolve=>{start=resolve;}),claimed=new Promise(resolve=>{finish=resolve;});
 const live=attachWorldSocket(server,{origin,authorize:async()=>({accountId,sessionId,expiresAt:Date.now()+60000}),createActor:async()=>{
  start();await claimed;return {presence(){},async close(){closed++;return true;}};
 }});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const ws=new WebSocket(`ws://127.0.0.1:${server.address().port}/api/game-world/live`,{headers:{origin}});ws.on('error',()=>{});
 await starting;let done=false;const drain=live.close().then(result=>{done=true;return result;});
 await new Promise(resolve=>setImmediate(resolve));assert.equal(done,false);finish();
 assert.equal(await drain,true);assert.equal(closed,1);assert.equal(live.size(),0);
});
