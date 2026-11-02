import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';

const adjacent=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const root=fs.existsSync(path.join(adjacent,'outputs/sky-island-preview/rig/speakingCheckpoint.mjs'))?adjacent:process.cwd();
const require=createRequire(path.join(root,'package.json')),ts=require('typescript');
const runtime=await import(pathToFileURL(path.join(root,'outputs/sky-island-preview/rig/siteRuntime.mjs')).href);
const checkpoint=await import(pathToFileURL(path.join(root,'outputs/sky-island-preview/rig/speakingCheckpoint.mjs')).href);
const cadence=await import(pathToFileURL(path.join(root,'outputs/sky-island-preview/rig/speakingCadence.mjs')).href);
// Only the isolated draft run overrides a source path. Normal check uses the
// installed module and never reads a browser profile or a real save.
const filename=process.env.CHECKPOINT_UI_SOURCE??path.join(root,'outputs/sky-island-preview/rig/speakingCheckpointUI.mjs');
const source=fs.readFileSync(filename,'utf8');
const compiled=ts.transpileModule(source,{fileName:'speaking-checkpoint-synthetic.ts',reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
assert.deepEqual((compiled.diagnostics??[]).filter(value=>value.category===ts.DiagnosticCategory.Error),[]);

function fixture({url='http://localhost:3002/',flags={},slot='1',preferences={},preview=false,available,throwAvailability=false}={}){
 const calls={start:0,prepare:0,confirm:0,focus:0,network:0,microphone:0,popup:0,rewards:0,writes:[]},values=new Map(Object.entries(preferences));
 let availability=available,throwing=throwAvailability;
 class Element{
  constructor(tag){this.tag=tag;this.children=[];this.style={};this.attributes={};this.hidden=false;this.disabled=false;this.checked=false;this.textContent='';this.isConnected=true;this.selectors=new Map();this.listeners=new Map();}
  set innerHTML(value){
   this.html=value;
   for(const [selector,tag]of [['input','input'],['[data-speaking-availability]','p'],['[data-talk]','button'],['[data-disable]','button'],['[data-status]','p'],['[data-story]','p'],['img','img'],['summary','summary']]){
    if(selector.startsWith('[')?value.includes(selector.slice(1,-1)):value.includes('<'+selector))this.selectors.set(selector,new Element(tag));
   }
  }
  get innerHTML(){return this.html;}
  append(...children){this.children.push(...children);}
  setAttribute(name,value){this.attributes[name]=value;}
  querySelector(selector){return this.selectors.get(selector)??null;}
  querySelectorAll(){return [...this.selectors.values()].filter(element=>['button','summary'].includes(element.tag));}
  addEventListener(name,handler){this.listeners.set(name,handler);}
  getClientRects(){return this.hidden?[]:[{}];}
  focus(){calls.focus++;document.activeElement=this;}
 }
 const panel=new Element('section'),previousFocus=new Element('button');
 const document={documentElement:{dataset:{...flags}},body:new Element('body'),head:new Element('head'),activeElement:previousFocus,createElement:tag=>new Element(tag),querySelector:selector=>selector==='#panel-settings'?panel:null};
 const localStorage={getItem(key){assert.match(key,/^cloudhaven-speaking-check-v1:(?:1|2|3|test)$/,'checkpoint may only read its own preference');return values.get(key)??null;},setItem(key,value){calls.writes.push([key,value]);values.set(key,value);}};
 const world={backpack:{slot},defeated:0,buddyRequests:{active:null}},context={active:true,safe:true};
 const friend={id:'spirit-qa-fox',name:'QA Fox',image:'/assets/cultivation/cloud-fox.png'},request={id:'qa-request',opening:'Please help your friend.'};
 const module={exports:{}};
 vm.runInNewContext(compiled.outputText,{module,exports:module.exports,require:name=>{
  if(name==='./speakingCheckpoint.mjs')return checkpoint;
  if(name==='./speakingCadence.mjs')return cadence;
  if(name==='./siteRuntime.mjs')return runtime;
  if(name==='./speakingInvitationUI.mjs')return{invitationFriend:()=>friend,invitationRequest:()=>request};
  throw Error('Unexpected checkpoint dependency '+name);
 },document,location:new URL(url),localStorage,window:{confirm(){calls.confirm++;return true;},open(){calls.popup++;throw Error('No popup in offline tests');}},navigator:{mediaDevices:{getUserMedia(){calls.microphone++;throw Error('No microphone in offline tests');}}},fetch(){calls.network++;throw Error('No paid/external calls in offline tests');},URL,URLSearchParams,Set,Map,console},{filename});
 const options={getState:()=>world,getContext:()=>context,getTotal:()=>world.defeated,preview,prepare(){calls.prepare++;},start(chosen){calls.start++;world.buddyRequests.active={id:chosen.id,friend:chosen.friend,phase:'talk'};return true;}};
 if(available!==undefined||throwAvailability)options.getVoiceAvailable=()=>{if(throwing)throw Error('Synthetic unavailable capability');return availability;};
 const api=module.exports.mountSpeakingCheckpoint(options),settings=panel.children[0],overlay=document.body.children[0];
 return{api,calls,world,context,document,values,settings,overlay,toggle:settings.querySelector('input'),notice:settings.querySelector('[data-speaking-availability]'),talk:overlay.querySelector('[data-talk]'),close:overlay.querySelector('[data-disable]'),setAvailable:value=>{availability=value;},setThrowing:value=>{throwing=value;},exports:module.exports,
  finish(){const result=api.complete();if(result)calls.rewards++;return result;},
  seconds(seconds){for(let index=0;index<Math.round(seconds*10);index++)api.update(.1);},
 };
}
function noSideEffects(f){assert.equal(f.calls.start,0);assert.equal(f.calls.prepare,0);assert.equal(f.calls.rewards,0);assert.equal(f.calls.network,0);assert.equal(f.calls.microphone,0);assert.equal(f.calls.popup,0);assert.deepEqual(f.calls.writes,[]);}

test('availability follows existing local voice policy and all known network/production markers fail closed',()=>{
 const helper=fixture({available:false}).exports.checkpointVoiceAvailable;
 for(const url of ['http://localhost:3002/','http://127.0.0.1:3002/','http://localhost:3000/'])assert.equal(helper({document:{documentElement:{dataset:{}}},location:new URL(url)}),true,url);
 for(const [url,flags]of [['https://skysprig.com/island/',{}],['http://localhost:3004/island/',{}],['http://127.0.0.1:3010/island/',{parentAccess:'required'}],['http://localhost:3002/',{voiceMode:'disabled'}],['http://localhost:3002/',{networkMode:'same-origin'}],['http://localhost:3002/',{parentAccess:'required'}]])assert.equal(helper({document:{documentElement:{dataset:flags}},location:new URL(url)}),false,url+JSON.stringify(flags));
 assert.equal(helper({document:null,location:null}),false);assert.equal(helper({document:{},location:new URL('http://localhost:3002/')}),false);
});
test('production and same-origin network play never blocks after kills or time and does not credit or write any slot',()=>{
 for(const slot of ['1','2','3','test'])for(const [url,flags]of [['https://skysprig.com/island/',{}],['http://127.0.0.1:3010/island/',{parentAccess:'required'}]]){
  const f=fixture({slot,url,flags});f.world.defeated=100;f.seconds(400);
  assert.equal(f.api.blocking(),false);assert.equal(f.overlay.hidden,true);assert.equal(f.api.inspect().kills,0);assert.equal(f.api.inspect().elapsed,0);assert.equal(f.api.inspect().enabled,true);assert.equal(f.api.inspect().available,false);
  assert.equal(f.finish(),false);assert.equal(f.api.previewDue(),false);assert.equal(f.world.buddyRequests.active,null);assert.equal(f.toggle.disabled,true);assert.equal(f.notice.hidden,false);assert.match(f.notice.textContent,/不會阻擋遊戲/);noSideEffects(f);
 }
});
test('unavailability preserves each existing on/off preference even when stale handlers are invoked',()=>{
 for(const slot of ['1','2','3','test'])for(const value of ['on','off']){
  const key='cloudhaven-speaking-check-v1:'+slot,f=fixture({slot,available:false,preferences:{[key]:value,'cloudhaven-speaking-check-v1:other':'synthetic-unread'}}),before=new Map(f.values);
  assert.equal(f.toggle.checked,value==='on');f.toggle.checked=value!=='on';f.toggle.onchange();f.close.onclick();f.talk.onclick();
  assert.equal(f.toggle.checked,value==='on');assert.equal(f.api.inspect().enabled,value==='on');assert.deepEqual(f.values,before);assert.equal(f.calls.confirm,0);noSideEffects(f);
 }
});
test('available local mode retains ten actual kills, requires a verified completion, and does not auto-complete',()=>{
 const f=fixture();f.world.defeated=9;f.api.update(0);assert.equal(f.api.blocking(),false);f.world.defeated=10;f.api.update(0);
 assert.equal(f.api.blocking(),true);assert.equal(f.overlay.hidden,false);assert.equal(f.calls.prepare,1);assert.equal(f.calls.start,0);assert.equal(f.notice.hidden,true);assert.equal(f.toggle.disabled,false);
 assert.equal(f.finish(),false);f.talk.onclick();assert.equal(f.calls.start,1);assert.equal(f.finish(),false);assert.equal(f.calls.rewards,0);
 f.world.buddyRequests.active.phase='work';assert.equal(f.finish(),true);assert.equal(f.calls.rewards,1);assert.equal(f.api.blocking(),false);assert.deepEqual(f.calls.writes,[]);
});
test('available local mode retains the 300 active-second threshold and existing frame-step cap',()=>{
 const f=fixture();f.api.update(1000);assert.equal(f.api.inspect().elapsed,.1);f.seconds(299.8);assert.equal(f.api.blocking(),false);f.api.update(.1);assert.equal(f.api.blocking(),true);assert.equal(f.calls.start,0);assert.equal(f.calls.rewards,0);
});
test('time spent paused, in combat or creative mode never introduces a new forced-open path',()=>{
 const f=fixture({available:true});f.context.paused=true;f.world.defeated=10;f.seconds(400);assert.equal(f.api.blocking(),false);
 f.context.paused=false;f.context.combat=true;f.api.update(0);assert.equal(f.api.blocking(),false);f.context.combat=false;f.api.update(0);assert.equal(f.api.blocking(),true);
 const creative=fixture({available:true});creative.context.creative=true;creative.world.defeated=50;creative.seconds(400);assert.equal(creative.api.blocking(),false);assert.equal(creative.api.inspect().kills,0);
});
test('transition back to availability starts a fresh cadence without counting unavailable kills or time',()=>{
 const f=fixture({available:true});f.world.defeated=9;f.api.update(0);f.setAvailable(false);f.api.update(0);f.world.defeated=100;f.seconds(400);assert.equal(f.api.blocking(),false);
 f.setAvailable(true);f.api.update(0);assert.equal(f.api.inspect().kills,0);assert.equal(f.api.inspect().elapsed,0);assert.equal(f.notice.hidden,true);
 f.world.defeated=109;f.api.update(0);assert.equal(f.api.blocking(),false);f.world.defeated=110;f.api.update(0);assert.equal(f.api.blocking(),true);assert.deepEqual(f.calls.writes,[]);
});
test('an already-open overlay closes immediately on availability loss without a click or preference write',()=>{
 const f=fixture({available:true});f.world.defeated=10;f.api.update(0);assert.equal(f.api.blocking(),true);const focusBefore=f.calls.focus;
 f.setAvailable(false);assert.equal(f.api.blocking(),false);assert.equal(f.overlay.hidden,true);assert.equal(f.calls.focus,focusBefore+1);assert.equal(f.notice.hidden,false);assert.equal(f.toggle.checked,true);assert.equal(f.toggle.disabled,true);
 f.talk.onclick();assert.equal(f.finish(),false);assert.equal(f.calls.start,0);assert.equal(f.calls.rewards,0);assert.deepEqual(f.calls.writes,[]);
});
test('availability is rechecked in stale Talk and completion handlers before starting or accepting an answer',()=>{
 const click=fixture({available:true});click.world.defeated=10;click.api.update(0);click.setAvailable(false);click.talk.onclick();assert.equal(click.calls.start,0);assert.equal(click.api.blocking(),false);
 const finish=fixture({available:true});finish.world.defeated=10;finish.api.update(0);finish.talk.onclick();finish.world.buddyRequests.active.phase='work';finish.setAvailable(false);assert.equal(finish.finish(),false);assert.equal(finish.calls.rewards,0);assert.equal(finish.api.blocking(),false);assert.deepEqual(finish.calls.writes,[]);
});
test('saved off remains off through availability and slot transitions; only an explicit available-mode choice writes',()=>{
 const f=fixture({available:true,preferences:{'cloudhaven-speaking-check-v1:1':'off','cloudhaven-speaking-check-v1:2':'on'}});f.world.defeated=50;f.seconds(400);assert.equal(f.api.blocking(),false);assert.equal(f.toggle.checked,false);
 f.setAvailable(false);f.api.update(0);f.setAvailable(true);f.api.update(0);assert.equal(f.api.inspect().enabled,false);assert.deepEqual(f.calls.writes,[]);
 f.world.backpack.slot='2';f.world.defeated=0;f.api.update(0);assert.equal(f.toggle.checked,true);f.world.backpack.slot='1';f.api.update(0);assert.equal(f.toggle.checked,false);assert.deepEqual(f.calls.writes,[]);
 f.toggle.checked=true;f.toggle.onchange();assert.deepEqual(f.calls.writes,[['cloudhaven-speaking-check-v1:1','on']]);assert.equal(f.values.get('cloudhaven-speaking-check-v1:2'),'on');
});
test('default runtime flags can suspend and resume an open local checkpoint without API calls',()=>{
 const f=fixture();f.world.defeated=10;f.api.update(0);assert.equal(f.api.blocking(),true);f.document.documentElement.dataset.voiceMode='disabled';f.api.update(0);assert.equal(f.api.blocking(),false);assert.equal(f.notice.hidden,false);
 delete f.document.documentElement.dataset.voiceMode;f.api.update(0);assert.equal(f.api.blocking(),false);assert.equal(f.api.inspect().kills,0);assert.equal(f.api.inspect().available,true);assert.deepEqual(f.calls.writes,[]);assert.equal(f.calls.network,0);
});
test('availability failures are fail-closed, including errors while an overlay is already open',()=>{
 const f=fixture({available:true});f.world.defeated=10;f.api.update(0);f.setThrowing(true);assert.doesNotThrow(()=>f.api.update(0));assert.equal(f.api.blocking(),false);assert.equal(f.finish(),false);assert.equal(f.calls.start,0);assert.equal(f.calls.rewards,0);assert.deepEqual(f.calls.writes,[]);
 const missing=fixture({throwAvailability:true});missing.world.defeated=100;missing.seconds(400);assert.equal(missing.api.blocking(),false);noSideEffects(missing);
});
test('manual preview QA stays visual-only even when network voice is unavailable and never starts or credits speech',()=>{
 const f=fixture({url:'https://skysprig.com/island/',preview:true});f.world.defeated=100;f.seconds(400);assert.equal(f.api.blocking(),false);assert.equal(f.api.previewDue(),true);assert.equal(f.overlay.hidden,false);assert.equal(f.talk.disabled,true);
 f.talk.onclick();f.world.buddyRequests.active={id:'qa-request',friend:'spirit-qa-fox',phase:'work'};assert.equal(f.finish(),false);assert.equal(f.calls.start,0);assert.equal(f.calls.rewards,0);assert.match(f.overlay.querySelector('[data-status]').textContent,/Preview only/);
 f.close.onclick();assert.equal(f.api.blocking(),false);assert.equal(f.api.inspect().enabled,true);assert.deepEqual(f.calls.writes,[]);assert.equal(f.calls.network,0);assert.equal(f.calls.microphone,0);assert.equal(f.calls.popup,0);
});

