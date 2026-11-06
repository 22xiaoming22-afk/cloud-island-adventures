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
 const createElement=()=>({hidden:false,children:[],setAttribute(){},append(...v){this.children.push(...v);},remove(){this.removed=true;}});
 return {createElement,body:createElement()};
}
test('connection notice stays hidden normally, retains retry on failure, clears on success',async()=>{
 let mode='blocked',calls=0;
 const n=mountConnectionNotice({document:fakeDocument(),retry:async()=>{calls++;if(mode==='error')throw Error('offline');return mode!=='blocked';}});
 assert.equal(n.element.hidden,true);n.show();const [label,button]=n.element.children;
 await button.onclick();assert.equal(n.element.hidden,false);
 mode='error';await button.onclick();assert.match(label.textContent,/Still offline/);assert.equal(n.element.hidden,false);
 mode='ok';await button.onclick();assert.equal(n.element.hidden,true);assert.equal(calls,3);
 n.show(true);assert.match(label.textContent,/changed/);n.clear();assert.equal(n.element.hidden,true);n.destroy();assert.equal(n.element.removed,true);
});
test('reconnection deduplicates clicks and does not reopen a destroyed notice',async()=>{
 let finish,calls=0;const n=mountConnectionNotice({document:fakeDocument(),retry:()=>{calls++;return new Promise(r=>{finish=r;});}});
 n.show();const button=n.element.children[1],pending=button.onclick();await button.onclick();assert.equal(calls,1);assert.equal(button.disabled,true);
 n.destroy();finish(true);await pending;assert.equal(n.element.removed,true);
});

test('online and verified-session events retry once without duplicate sockets or login bypass',async()=>{
 const win=new EventTarget(),doc=Object.assign(new EventTarget(),fakeDocument());let finish,calls=0;
 const n=mountConnectionNotice({window:win,document:doc,retry:()=>{calls++;return new Promise(resolve=>{finish=resolve;});}});
 win.dispatchEvent(new Event('online'));await new Promise(resolve=>setImmediate(resolve));assert.equal(calls,0,'healthy connection is not restarted');
 n.show();doc.dispatchEvent(new CustomEvent('parent-session-state',{detail:{status:'replaced'}}));assert.equal(calls,0);
 win.dispatchEvent(new Event('online'));doc.dispatchEvent(new CustomEvent('parent-session-state',{detail:{status:'allowed'}}));await new Promise(resolve=>setImmediate(resolve));assert.equal(calls,1);
 finish(true);await new Promise(resolve=>setImmediate(resolve));assert.equal(n.element.hidden,true);
 n.show();n.destroy();win.dispatchEvent(new Event('online'));doc.dispatchEvent(new CustomEvent('parent-session-state',{detail:{status:'allowed'}}));assert.equal(calls,1);
});
