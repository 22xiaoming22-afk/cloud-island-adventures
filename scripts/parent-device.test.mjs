import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {DEVICE_OWNER_KEY,isParentUserId,isLocalProgressKey,checkDeviceAccount,claimDeviceAccount} from '../src/modules/ParentAccess/devicePolicy.mjs';
import {requireParentDevice,mountParentIslandLifecycle} from '../outputs/sky-island-preview/rig/parentDevice.mjs';
import {PARENT_AUTH_CHANGE_KEY,PARENT_AUTH_CHANNEL,readParentSession,createParentSessionLifecycle,signalParentAuthChange,confirmParentSession} from '../src/modules/ParentAccess/parentSession.mjs';

const PARENT_A='11111111-1111-4111-8111-111111111111';
const PARENT_B='22222222-2222-4222-8222-222222222222';

function storageFixture(entries=[]){
 const values=new Map(entries),reads=[],writes=[];
 return {values,reads,writes,get length(){return values.size;},key:index=>[...values.keys()][index]??null,
  getItem(key){reads.push(key);assert.equal(key,DEVICE_OWNER_KEY,'must never read saved progress values');return values.get(key)??null;},
  setItem(key,value){writes.push([key,value]);assert.equal(key,DEVICE_OWNER_KEY,'may only write the owner marker');values.set(key,value);},
 };
}

test('new device records only an opaque owner; same parent is allowed and another is blocked',()=>{
 const storage=storageFixture();assert.equal(checkDeviceAccount(storage,PARENT_A).status,'allowed');
 assert.deepEqual(storage.writes,[[DEVICE_OWNER_KEY,PARENT_A]]);
 assert.equal(checkDeviceAccount(storage,PARENT_A).status,'allowed');
 assert.equal(checkDeviceAccount(storage,PARENT_B).status,'different-owner');
 assert.equal(claimDeviceAccount(storage,PARENT_B).status,'different-owner');
 assert.deepEqual(storage.writes,[[DEVICE_OWNER_KEY,PARENT_A]]);
});

test('every main slot and island slot including test needs explicit legacy claim without reading values',()=>{
 for(const slot of ['1','2','3','test'])for(const key of ['pokemon-adventure-save-v2-slot-'+slot,'cloudhaven.private-preview.world.v1.slot-'+slot])for(const suffix of ['','.backup','.damaged','.migration-backup','.legacy-source','.lake-cleanup-backup']){
  const storage=storageFixture([[key+suffix,'synthetic-unread-record']]);
  assert.equal(checkDeviceAccount(storage,PARENT_A).status,'claim-required',key+suffix);
  assert.equal(storage.writes.length,0);
  assert.equal(claimDeviceAccount(storage,PARENT_A).status,'allowed');
  assert.equal(storage.values.get(key+suffix),'synthetic-unread-record');
  assert.deepEqual(storage.writes,[[DEVICE_OWNER_KEY,PARENT_A]]);
 }
});

test('old shared keys and active island metadata prevent automatic claiming',()=>{
 for(const key of ['pokemon-adventure-save-v1','pokemon-adventure-active-slot','cloudhaven.private-preview.world.v1','cloudhaven.active-slot']){
  assert.equal(isLocalProgressKey(key),true);const storage=storageFixture([[key,'synthetic']]);
  assert.equal(checkDeviceAccount(storage,PARENT_A).status,'claim-required');assert.equal(storage.writes.length,0);
 }
 assert.equal(isLocalProgressKey(DEVICE_OWNER_KEY),false);assert.equal(isLocalProgressKey('unrelated-ui-theme'),false);
});

test('claim never replaces an owner created after the confirmation screen was shown',()=>{
 const storage=storageFixture([['pokemon-adventure-save-v1','synthetic']]);
 assert.equal(checkDeviceAccount(storage,PARENT_A).status,'claim-required');storage.values.set(DEVICE_OWNER_KEY,PARENT_B);
 assert.equal(claimDeviceAccount(storage,PARENT_A).status,'different-owner');assert.equal(storage.writes.length,0);
});

test('blocked storage and malformed identities fail closed without modifying progress',()=>{
 for(const storage of [null,{get length(){throw Error('blocked');}},{length:1,key(){throw Error('blocked');},getItem(){return null;}},{length:0,key(){return null;},getItem(){return null;},setItem(){throw Error('quota');}}])assert.equal(checkDeviceAccount(storage,PARENT_A).status,'storage-unavailable');
 for(const id of ['',null,'parent-a','parent@example.invalid','with space','<script>','11111111-1111-4111-8111-11111111111g','11111111111141118111111111111111',PARENT_A+'extra']){
  const storage=storageFixture();assert.equal(checkDeviceAccount(storage,id).status,'invalid-user');assert.equal(storage.reads.length,0);assert.equal(storage.writes.length,0);
 }
});

test('parent ownership accepts only UUID-shaped verified identities',()=>{
 for(const id of [PARENT_A,PARENT_B,'aabbccdd-1234-4abc-8def-aabbccddeeff','AABBCCDD-1234-4ABC-8DEF-AABBCCDDEEFF'])assert.equal(isParentUserId(id),true);
 for(const id of [undefined,{},42,'parent-a','not-a-user-id','aabbccdd-1234-4abc-8def-aabbccddeefg'])assert.equal(isParentUserId(id),false);
 const storage=storageFixture([[DEVICE_OWNER_KEY,'legacy-non-uuid-owner']]);
 assert.equal(checkDeviceAccount(storage,PARENT_A).status,'different-owner');
 assert.equal(claimDeviceAccount(storage,PARENT_A).status,'different-owner');
 assert.equal(storage.writes.length,0,'malformed old owner markers must never be overwritten');
});

function guardFixture(access,{required=true,storage=storageFixture(),pathname='/island/starter.html',search='?synthetic-private-query=not-forwarded',failure=false}={}){
 const redirects=[],requests=[];let storageCalls=0;
 const run=()=>requireParentDevice({document:{documentElement:{dataset:{parentAccess:required?'required':undefined}}},location:{pathname,search,replace:value=>redirects.push(value)},storage:()=>{storageCalls++;return storage;},fetcher:async(url,options)=>{requests.push({url,options});if(failure)throw Error('offline');return {ok:true,json:async()=>access};}});
 return {run,redirects,requests,storageCalls:()=>storageCalls,storage};
}
const active={configured:true,authenticated:true,active:true,userId:PARENT_A};

test('legacy/tour without the required flag performs no session or storage access',async()=>{
 const fixture=guardFixture(null,{required:false});assert.equal(await fixture.run(),true);assert.equal(fixture.requests.length,0);assert.equal(fixture.storageCalls(),0);
});

test('island checks only the same-origin no-store session before local ownership',async()=>{
 const fixture=guardFixture(active);assert.equal(await fixture.run(),true);assert.equal(fixture.redirects.length,0);
 assert.equal(fixture.requests.length,1);const {signal,...options}=fixture.requests[0].options;
 assert.equal(fixture.requests[0].url,'/parents/session');assert.ok(signal instanceof AbortSignal);
 assert.deepEqual(options,{method:'GET',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{Accept:'application/json'}});
 assert.equal(fixture.storageCalls(),1);assert.deepEqual(fixture.storage.writes,[[DEVICE_OWNER_KEY,PARENT_A]]);
});

const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('temporary Auth and access lookup failures are not mistaken for logout or revoked access',async()=>{
 for(const envelope of [{configured:true,authenticated:false,active:false,status:'unavailable'},{...active,active:false,status:'unavailable'}]){
  assert.deepEqual(await readParentSession(async()=>({ok:true,json:async()=>envelope}),PARENT_A),{status:'unavailable'});
 }
});

test('offline invalidates an old verification and online starts a fresh same-account check',async()=>{
 const f=lifecycleFixture({initiallyVerified:true});
 f.win.dispatchEvent(new Event('focus'));f.win.dispatchEvent(new Event('offline'));
 assert.equal(f.requests[0].options.signal.aborted,true);assert.equal(f.states.at(-1),'unavailable');
 f.requests[0].resolve(active);await flush();assert.equal(f.states.at(-1),'unavailable');
 f.win.dispatchEvent(new Event('online'));assert.equal(f.requests.length,2);assert.equal(f.states.at(-1),'checking');
 f.requests[1].resolve(active);await flush();assert.equal(f.states.at(-1),'allowed');
 f.lifecycle.destroy();f.win.dispatchEvent(new Event('online'));f.doc.dispatchEvent(new Event('parent-session-recheck'));assert.equal(f.requests.length,2);
});

test('manual reconnect rechecks Auth, shares in-flight verification, and never bypasses takeover',async()=>{
 for(const status of ['allowed','replaced','different-user','unavailable']){
  const f=lifecycleFixture({initiallyVerified:true});
  // Bridge the real lifecycle into the same DOM events used by the island.
  const publish=()=>{const status=f.states.at(-1);f.doc.dispatchEvent(new CustomEvent('parent-session-state',{detail:{status}}));};
  f.win.dispatchEvent(new Event('offline'));
  const first=confirmParentSession({document:f.doc}),second=confirmParentSession({document:f.doc});
  const settled=Promise.allSettled([first,second]);assert.equal(f.requests.length,1);
  f.requests[0].resolve(status==='allowed'?active:status==='replaced'?{status:'replaced'}:status==='different-user'?{...active,userId:PARENT_B}:{status:'unavailable'});
  await flush();publish();const results=await settled;
  assert.ok(results.every(v=>v.status===(status==='allowed'?'fulfilled':'rejected')));
  if(status==='replaced'){f.win.dispatchEvent(new Event('online'));assert.equal(f.requests.length,1);}
  f.lifecycle.destroy();
 }
});

test('reconnect verification is bounded if the lifecycle is missing',async()=>{
 await assert.rejects(confirmParentSession({document:new EventTarget(),timeoutMs:3}),{code:'session_unavailable'});
});
test('a matching form receipt triggers a fresh same-owner check; no stale game ever unlocks',async()=>{
 const nonce='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
 for(const outcome of ['same','other','signed-out','replaced','owner-changed','generation-changed']){
  const win=new EventTarget(),doc=new EventTarget(),states=[],requests=[];doc.hidden=false;doc.cookie='';
  const markers=new Map([[DEVICE_OWNER_KEY,PARENT_A],[PARENT_AUTH_CHANGE_KEY,nonce]]);
  win.localStorage={getItem:key=>markers.get(key)??null,setItem:(key,v)=>markers.set(key,v)};
  let reloads=0;win.location={reload(){reloads++;}};
  const life=createParentSessionLifecycle({userId:PARENT_A,window:win,document:doc,initiallyVerified:true,recoverGame:true,channelFactory:()=>null,onState:s=>states.push(s),
   fetcher:()=>new Promise(r=>requests.push(access=>r({ok:true,json:async()=>access})))});
  const ev=storageEvent(PARENT_AUTH_CHANGE_KEY);Object.defineProperty(ev,'newValue',{value:nonce});win.dispatchEvent(ev);
  await life.verify();assert.equal(requests.length,0);assert.equal(states.at(-1),'checking');
  doc.cookie='skysprig_auth_done='+nonce;win.dispatchEvent(new Event('focus'));assert.equal(requests.length,1);
  if(outcome==='owner-changed')win.localStorage.setItem(DEVICE_OWNER_KEY,PARENT_B);
  if(outcome==='generation-changed')win.localStorage.setItem(PARENT_AUTH_CHANGE_KEY,PARENT_B);
  requests[0](outcome==='other'?{...active,userId:PARENT_B}:outcome==='replaced'?{status:'replaced'}:outcome==='signed-out'?{authenticated:false}:active);
  await flush();assert.equal(reloads,outcome==='same'?1:0,outcome);assert.equal(states.filter(s=>s==='allowed').length,1);
  life.destroy();
 }
});
test('connected auth recovery requires the same verified account without accessing the legacy owner',async()=>{
 const nonce='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
 for(const same of [true,false]){
  const win=new EventTarget(),doc=new EventTarget(),states=[];
  doc.hidden=false;doc.cookie='skysprig_auth_done='+nonce;
  let reloads=0,checks=0;
  win.localStorage={getItem:key=>{assert.equal(key,PARENT_AUTH_CHANGE_KEY);return nonce;}};
  win.location={reload(){reloads++;}};
  const life=createParentSessionLifecycle({userId:PARENT_A,window:win,document:doc,initiallyVerified:true,recoverGame:true,serverAccount:true,channelFactory:()=>null,
   onState:s=>states.push(s),fetcher:async()=>{checks++;return {ok:true,json:async()=>({...active,userId:same?PARENT_A:PARENT_B})};}});
  const ev=storageEvent(PARENT_AUTH_CHANGE_KEY);Object.defineProperty(ev,'newValue',{value:nonce});win.dispatchEvent(ev);
  await flush();assert.equal(checks,1);assert.equal(reloads,same?1:0);assert.deepEqual(states,same?['allowed','checking']:['allowed','checking','different-user']);
  life.destroy();
 }
});
function lifecycleFixture({initiallyVerified=false,channelFactory=()=>null}={}){
 const win=new EventTarget(),doc=new EventTarget(),states=[],requests=[];doc.hidden=false;
 const fetcher=(url,options)=>new Promise(resolve=>requests.push({url,options,resolve:access=>resolve({ok:true,json:async()=>access})}));
 const lifecycle=createParentSessionLifecycle({userId:PARENT_A,window:win,document:doc,fetcher,onState:status=>states.push(status),initiallyVerified,channelFactory,timeoutMs:1000});
 return {win,doc,states,requests,lifecycle};
}
function storageEvent(key){const event=new Event('storage');Object.defineProperty(event,'key',{value:key});return event;}

test('resuming a game waits for a fresh verified session and rejects a different parent',async()=>{
 const f=lifecycleFixture({initiallyVerified:true});assert.deepEqual(f.states,['allowed']);
 f.win.dispatchEvent(new Event('blur'));assert.equal(f.states.at(-1),'suspended');
 f.win.dispatchEvent(new Event('focus'));assert.equal(f.states.at(-1),'checking');assert.equal(f.requests.length,1);
 f.requests[0].resolve({...active,userId:PARENT_B});await flush();assert.equal(f.states.at(-1),'different-user');
 f.win.dispatchEvent(new Event('pageshow'));assert.equal(f.states.at(-1),'checking');
 f.requests[1].resolve(active);await flush();assert.equal(f.states.at(-1),'allowed');f.lifecycle.destroy();
});

test('hidden or superseded responses cannot reopen a suspended game',async()=>{
 const f=lifecycleFixture();assert.equal(f.states.at(-1),'checking');
 f.doc.hidden=true;f.doc.dispatchEvent(new Event('visibilitychange'));assert.equal(f.states.at(-1),'suspended');assert.equal(f.requests[0].options.signal.aborted,true);
 f.requests[0].resolve(active);await flush();assert.equal(f.states.at(-1),'suspended');
 f.doc.hidden=false;f.doc.dispatchEvent(new Event('visibilitychange'));f.win.dispatchEvent(new Event('focus'));
 assert.equal(f.requests.length,2);assert.equal(f.requests[1].options.signal.aborted,false);
 f.requests[1].resolve({configured:true,authenticated:false,active:false});await flush();assert.equal(f.states.at(-1),'signed-out');
 f.lifecycle.destroy();f.win.dispatchEvent(new Event('focus'));assert.equal(f.requests.length,2);
});

test('cross-tab auth changes lock immediately and cannot race the still-old cookie into resuming',async()=>{
 const f=lifecycleFixture();f.win.dispatchEvent(storageEvent(PARENT_AUTH_CHANGE_KEY));
 assert.equal(f.states.at(-1),'auth-change');assert.equal(f.requests[0].options.signal.aborted,true);
 f.requests[0].resolve(active);await flush();assert.equal(f.states.at(-1),'auth-change');
 f.win.dispatchEvent(new Event('focus'));f.win.dispatchEvent(new Event('pageshow'));assert.equal(f.requests.length,1);f.lifecycle.destroy();
 let channel,closed=false;const b=lifecycleFixture({initiallyVerified:true,channelFactory:name=>{assert.equal(name,PARENT_AUTH_CHANNEL);return channel={onmessage:null,close(){closed=true;}};}});
 channel.onmessage({data:{type:'unrelated'}});assert.equal(b.states.at(-1),'allowed');
 channel.onmessage({data:{type:'parent-auth-change'}});assert.equal(b.states.at(-1),'auth-change');b.lifecycle.destroy();assert.equal(closed,true);
});

test('session timeout, invalid JSON and non-OK replies fail closed without storage or provider details',async()=>{
 let signal;const timed=await readParentSession(async(_url,options)=>{signal=options.signal;return new Promise(()=>{});},PARENT_A,{timeoutMs:3});
 assert.deepEqual(timed,{status:'unavailable'});assert.equal(signal.aborted,true);
 for(const response of [{ok:false,json:async()=>active},{ok:true,json:async()=>{throw Error('synthetic private detail');}},{ok:true,json:async()=>({...active,userId:'malformed'})}]){
  assert.deepEqual(await readParentSession(async()=>response,PARENT_A),{status:'unavailable'});
 }
});

test('auth signaling contains only a generic transition and never reads form values or saves',()=>{
 const writes=[],messages=[],names=[];let closed=false;
 signalParentAuthChange({storage:()=>({setItem:(key,value)=>writes.push([key,value])}),nonce:()=> 'synthetic-opaque-transition',channelFactory:name=>{names.push(name);return {postMessage:value=>messages.push(value),close(){closed=true;}};}});
 assert.deepEqual(writes,[[PARENT_AUTH_CHANGE_KEY,'synthetic-opaque-transition']]);assert.deepEqual(names,[PARENT_AUTH_CHANNEL]);assert.deepEqual(messages,[{type:'parent-auth-change',transition:'synthetic-opaque-transition'}]);assert.equal(closed,true);
 const form=fs.readFileSync(new URL('../src/modules/ParentAccess/ParentForm.tsx',import.meta.url),'utf8');assert.match(form,/<ParentAuthSignal\s*\/>/);
 const sender=fs.readFileSync(new URL('../src/modules/ParentAccess/ParentAuthSignal.tsx',import.meta.url),'utf8');assert.doesNotMatch(sender,/FormData|\.elements|\.value|localStorage|password|email/);
});

class SyntheticElement extends EventTarget{
 constructor(tag){super();this.tag=tag;this.style={};this.children=[];this.hidden=false;this.open=false;}
 setAttribute(){}
 append(...children){this.children.push(...children);}
 contains(target){return target===this||this.children.some(child=>child.contains(target));}
 showModal(){this.open=true;}
 close(){this.open=false;}
 remove(){}
}
test('island lifecycle curtain pauses synchronously, blocks input, and resumes only the same owner',async()=>{
 const win=new EventTarget(),doc=new EventTarget();win.CustomEvent=CustomEvent;doc.hidden=false;doc.documentElement={dataset:{}};doc.body=new SyntheticElement('body');doc.createElement=tag=>new SyntheticElement(tag);
 const requests=[],store=storageFixture([[DEVICE_OWNER_KEY,PARENT_A]]);
 const guard=mountParentIslandLifecycle({window:win,document:doc,location:{pathname:'/island/',search:'?slot=1',reload(){}},storage:()=>store,userId:PARENT_A,channelFactory:()=>null,fetcher:()=>new Promise(resolve=>requests.push(access=>resolve({ok:true,json:async()=>access})))});
 const curtain=doc.body.children[0];assert.equal(doc.documentElement.dataset.parentSessionPaused,'false');assert.equal(curtain.hidden,true);
 win.dispatchEvent(new Event('blur'));assert.equal(doc.documentElement.dataset.parentSessionPaused,'true');assert.equal(curtain.hidden,true);
 const click=new Event('click',{cancelable:true});win.dispatchEvent(click);assert.equal(click.defaultPrevented,true);
 win.dispatchEvent(new Event('focus'));assert.equal(doc.documentElement.dataset.parentSessionPaused,'true');requests[0](active);await flush();assert.equal(doc.documentElement.dataset.parentSessionPaused,'false');
 win.dispatchEvent(storageEvent(PARENT_AUTH_CHANGE_KEY));assert.equal(doc.documentElement.dataset.parentSessionPaused,'true');
 assert.equal(curtain.open,true);win.dispatchEvent(new Event('focus'));assert.equal(requests.length,1);assert.equal(store.writes.length,0);guard.destroy();
});

test('curtain keyboard events cannot leak to global gameplay handlers; native control defaults remain',()=>{
 const win=new EventTarget(),doc=new EventTarget();win.CustomEvent=CustomEvent;doc.hidden=false;doc.documentElement={dataset:{}};doc.body=new SyntheticElement('body');doc.createElement=tag=>new SyntheticElement(tag);
 const guard=mountParentIslandLifecycle({window:win,document:doc,location:{pathname:'/island/',search:'',reload(){}},storage:()=>storageFixture([[DEVICE_OWNER_KEY,PARENT_A]]),userId:PARENT_A,channelFactory:()=>null});
 win.dispatchEvent(storageEvent(PARENT_AUTH_CHANGE_KEY));
 const curtain=doc.body.children[0],retry=curtain.children[0].children[2];let gameplayKeys=0,allowedClicks=0;
 for(const type of ['keydown','keyup','keypress'])win.addEventListener(type,()=>gameplayKeys++,{capture:true});
 for(const type of ['keydown','keyup','keypress'])for(const key of ['w','ArrowUp','j','e','Tab','Enter',' ','Escape']){
  const event=new Event(type,{cancelable:true});Object.defineProperty(event,'target',{value:retry});Object.defineProperty(event,'key',{value:key});
  win.dispatchEvent(event);assert.equal(gameplayKeys,0,key+' '+type);assert.equal(event.defaultPrevented,key==='Escape',key+' preserves only safe native defaults');
 }
 win.addEventListener('click',()=>allowedClicks++);const click=new Event('click',{cancelable:true});Object.defineProperty(click,'target',{value:retry});win.dispatchEvent(click);
 assert.equal(click.defaultPrevented,false);assert.equal(allowedClicks,1,'dialog controls remain clickable');
 const cancel=new Event('cancel',{cancelable:true});curtain.dispatchEvent(cancel);assert.equal(cancel.defaultPrevented,true,'Escape cannot dismiss the lock');
 assert.equal(curtain.open,true);guard.destroy();
});

test('an offline island retains its mounted game and its retry verifies without reloading',async()=>{
 const win=new EventTarget(),doc=new EventTarget();win.CustomEvent=CustomEvent;doc.hidden=false;doc.documentElement={dataset:{}};doc.body=new SyntheticElement('body');doc.createElement=tag=>new SyntheticElement(tag);
 const game=new SyntheticElement('canvas');doc.body.append(game);let reloads=0,requests=0,available=false;
 const guard=mountParentIslandLifecycle({window:win,document:doc,location:{pathname:'/island/',reload(){reloads++;}},storage:()=>storageFixture([[DEVICE_OWNER_KEY,PARENT_A]]),userId:PARENT_A,channelFactory:()=>null,
  fetcher:async()=>{requests++;return {ok:true,json:async()=>available?active:{configured:true,authenticated:false,active:false,status:'unavailable'}};}});
 const curtain=doc.body.children[1],[heading,note,retry,center]=curtain.children[0].children;
 win.dispatchEvent(new Event('offline'));assert.equal(heading.textContent,'網路連線中斷');assert.equal(center.hidden,true);assert.equal(doc.body.children[0],game);
 assert.match(note.textContent,/進度沒有重設/);assert.equal(doc.documentElement.dataset.parentSessionPaused,'true');
 retry.onclick();await flush();assert.equal(doc.documentElement.dataset.parentSessionPaused,'true');assert.equal(heading.textContent,'網路連線中斷');
 available=true;retry.onclick();await flush();assert.equal(reloads,0);assert.equal(requests,2);assert.equal(curtain.hidden,true);assert.equal(doc.documentElement.dataset.parentSessionPaused,'false');assert.equal(doc.body.children[0],game);guard.destroy();
});

test('online-world offline leaves the map visible but blocks gameplay until verified',async()=>{
 const win=new EventTarget(),doc=new EventTarget();win.CustomEvent=CustomEvent;doc.hidden=false;doc.documentElement={dataset:{}};doc.body=new SyntheticElement('body');doc.createElement=tag=>new SyntheticElement(tag);
 const guard=mountParentIslandLifecycle({window:win,document:doc,location:{pathname:'/island/'},storage:()=>storageFixture([[DEVICE_OWNER_KEY,PARENT_A]]),userId:PARENT_A,channelFactory:()=>null,worldMode:true,fetcher:async()=>({ok:true,json:async()=>active})});
 const curtain=doc.body.children[0];win.dispatchEvent(new Event('offline'));
 assert.equal(curtain.hidden,true);assert.equal(doc.documentElement.dataset.parentSessionPaused,'true');
 const tap=target=>{const event=new Event('click',{cancelable:true});Object.defineProperty(event,'target',{value:target});win.dispatchEvent(event);return event.defaultPrevented;};
 assert.equal(tap({}),true);assert.equal(tap({closest:s=>s==='.world-connection-notice'}),false);
 win.dispatchEvent(new Event('online'));await flush();assert.equal(doc.documentElement.dataset.parentSessionPaused,'false');
 win.dispatchEvent(storageEvent(PARENT_AUTH_CHANGE_KEY));assert.equal(curtain.open,true);assert.equal(tap({closest:()=>true}),true);
 guard.destroy();
});
test('all island combat frame entrances stop before simulation while parent session is suspended',()=>{
 for(const [relative,name,boundary]of [
  ['../outputs/sky-island-preview/game.mjs','tick','if(!frameReady'],
  ['../outputs/sky-island-preview/cave-ui.mjs','frame','if(syncRunHeroHealth'],
  ['../outputs/sky-island-preview/rig/realmUI.mjs','frame','if(syncRunHeroHealth'],
  ['../outputs/sky-island-preview/rig/snowIslandUI.mjs','frame','if(syncRunHeroHealth'],
 ]){
  const source=fs.readFileSync(new URL(relative,import.meta.url),'utf8'),start=source.indexOf('function '+name+'(ms){'),end=source.indexOf(boundary,start),prefix=source.slice(start,end);
  assert.ok(start>=0&&end>start);assert.match(prefix,/parentSessionPaused==='true'/);assert.doesNotMatch(prefix,/saveWorld\(|\.write\(|defense\.paused\s*=/);
  for(const paused of [true,false]){
   const context={open:true,cloudSource:false,cloudSend:null,last:0,held:new Set(['w']),keys:new Set(['w']),attackBuffer:{clear(){}},telemetry:{suspend(){}},document:{hidden:false,documentElement:{dataset:{parentSessionPaused:String(paused)}}},requestAnimationFrame(){},advanced:0};
   vm.runInNewContext(prefix+'advanced++;}\n'+name+'(100);',context);assert.equal(context.advanced,paused?0:1,relative);
  }
 }
 const starter=fs.readFileSync(new URL('../outputs/sky-island-preview/rig/starterJourneyUI.mjs',import.meta.url),'utf8');
 assert.match(starter,/parent-session-state/);assert.match(starter,/function transact\(change\)\{if\(document\.documentElement\.dataset\.parentSessionPaused==='true'\)return Promise\.resolve\(false\)/);
});

test('React retains the visible game during routine rechecks, inert until verified, hidden on auth failure',()=>{
 const boundary=fs.readFileSync(new URL('../src/modules/ParentAccess/DeviceAccountBoundary.tsx',import.meta.url),'utf8');
 assert.match(boundary,/createParentSessionLifecycle\(\{userId,recoverGame:/);
 assert.match(boundary,/showGame=started===userId&&\(status==='allowed'\|\|waiting\)/);
 assert.match(boundary,/<div hidden=\{!showGame\} inert=\{status!=='allowed'\}/);
 assert.match(boundary,/waiting&&started!==userId&&<AdventureLoading/);
 assert.match(boundary,/status==='checking'&&started===userId/);
 assert.match(boundary,/if\(!confirmed\|\|!sessionAllowed\.current\)return/);
 assert.equal(fs.readFileSync(new URL('../outputs/sky-island-preview/rig/parentSession.mjs',import.meta.url),'utf8'),fs.readFileSync(new URL('../src/modules/ParentAccess/parentSession.mjs',import.meta.url),'utf8'));
});

test('unauthenticated, uninvited and failed sessions never touch device or island storage',async()=>{
 for(const [access,failure,target] of [[{configured:true,authenticated:false,active:false},false,'login'],[{configured:true,authenticated:true,active:false},false,'invite'],[active,true,'login'],[null,false,'login']]){
  const fixture=guardFixture(access,{failure});assert.equal(await fixture.run(),false);assert.equal(fixture.storageCalls(),0);assert.deepEqual(fixture.redirects,[(target==='login'?'/login':'/parents/invite')+'?next=%2Fisland%2Fstarter.html']);
 }
});

test('a malformed session user ID never obtains the local storage handle',async()=>{
 for(const userId of ['parent-a','',null,{},'11111111-1111-4111-8111-11111111111g']){
  const fixture=guardFixture({...active,userId});
  assert.equal(await fixture.run(),false);assert.equal(fixture.storageCalls(),0);assert.equal(fixture.storage.reads.length,0);assert.equal(fixture.storage.writes.length,0);
  assert.equal(fixture.redirects[0],'/login?next=%2Fisland%2Fstarter.html');
 }
});

test('every legal slot is preserved through a parent redirect, with all other query values dropped',async()=>{
 for(const slot of ['1','2','3','test']){
  const fixture=guardFixture({configured:true,authenticated:false,active:false},{search:'?slot='+slot+'&nickname=synthetic-unforwarded&ticket=synthetic-unforwarded&nonce=synthetic-unforwarded'});
  assert.equal(await fixture.run(),false);assert.equal(fixture.storageCalls(),0);
  assert.deepEqual(fixture.redirects,['/login?next='+encodeURIComponent('/island/starter.html?slot='+slot)]);
  assert.doesNotMatch(fixture.redirects[0],/nickname|ticket|nonce|synthetic-unforwarded/);
 }
});

test('invalid, duplicate, oversized and inherited slot selectors are never forwarded',async()=>{
 for(const search of ['?slot=4','?slot=0','?slot=parent','?slot=TEST','?slot=','?slot=1&slot=2','?slot=test&slot=test','?slot=1%26nickname%3Dprivate','?slot=1&padding='+'.'.repeat(2048),null]){
  const fixture=guardFixture({configured:true,authenticated:false,active:false},{search});
  assert.equal(await fixture.run(),false);assert.deepEqual(fixture.redirects,['/login?next=%2Fisland%2Fstarter.html']);assert.equal(fixture.storageCalls(),0);
 }
});

test('invite and device redirects keep only their validated slot context',async()=>{
 const invite=guardFixture({configured:true,authenticated:true,active:false},{search:'?slot=3&nickname=synthetic-private'});
 assert.equal(await invite.run(),false);assert.deepEqual(invite.redirects,['/parents/invite?next='+encodeURIComponent('/island/starter.html?slot=3')]);assert.equal(invite.storageCalls(),0);
 const device=guardFixture(active,{storage:storageFixture([[DEVICE_OWNER_KEY,PARENT_B]]),search:'?slot=test&nickname=synthetic-private'});
 assert.equal(await device.run(),false);assert.deepEqual(device.redirects,['/parents/device?next='+encodeURIComponent('/island/starter.html?slot=test')]);assert.equal(device.storage.writes.length,0);
});

test('legacy progress and different parent redirect to device without reading or erasing records',async()=>{
 for(const entries of [[['pokemon-adventure-save-v2-slot-3','synthetic-unread-record']],[[DEVICE_OWNER_KEY,PARENT_B],['cloudhaven.private-preview.world.v1.slot-test','synthetic-unread-record']]]){
  const storage=storageFixture(entries),before=new Map(storage.values),fixture=guardFixture(active,{storage});
  assert.equal(await fixture.run(),false);assert.deepEqual(fixture.redirects,['/parents/device?next=%2Fisland%2Fstarter.html']);assert.deepEqual(storage.values,before);assert.equal(storage.writes.length,0);
 }
});

test('device failure cannot open game storage and return target contains only a safe own pathname',async()=>{
 const fixture=guardFixture(active,{storage:{get length(){throw Error('blocked');}},pathname:'//example.invalid/unsafe'});
 assert.equal(await fixture.run(),false);assert.deepEqual(fixture.redirects,['/parents/device?next=%2Fisland%2F']);
});

test('generated island policy stays byte-identical and both entry points gate before game/storage',()=>{
 const policy=fs.readFileSync(new URL('../src/modules/ParentAccess/devicePolicy.mjs',import.meta.url),'utf8');
 assert.equal(fs.readFileSync(new URL('../outputs/sky-island-preview/rig/parentDevicePolicy.mjs',import.meta.url),'utf8'),policy);
 const bootstrap=fs.readFileSync(new URL('../outputs/sky-island-preview/rig/gameBootstrap.mjs',import.meta.url),'utf8');
 assert.match(bootstrap,/requireParentDevice\(\)\.then\(allowed=>\{if\(!allowed\)\{entrance\.remove\(\);return;\}/);
 assert.ok(bootstrap.indexOf('requireParentDevice().then')<bootstrap.indexOf("import('../game.mjs')"));
 const starter=fs.readFileSync(new URL('../outputs/sky-island-preview/rig/starterJourneyUI.mjs',import.meta.url),'utf8');
 assert.ok(starter.indexOf('if(!await requireParentDevice())')<starter.indexOf('await prepareSlot(localStorage'));
 assert.ok(starter.indexOf('if(!await requireParentDevice())')<starter.indexOf('await openIslandStore('));
});

test('invite and shared forms match the server POST field contract without echoing a code',()=>{
 const invite=fs.readFileSync(new URL('../src/app/parents/invite/page.tsx',import.meta.url),'utf8');
 const shared=fs.readFileSync(new URL('../src/modules/ParentAccess/ParentForm.tsx',import.meta.url),'utf8');
 assert.match(invite,/name="invite_code"/);assert.doesNotMatch(invite,/name="inviteCode"/);
 assert.match(invite,/<ParentForm action="redeem"/);assert.doesNotMatch(invite,/defaultValue=|query\.(?:code|invite)|searchParams\.(?:code|invite)/);
 assert.match(shared,/action="\/parents\/actions" method="post"/);assert.match(shared,/name="consent" value="on"/);
 assert.match(shared,/Object\.prototype\.hasOwnProperty\.call\(messages,rawStatus\)/);
});

test('verification instructions require the initiating browser and parent UI remains readable',()=>{
 // Signup/recovery now render the shared AccountPages; the old routes only redirect.
 for(const file of ['../src/app/parents/check-email/page.tsx','../src/modules/ParentAccess/AccountPages.tsx']){
  const source=fs.readFileSync(new URL(file,import.meta.url),'utf8');
  assert.match(source,/同一台裝置、同一個瀏覽器使用者設定檔/);assert.match(source,/最新的郵件連結/);
 }
 const email=fs.readFileSync(new URL('../src/app/parents/check-email/page.tsx',import.meta.url),'utf8');
 assert.match(email,/不要改用其他瀏覽器或郵件程式內建的瀏覽器/);
 const css=fs.readFileSync(new URL('../src/modules/ParentAccess/ParentForm.module.css',import.meta.url),'utf8');
 assert.match(css,/\.card p,\.card li,\.card label,\.card input,\.card button,\.card a,\.card small\{font-size:18px;/);
 assert.match(css,/\.field input\{[^}]*min-height:56px/);
 assert.match(css,/\.button\{[^}]*min-height:56px/);
});
