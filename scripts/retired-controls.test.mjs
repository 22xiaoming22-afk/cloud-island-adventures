import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createJumpMotion} from '../outputs/sky-island-preview/rig/jumpMotion.mjs';
import {mountSprint,stepSprint,sprintState} from '../outputs/sky-island-preview/rig/sprint.mjs';
import {mountConnectionNotice} from '../outputs/sky-island-preview/rig/connectionNotice.mjs';
const source=p=>fs.readFileSync(new URL('../outputs/sky-island-preview/'+p,import.meta.url),'utf8');
test('retired jump and running cannot be activated by legacy callers',()=>{
 const jump=createJumpMotion();assert.equal(jump.start(),false);
 for(let i=0;i<100;i++)jump.step(.1);
 assert.equal(jump.height,0);assert.equal(jump.dodging,false);assert.equal(jump.active,false);
 assert.equal(stepSprint(sprintState(),.1,true),false);
 assert.equal(mountSprint().selected(),false);
});
test('all player scenes and tutorial omit Run / Jump controls and key bindings',()=>{
 for(const p of ['game.mjs','index.html','cave-ui.mjs','rig/realmUI.mjs','rig/snowIslandUI.mjs','rig/beginnerSupport.mjs']){
  assert.doesNotMatch(source(p),/jump\.start\(|requestJump|data-hop|data-run|id="jump"|mountSprint\(|keys\.has\(['"]shift['"]\)|held\.has\(['"]shift['"]\)/i,p);
 }
 assert.doesNotMatch(source('rig/worldInput.mjs'),/Cloud saved|Progress not confirmed|Check cloud|Check connection|createElement\(['"]output['"]\)/);
 assert.match(source('rig/beginnerSupport.mjs'),/Tap the attack button/);
 assert.match(source('rig/realmSprint.mjs'),/run\.running=false;caveStep\(run,dt,weapon,input\)/);
});
function fakeDocument(){
 const createElement=tag=>({tag,hidden:false,children:[],setAttribute(){},append(...v){this.children.push(...v);},remove(){this.removed=true;}});
 return {createElement,body:createElement()};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function reconnectFixture(retry){
 const win=Object.assign(new EventTarget(),{navigator:{onLine:true}}),doc=Object.assign(new EventTarget(),fakeDocument());
 const scheduled=new Map();let id=0;
 const n=mountConnectionNotice({window:win,document:doc,retry,
  schedule:(fn,ms)=>{scheduled.set(++id,{fn,ms});return id;},cancel:id=>scheduled.delete(id)});
 const [label,button]=n.element.children;
 return {n,label,button,win,doc,scheduled,session:status=>doc.dispatchEvent(new CustomEvent('parent-session-state',{detail:{status}})),
  async advance(delay){assert.equal(scheduled.size,1);const [[id,{fn,ms}]]=scheduled;assert.equal(ms,delay);scheduled.delete(id);fn();await tick();}};
}
test('a dropped game connection self-recovers even without an online event',async()=>{
 let calls=0;const f=reconnectFixture(async()=>{if(++calls===1)throw Error('offline');return true;});
 assert.equal(f.n.element.tag,'div');assert.equal(f.n.element.hidden,true);
 f.n.show();assert.equal(f.button.hidden,true);await f.advance(350);assert.equal(f.button.hidden,true);
 await f.advance(1200);assert.equal(calls,2);assert.equal(f.n.element.hidden,true);assert.equal(f.scheduled.size,0);
});
test('persistent failure stops after four attempts and offers one manual retry',async()=>{
 let calls=0;const f=reconnectFixture(async()=>++calls===5);
 f.n.show({code:'conflict'});assert.match(f.label.textContent,/Syncing/);
 for(const delay of [350,1200,2500,5000])await f.advance(delay);
 assert.equal(calls,4);assert.equal(f.scheduled.size,0);assert.equal(f.button.hidden,false);
 f.session('allowed');await tick();assert.equal(f.scheduled.size,0);
 await f.button.onclick();assert.equal(calls,5);assert.equal(f.n.element.hidden,true);
});
test('offline and hidden tabs wait; foreground events deduplicate against an active reconnect',async()=>{
 let calls=0,finish;const f=reconnectFixture(()=>{calls++;return new Promise(r=>{finish=r;});});
 f.win.dispatchEvent(new Event('online'));await tick();assert.equal(f.scheduled.size,0);
 f.win.navigator.onLine=false;f.n.show();assert.equal(f.scheduled.size,0);assert.match(f.label.textContent,/Waiting/);
 f.doc.hidden=true;f.win.navigator.onLine=true;f.win.dispatchEvent(new Event('online'));await tick();assert.equal(f.scheduled.size,0);
 f.doc.hidden=false;f.doc.dispatchEvent(new Event('visibilitychange'));f.session('allowed');await tick();
 await f.advance(350);f.session('allowed');f.win.dispatchEvent(new Event('online'));await tick();
 assert.equal(calls,1);assert.equal(f.scheduled.size,0);assert.equal(f.button.disabled,true);
 f.n.destroy();finish(true);await tick();assert.equal(f.n.element.removed,true);assert.equal(f.scheduled.size,0);
});
test('confirmed replacement or sign-out cannot reconnect and supersedes late success',async()=>{
 let calls=0,finish;const f=reconnectFixture(()=>{calls++;return new Promise(r=>{finish=r;});});
 f.n.show();await f.advance(350);f.session('signed-out');finish(true);await tick();
 assert.equal(f.n.element.hidden,false);assert.match(f.label.textContent,/sign in again/);
 f.n.clear();f.n.show({code:'connection_replaced'});f.session('allowed');f.win.dispatchEvent(new Event('online'));await tick();
 assert.match(f.label.textContent,/somewhere else/);assert.equal(f.button.hidden,true);assert.equal(calls,1);assert.equal(f.scheduled.size,0);
});
test('material counters stay available in the menu outside the map; static morning badge is absent',()=>{
 const html=source('index.html');
 assert.doesNotMatch(html,/A quiet morning|class="map-label"/);
 assert.doesNotMatch(html.split('</section>')[0],/class="resources"/);
 assert.match(html,/<aside>\s*<div class="resources"[^>]*>.*id="wood".*id="stone".*id="crystal"/);
 assert.match(source('style.css'),/main>aside>\.resources\{position:static/);
 assert.doesNotMatch(source('game.mjs'),/querySelector\(['"]\.map-label['"]\)/);
});
