import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createWorldClient} from '../outputs/sky-island-preview/rig/worldCommands.mjs';
import {mountCloudSync} from '../public/cloud-sync/browser.mjs';
import {readProgressMode} from '../public/cloud-sync/authority.mjs';
function fixtures(){
 const id=randomUUID(),log=[],state=new Map();let revision=1,lose=false,changed=false,readFails=false;
 const seen=new Set();const client=()=>createWorldClient({accountId:id,makeId:randomUUID,guard(){if(changed)throw Error('session_blocked');},storage:{getItem:k=>state.get(k)??null,setItem:(k,v)=>state.set(k,v),removeItem:k=>state.delete(k)},locks:{request:async(k,opts,cb)=>cb(true)},request:async(_url,opts)=>{
  if(opts.method==='GET'){if(readFails)return Response.json({error:'unavailable'},{status:503});return Response.json({accountId:id,revision,snapshot:{version:1,island:{world:{}}}});}
  const row=JSON.parse(opts.body);log.push(row);if(seen.has(row.requestId))return Response.json({accountId:id,ok:true,replayed:true,revision:row.revision+1});
  if(row.revision!==revision)return Response.json({error:'conflict'},{status:409});
  seen.add(row.requestId);revision++;if(lose){lose=false;throw Error('reply lost');}return Response.json({ok:true,accountId:id,revision});
 }});
 return {id,client,log,state,lose:()=>{lose=true;},switch:()=>{changed=true;},advance:()=>{revision++;},readFails:b=>{readFails=b;}};
}
test('lost acknowledgement survives reload, retries identical request and reads back before clearing',async()=>{
 const f=fixtures(),a=f.client();await a.refresh();f.lose();await assert.rejects(a.submit({kind:'gather',target:'tree0'}));assert.equal(f.state.size,1);
 a.close();const b=f.client();assert.equal((await b.refresh()).revision,2);assert.deepEqual(f.log[0],f.log[1]);assert.equal(f.state.size,0);
 f.readFails(true);await assert.rejects(b.submit({kind:'build',piece:'floor',turn:0,x:3,y:6}));assert.equal(f.state.size,1);
 f.readFails(false);assert.equal((await b.refresh()).revision,3);assert.deepEqual(f.log[2],f.log[3]);assert.equal(f.state.size,0);
});
test('stale revision does not automatically rebase and changed account never sends',async()=>{
 const f=fixtures(),a=f.client();await a.refresh();f.advance();await assert.rejects(a.submit({kind:'attack',target:'a'}),e=>e.code==='conflict');
 assert.equal(f.log.length,1);assert.equal(f.state.size,0);f.switch();await assert.rejects(a.refresh());await assert.rejects(a.submit({kind:'gather',target:'x'}));assert.equal(f.log.length,1);
});
test('a preserved legacy account starts no synchronizer and never touches any local save, even after a previous opt-in',async()=>{
 const id=randomUUID(),original=globalThis.fetch;let requests=0;
 globalThis.fetch=async url=>{assert.match(url,/^\/api\/game-progress\?slot=1$/);requests++;return Response.json({accountId:id,data:{enabled:false,preserveLegacy:true}});};
 // No window, localStorage or indexedDB here: opening any would fail the test.
 try{const handle=await mountCloudSync({accountId:id});assert.equal(typeof handle.destroy,'function');handle.destroy();assert.equal(requests,1);}finally{globalThis.fetch=original;}
});
test('world UI requires server-confirmed online enrollment; preserved accounts cannot be upgraded by a location or a false flag',async()=>{
 const id=randomUUID(),mode=data=>readProgressMode(id,async()=>Response.json({accountId:id,data}));
 assert.equal(await mode({enabled:true,worldPreview:true}),'world');
 await assert.rejects(()=>mode({enabled:false,worldPreview:true}));
 assert.equal(await mode({enabled:false,preserveLegacy:true}),'preserved');
});
