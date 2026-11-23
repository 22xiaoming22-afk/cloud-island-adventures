import test from 'node:test';
import assert from 'node:assert/strict';
import {createCombatMusic,mountMusic} from '../outputs/sky-island-preview/rig/music.mjs';

const settle=()=>new Promise(resolve=>setImmediate(resolve));
function fixture({enabled=true,pending=false,gesture=true,getPhase=()=>'day'}={}){
 const win=new EventTarget(),doc=new EventTarget(),players=[],elements=[],timers=new Map();let focus=true,serial=0;
 doc.hidden=false;doc.hasFocus=()=>focus;doc.documentElement={dataset:{}};
 doc.createElement=()=>{const el={style:{},dataset:{},setAttribute(){}};elements.push(el);return el;};
 doc.querySelector=()=>({append(){}});
 win.localStorage={getItem:()=>JSON.stringify({enabled,volume:.22}),setItem(){}};
 win.navigator={userActivation:{isActive:gesture}};
 win.setInterval=fn=>{timers.set(++serial,fn);return serial;};win.clearInterval=id=>timers.delete(id);
 win.Audio=class{
  constructor(url){this.src=url;this.currentTime=37;this.paused=true;this.calls=0;players.push(this);}
  play(){this.calls++;if(pending)return new Promise(resolve=>{this.finish=()=>{this.paused=false;resolve();};});this.paused=false;return Promise.resolve();}
  pause(){this.paused=true;}
 };
 const music=mountMusic(win,doc,getPhase,()=>false);
 return {win,doc,players,music,elements,timers,blur(){focus=false;win.dispatchEvent(new Event('blur'));},focus(){focus=true;win.dispatchEvent(new Event('focus'));},session(paused){doc.documentElement.dataset.parentSessionPaused=String(paused);doc.dispatchEvent(new Event('parent-session-state'));}};
}
test('switching windows pauses and resumes the same music position without changing the setting',async()=>{
 const f=fixture();await settle();const day=f.players[0];assert.equal(day.paused,false);
 f.blur();assert.equal(day.paused,true);assert.equal(day.currentTime,37);
 f.session(true);f.focus();assert.equal(day.paused,true,'wait for the account check');
 f.session(false);await settle();assert.equal(day.paused,false);assert.equal(day.currentTime,37);
 f.music.destroy();assert.equal(day.paused,true);assert.equal(f.timers.size,0);
});
test('hidden pages, disabled music and pages without a user gesture never auto-play',async()=>{
 for(const options of [{enabled:false},{gesture:false}]){const f=fixture(options);f.blur();f.focus();f.session(false);await settle();assert.equal(f.players[0].calls,0);f.music.destroy();}
 const f=fixture();await settle();f.doc.hidden=true;f.doc.dispatchEvent(new Event('visibilitychange'));assert.equal(f.players[0].paused,true);
 f.focus();assert.equal(f.players[0].paused,true);f.doc.hidden=false;f.doc.dispatchEvent(new Event('visibilitychange'));await settle();assert.equal(f.players[0].paused,false);f.music.destroy();
});
test('late audio play promises cannot start sound in the background',async()=>{
 const f=fixture({pending:true});f.blur();f.players[0].finish();await settle();assert.equal(f.players[0].paused,true);assert.equal(f.players[0].currentTime,37);f.music.destroy();
});
test('back-forward cache pauses music without permanently disposing its player',async()=>{
 const f=fixture();await settle();const event=new Event('pagehide');Object.defineProperty(event,'persisted',{value:true});f.win.dispatchEvent(event);assert.equal(f.players[0].paused,true);assert.equal(f.timers.size,1);
 f.win.dispatchEvent(new Event('pageshow'));await settle();assert.equal(f.players[0].paused,false);f.music.destroy();
});

test('a fight crossfades to the battle score and returns to the scene after a quiet interval',async()=>{
 let time=0,scene='snow',ambience='snow',engaged=false;
 const phase=createCombatMusic(()=>time);
 const f=fixture({getPhase:()=>phase(scene,ambience,engaged)});
 const tick=()=>[...f.timers.values()][0]();
 await settle();
 assert.equal(f.music.players.snow.paused,false);
 time=100;engaged=true;tick();await settle();
 assert.equal(f.music.players.battle.paused,false);
 engaged=false;time=5200;tick();assert.equal(f.elements[0].dataset.musicScene,'battle');
 time=5600;tick();await settle();assert.equal(f.elements[0].dataset.musicScene,'snow');
 time=5700;engaged=true;tick();await settle();
 scene='cave';ambience='cave';engaged=false;tick();await settle();
 assert.equal(f.elements[0].dataset.musicScene,'cave','the previous scene does not keep the new one in combat');
 f.music.destroy();
});
