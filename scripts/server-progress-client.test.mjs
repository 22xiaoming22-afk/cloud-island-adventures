import test from 'node:test';
import assert from 'node:assert/strict';
import {createProgressClient,browserProgressClient,ProgressError} from '../src/modules/ServerProgress/client.mjs';
import {confirmAction} from '../src/modules/ServerProgress/acknowledgement.mjs';
const uid='11111111-2222-4333-8444-555555555555',other='aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const buy={type:'purchase',kind:'avatar',itemId:'cloud-robes'};
function fixture(){
 let row=null,revision=1,balance=20,serial=0,alive=true,offline=false,lost=false,reject='',delay=null,identity=uid;
 const requests=[],receipts=new Map(),states=[];
 const envelope=data=>({accountId:identity,data});
 const io={accountId:uid,slot:1,guard(){if(!alive)throw new ProgressError('account_changed');},uuid:()=>`70000000-0000-4000-8000-${String(++serial).padStart(12,'0')}`,lock:async fn=>fn(),onState:s=>states.push(s),
  readPending:()=>structuredClone(row),writePending:value=>{row=structuredClone(value);},clearPending:id=>{assert.equal(id,row.requestId);row=null;},
  read:async()=>{if(offline)throw new ProgressError('connection');return envelope({enabled:true,initialized:true,revision,state:{balance}});},
  send:async value=>{
   requests.push(structuredClone(value));assert.deepEqual(row,value);
   if(delay)await delay;if(offline)throw new ProgressError('connection');if(reject)throw new ProgressError(reject);
   if(!receipts.has(value.requestId)){if(value.revision!==revision)throw new ProgressError('conflict');balance-=3;revision++;receipts.set(value.requestId,true);}
   if(lost){lost=false;throw new ProgressError('connection');}
   return envelope({ok:true,revision,state:{balance},result:{charged:3}});
  }};
 return {io,client:createProgressClient(io),requests,states,get pending(){return row;},get balance(){return balance;},get revision(){return revision;},offline:v=>{offline=v;},lose:()=>{lost=true;},revoke:()=>{alive=false;},identity:v=>{identity=v;},reject:v=>{reject=v;},remoteChange:()=>{revision++;},delay:p=>{delay=p;}};
}
test('a purchase is journaled before sending and changes state only after acknowledgement',async()=>{
 const f=fixture();await f.client.load();let release;f.delay(new Promise(resolve=>{release=resolve;}));const promise=f.client.submit(buy);
 await new Promise(resolve=>setImmediate(resolve));assert.equal(f.states.at(-1).state.balance,20);assert.ok(f.pending);
 await assert.rejects(f.client.submit(buy),e=>e.code==='busy');release();await promise;
 assert.equal(f.states.at(-1).state.balance,17);assert.equal(f.pending,null);assert.equal(f.requests.length,1);
});
test('lost response, browser reload and explicit retry reuse the exact operation',async()=>{
 const f=fixture();await f.client.load();f.lose();await assert.rejects(f.client.submit(buy),e=>e.code==='connection');
 assert.equal(f.balance,17);assert.equal(f.client.snapshot().state.balance,20);const pending=structuredClone(f.pending);
 const next=createProgressClient(f.io);await next.load();assert.deepEqual(f.requests[1],pending);assert.equal(next.snapshot().state.balance,17);assert.equal(f.balance,17);assert.equal(f.pending,null);
});
test('disconnect never grants an optimistic purchase and blocks new commands behind the journal',async()=>{
 const f=fixture();await f.client.load();f.offline(true);await assert.rejects(f.client.submit(buy));
 assert.equal(f.balance,20);await assert.rejects(f.client.submit({...buy,itemId:'phoenix-robes'}),e=>e.code==='pending');
 f.offline(false);await f.client.load();assert.equal(f.balance,17);
});
test('revision conflicts refresh the state but never silently replay the purchase on a new revision',async()=>{
 const f=fixture();await f.client.load();f.remoteChange();await assert.rejects(f.client.submit(buy),e=>e.code==='conflict');
 assert.equal(f.pending,null);assert.equal(f.requests.length,1);assert.equal(f.balance,20);assert.equal(f.client.snapshot().revision,2);
 await f.client.submit(buy);assert.equal(f.balance,17);assert.notEqual(f.requests[0].requestId,f.requests[1].requestId);
});
test('rate limits retain uncertain operation identity; explicit server rejection clears it',async()=>{
 const f=fixture();await f.client.load();f.reject('rate_limited');await assert.rejects(f.client.submit(buy));const id=f.pending.requestId;
 f.reject('');await f.client.load();assert.equal(f.requests[1].requestId,id);
 f.reject('not_enough_coins');await assert.rejects(f.client.submit(buy));assert.equal(f.pending,null);
});
test('changed account, closed view and malformed replies cannot be applied or clear the old journal',async()=>{
 for(const end of ['identity','revoke','close']){
  const f=fixture();await f.client.load();let release;f.delay(new Promise(resolve=>{release=resolve;}));const result=f.client.submit(buy);await new Promise(resolve=>setImmediate(resolve));
  if(end==='identity')f.identity(other);else if(end==='revoke')f.revoke();else f.client.close();release();await assert.rejects(result);assert.ok(f.pending);assert.equal(f.states.length,1);
 }
 const f=fixture();f.io.send=async()=>({accountId:uid,data:{ok:true,revision:NaN,state:{}}});await f.client.load();await assert.rejects(f.client.submit(buy),e=>e.code==='invalid_response');assert.ok(f.pending);
});
test('damaged journals and storage failures fail closed before the network',async()=>{
 const f=fixture();f.io.readPending=()=>({wrong:true});await assert.rejects(f.client.load(),e=>e.code==='journal_damaged');assert.equal(f.requests.length,0);
 const g=fixture();await g.client.load();g.io.writePending=()=>{throw Error('quota');};await assert.rejects(g.client.submit(buy));assert.equal(g.requests.length,0);
});
test('three slots and accounts have separate small journals, no existing save key is written',async()=>{
 const store=new Map(),requests=[];const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 const make=(accountId,slot)=>browserProgressClient({accountId,slot,guard(){},storage,locks:{request:(_key,_options,fn)=>fn({})},uuid:()=>other,
  request:async(url,options)=>{requests.push([url,options]);if(options.method==='POST')throw Error('offline');return Response.json({accountId,data:{enabled:true,initialized:true,revision:1,state:{balance:20}}});}});
 for(const [account,slot]of [[uid,1],[uid,2],[other,1]]){const c=make(account,slot);await c.load();await assert.rejects(c.submit(buy));}
 assert.equal(store.size,3);assert.ok([...store.keys()].every(k=>k.startsWith('skysprig-server-command-v1:')));
 for(const [,options]of requests){assert.equal(options.credentials,'same-origin');assert.equal(options.cache,'no-store');assert.equal(options.redirect,'error');}
 assert.throws(()=>make(uid,4),e=>e.code==='invalid_scope');
});
test('two tabs cannot enter a command journal together, missing lock support never degrades silently',async()=>{
 assert.throws(()=>browserProgressClient({accountId:uid,slot:1,guard(){},locks:null}),e=>e.code==='locking_unavailable');
 const c=browserProgressClient({accountId:uid,slot:1,guard(){},storage:{getItem:()=>null},locks:{request:(_k,_o,fn)=>fn(null)}});
 await assert.rejects(c.load(),e=>e.code==='busy');
});
test('room success and purchase sound wait for the receipt; failures never announce ownership',async()=>{
 const notices=[];let release;const gate=new Promise(resolve=>{release=resolve;});
 const result=confirmAction(()=>gate,(...args)=>notices.push(args),'Added to your backpack',true);
 assert.equal(notices.length,0);release(true);assert.equal(await result,true);assert.deepEqual(notices,[['Added to your backpack',true]]);
 for(const action of [()=>false,()=>Promise.reject(Error('synthetic offline'))]){
  notices.length=0;assert.equal(await confirmAction(action,(...args)=>notices.push(args),'Added to your backpack',true),false);
  assert.equal(notices.length,1);assert.equal(notices[0][1],undefined);assert.doesNotMatch(notices[0][0],/Added/);
 }
});
