import test from 'node:test';
import assert from 'node:assert/strict';
import {createActivityReporter,islandActivityArea} from '../outputs/sky-island-preview/rig/activityReporter.mjs';
import {PARENT_AUTH_CHANGE_KEY} from '../outputs/sky-island-preview/rig/parentSession.mjs';

const settle=()=>new Promise(resolve=>setImmediate(resolve));
function fixture({area=null,status=200,enabled=true}={}){
 let now=0,generation='one',tick;
 const win=new EventTarget(),doc=new EventTarget(),calls=[];
 doc.visibilityState='visible';doc.documentElement={dataset:{}};
 Object.assign(win,{document:doc,performance:{now:()=>now},localStorage:{getItem:key=>{
  assert.equal(key,PARENT_AUTH_CHANGE_KEY);return generation;
 }},fetch:async(url,request)=>{calls.push({at:now,url,request});return {status};},
 setInterval:fn=>{tick=fn;return 1;},clearInterval:()=>{tick=undefined;}});
 const reporter=createActivityReporter(win,()=>area,{enabled});
 return {win,doc,calls,reporter,setArea:value=>{area=value;},switchAccount:()=>{generation='two';},
  async at(ms){now=ms;tick?.();await settle();},
  input(){const event=new Event('pointerdown');win.dispatchEvent(event);},
  labels:()=>calls.map(({request})=>request.headers['x-skysprig-area'])};
}

test('a single reporter switches between lobby, Lantern Trail, island and cave with only coarse areas',async()=>{
 const f=fixture({area:'lobby'});await settle();
 f.setArea('story');await f.at(8000);assert.deepEqual(f.labels(),['lobby']);
 await f.at(9001);
 f.setArea('island');await f.at(18002);
 f.setArea('cave');await f.at(27003);
 f.setArea('island');await f.at(36004);
 assert.deepEqual(f.labels(),['lobby','story','island','cave','island']);
 for(const {url,request} of f.calls){
  assert.equal(url,'/api/operations/activity');assert.equal(request.method,'POST');
  assert.deepEqual(Object.keys(request.headers),['x-skysprig-area']);assert.ok(!Object.hasOwn(request,'body'));
 }
 f.reporter.destroy();
});

test('one cross-page confirmation and then slow heartbeats; background, pause and idle are not activity',async()=>{
 const f=fixture({area:'story'});await settle();
 await f.at(9001);await f.at(19000);assert.deepEqual(f.labels(),['story','story']);
 f.doc.visibilityState='hidden';await f.at(60000);
 f.doc.visibilityState='visible';f.doc.documentElement.dataset.parentSessionPaused='true';await f.at(61000);
 f.doc.documentElement.dataset.parentSessionPaused='false';f.win.dispatchEvent(new Event('pagehide'));await f.at(62000);
 f.win.dispatchEvent(new Event('pageshow'));await settle();assert.equal(f.calls.length,3);
 await f.at(100000);f.input();await f.at(130000);assert.equal(f.calls.length,3,'idle and synthetic events are not activity');
 f.reporter.destroy();assert.ok(f.calls[0].request.signal.aborted);
});

test('account switch, denied endpoint, disabled reporters and unknown areas send nothing further',async()=>{
 const f=fixture({area:'room'});await settle();
 f.switchAccount();await f.at(9001);await f.at(60000);assert.deepEqual(f.labels(),['room']);f.reporter.destroy();
 const denied=fixture({area:'story',status:403});await settle();await denied.at(12000);assert.deepEqual(denied.labels(),['story']);denied.reporter.destroy();
 const disabled=fixture({area:'cave',enabled:false}),unknown=fixture({area:'custom'});
 await disabled.at(18000);await unknown.at(18000);assert.equal(disabled.calls.length+unknown.calls.length,0);
 disabled.reporter.destroy();unknown.reporter.destroy();
});

test('island/cave area is selected only after its gameplay is ready',()=>{
 const options={ready:true,preview:false,returning:false,cave:false,caveReady:false};
 assert.equal(islandActivityArea(options),'island');
 assert.equal(islandActivityArea({...options,cave:true}),null);
 assert.equal(islandActivityArea({...options,cave:true,caveReady:true}),'cave');
 for(const veto of [{ready:false},{preview:true},{returning:true}])assert.equal(islandActivityArea({...options,...veto}),null);
});
