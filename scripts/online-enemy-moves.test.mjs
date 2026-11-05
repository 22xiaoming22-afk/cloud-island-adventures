import test from 'node:test';
import assert from 'node:assert/strict';
import {freshServerWorld,advanceOutdoorCombat} from '../src/modules/ServerProgress/world-engine.mjs';
import {packWorld,unpackWorld} from '../src/modules/ServerProgress/world-service.mjs';
import {combatDisplay} from '../outputs/sky-island-preview/rig/combatDisplay.mjs';
import {encounters} from '../outputs/sky-island-preview/rig/encounters.mjs';
import {releaseSkyAttack} from '../outputs/sky-island-preview/rig/skyCombat.mjs';
for(const kind of [...Object.keys(encounters).filter(k=>!encounters[k].skyOnly),'moss','runner','stone']){
 test('live checkpoint retains and presents attacks: '+kind,()=>{
  let w=freshServerWorld(0);const s=w.state,actor=s.objects.find(o=>o.id==='wild-slime0'),d=combatDisplay();
  s.objects=s.objects.filter(o=>o.type!=='slime'||o===actor);s.hero={x:63,y:45};
  Object.assign(actor,{kind,x:64,y:45,home:{x:64,y:45},hp:40,maxHp:40,windup:0,rest:0});
  s.creative=false;w.defense.paused=false;w.defense.phase='day';w.combat={immune:90,shots:[]};
  d.accept([],0,()=>false,s.hero,[actor]);let serial=0,seen=0,helpers=0;
  for(let i=1;i<=32;i++){
   w=unpackWorld(structuredClone(packWorld(w)));advanceOutdoorCombat(w.state,w.defense,w.combat,600);
   const o=w.state.objects.find(v=>v.id===actor.id);d.accept(w.combat.shots,i*650,()=>false,w.state.hero,w.state.objects);
   if((o.castSerial||0)>serial){assert.ok(d.actor(o,i*650+80).leap>0);seen++;serial=o.castSerial;}
   helpers=Math.max(helpers,w.state.objects.filter(v=>v.isSummoned&&v.hp>0).length);
  }
  assert.ok(seen>0);if(['mirage-fox','thorn-knight'].includes(kind))assert.equal(helpers,2);
 });
}
test('a cave swing shorter than a reply is played once, never on first load or reconnect',()=>{
 const d=combatDisplay({duration:.35}),e={id:'beetle',hp:4,warn:0,castSerial:8};
 d.accept([],0,()=>false,null,[e]);assert.ok(!d.actor(e,100).leap);
 const end={...e,castSerial:9};d.accept([],650,()=>false,null,[end]);assert.ok(d.actor(end,800).leap>0);
 d.accept([],850,()=>false,null,[end]);assert.ok(!d.actor(end,1100).leap);
});
test('air pulse and bolts advance between receipts without applying damage',()=>{
 const player={x:3,y:0},owl={id:'owl',kind:'cloud-owl',hp:2,type:'slime',x:0,y:0,intent:{move:'bolt',...player}},moth={...owl,id:'moth',intent:{move:'pulse',radius:4}},f={};
 const d=combatDisplay({speed:4,duration:.36,sky:true});d.accept([],0,()=>false,player,[owl,moth]);
 releaseSkyAttack(f,owl,player);releaseSkyAttack(f,moth,player);
 d.accept(f.shots,650,()=>false,player,[owl,{...moth,skyPulse:0}]);
 assert.equal(d.actor(moth,700).skyPulse>.25,true);assert.ok(d.shots(750)[0].x>.39);assert.equal(f.shots[0].x,0);
});
