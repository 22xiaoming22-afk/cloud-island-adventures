import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {makeWorldDelta,applyWorldDelta} from '../outputs/sky-island-preview/rig/worldDelta.mjs';
import {createWorldClient} from '../outputs/sky-island-preview/rig/worldCommands.mjs';
import {freshServerWorld} from '../src/modules/ServerProgress/world-engine.mjs';
import {packWorld,executeWorld} from '../src/modules/ServerProgress/world-service.mjs';
const wire=v=>JSON.parse(JSON.stringify(v));
const visible=v=>{const {buildHistory,...rest}=v;void buildHistory;return rest;};
function fixture(){
 let snapshot=wire(packWorld(freshServerWorld(10000))),revision=1,now=11000;const receipts=new Map();
 return {advance(){now+=500;},snapshot:()=>snapshot,revision:()=>revision,
  io:{load:async()=>({snapshot:wire(snapshot),revision,nowMs:now,roomRevision:1,room:{}}),
   commit:async(id,base,_room,_command,next)=>{
    if(receipts.has(id))return {...receipts.get(id),replayed:true};
    if(base!==revision)return {error:'conflict'};
    assert(next);snapshot=wire(next);revision++;
    const receipt={ok:true,replayed:false,revision};receipts.set(id,receipt);return receipt;
   }}};
}
test('delta reconstructs exact wire data without changing its base, including deletion and actor reorder',()=>{
 const before=wire(packWorld(freshServerWorld(0))),after=structuredClone(before);
 after.island.world.hero.x+=.125;after.island.world.objects[0].hp=1;
 delete after.island.world.objects[1].type;
 [after.island.world.objects[2],after.island.world.objects[3]]=[after.island.world.objects[3],after.island.world.objects[2]];
 const original=JSON.stringify(before),delta=makeWorldDelta(before,after,5);
 assert(delta);assert.deepEqual(applyWorldDelta(before,delta,5),after);assert.equal(JSON.stringify(before),original);
 after.island.world.objects.pop();const removed=makeWorldDelta(before,after,5);
 if(removed)assert.deepEqual(applyWorldDelta(before,removed,5),after);
});
test('wrong base, prototype paths, array holes and malformed operations are rejected',()=>{
 const base={array:[1],safe:{x:1}};
 for(const ops of [[[['__proto__','polluted'],true]],[[['safe','constructor','prototype'],{}]],[[['array','3'],2]],[[['array','0']]],[[['missing','x'],1]],[[[],1,2]]]){
  assert.throws(()=>applyWorldDelta(base,{format:'world-delta-v1',baseRevision:1,ops},1));
 }
 assert.throws(()=>applyWorldDelta(base,{format:'world-delta-v1',baseRevision:2,ops:[]},1));
 assert.equal({}.polluted,undefined);assert.deepEqual(base,{array:[1],safe:{x:1}});
});
test('only exact committed revisions emit deltas; legacy clients and replay keep full read-back behavior',async()=>{
 const f=fixture(),before=visible(f.snapshot()),cmd={requestId:randomUUID(),revision:1,command:{kind:'outdoor_tick'}};
 const result=await executeWorld(f.io,cmd,{delta:true});assert(result.delta);assert.equal(result.snapshot,undefined);
 assert.deepEqual(applyWorldDelta(before,result.delta,1),visible(f.snapshot()));
 const replay=await executeWorld(f.io,cmd,{delta:true});assert.equal(replay.replayed,true);assert.equal(replay.delta,undefined);assert.equal(f.revision(),2);
 f.advance();const legacy=await executeWorld(f.io,{...cmd,requestId:randomUUID(),revision:2});assert(legacy.snapshot);assert.equal(legacy.delta,undefined);
});
test('client applies negotiated deltas, malformed delta reads back, lost acknowledgement preserves journal',async()=>{
 const f=fixture(),accountId=randomUUID(),storage=new Map();let gets=0,lose=false,corrupt=false;
 const client=createWorldClient({accountId,makeId:randomUUID,storage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},locks:{request:async(_k,_o,fn)=>fn(true)},request:async(_url,options)=>{
  if(options.method==='GET'){gets++;return Response.json({accountId,revision:f.revision(),snapshot:visible(f.snapshot())});}
  assert.equal(options.headers['X-Skysprig-World-Delta'],'1');
  const result=await executeWorld(f.io,JSON.parse(options.body),{delta:true});
  if(lose){lose=false;throw Error('lost reply');}
  if(corrupt&&result.delta)result.delta.baseRevision+=10;
  return Response.json({accountId,...result});
 }});
 await client.refresh();await client.submit({kind:'outdoor_tick'});assert.equal(gets,1);assert.deepEqual(client.current().snapshot,visible(f.snapshot()));
 f.advance();corrupt=true;await client.submit({kind:'outdoor_tick'});assert.equal(gets,2);assert.deepEqual(client.current().snapshot,visible(f.snapshot()));
 f.advance();corrupt=false;lose=true;await assert.rejects(client.submit({kind:'outdoor_tick'}));assert.equal(storage.size,1);
 const revision=f.revision();await client.refresh();assert.equal(f.revision(),revision);assert.equal(storage.size,0);assert.equal(gets,3);
});
test('30 real world steps reduce wire bytes while preserving every authoritative value',async t=>{
 const f=fixture();let full=0,small=0,view=visible(f.snapshot());const start=performance.now();
 for(let i=0;i<30;i++){
  f.advance();const revision=f.revision(),result=await executeWorld(f.io,{requestId:randomUUID(),revision,command:{kind:'steer_path',fromX:view.island.world.hero.x,fromY:view.island.world.hero.y,dirs:i%2?'6':'2'}},{delta:true});
  assert.equal(result.ok,true);const next=visible(f.snapshot());full+=Buffer.byteLength(JSON.stringify(next));small+=Buffer.byteLength(JSON.stringify(result.delta??result.snapshot));
  view=result.delta?applyWorldDelta(view,result.delta,revision):result.snapshot;assert.deepEqual(view,next);
 }
 assert(small<full*.25);t.diagnostic(JSON.stringify({fullBytes:full,deltaBytes:small,reductionPercent:Math.round((1-small/full)*100),testMs:Math.round(performance.now()-start)}));
});
