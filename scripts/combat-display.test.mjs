import test from 'node:test';
import assert from 'node:assert/strict';
import {combatDisplay} from '../outputs/sky-island-preview/rig/combatDisplay.mjs';
import {createGroundMotion} from '../outputs/sky-island-preview/rig/groundMotion.mjs';
const q=Object.freeze({x:0,y:0,dx:1,dy:0,life:1.6,kind:'reed-toad',ownerId:'fixture'});
test('confirmed bolts animate between packets; duplicate packets never rewind; release belongs to server',()=>{
 const d=combatDisplay(),raw=Object.freeze({windup:.5,hp:4});
 d.accept([q,{...q,dx:0,dy:1}],100,()=>false);
 assert.equal(d.shots(200).length,2);assert.ok(Math.abs(d.shots(200)[0].x-.32)<1e-9);
 assert.ok(Math.abs(d.shots(200)[1].y-.32)<1e-9);assert.equal(d.actor(raw,300).windup,.3);
 assert.ok(d.actor(raw,800).windup>0);assert.equal(raw.windup,.5);
 d.accept([q],400,()=>false);assert.ok(d.shots(430)[0].x>1);
 assert.ok(d.shots(1400)[0].x<=3.2*.65);assert.equal(d.shots(1800).length,0);
 d.accept([],1810,()=>false);assert.equal(d.shots(1820).length,0);assert.equal(q.x,0);
});
test('Storm Bull finishes a confirmed cast even when a packet skipped both attack frames',()=>{
 const d=combatDisplay(),boss={id:'boss',kind:'stormhorn-guardian',hp:20,windup:.2,leap:0,rest:0};
 d.accept([],100,()=>false,null,[boss]);
 assert.equal(d.actor(boss,900).leap,0);
 const done={...boss,windup:0,rest:2};
 d.accept([],910,()=>false,null,[done]);assert.ok(d.actor(done,950).leap>.13);
 d.accept([],1100,()=>false,null,[done]);assert.ok(d.actor(done,1250).leap<=.13);
 assert.equal(d.actor(done,1400).leap,0);
 d.accept([],1500,()=>false,null,[boss]);const cancel={...done,rest:0};
 d.accept([],1510,()=>false,null,[cancel]);assert.equal(d.actor(cancel,1520).leap,0);
});
test('presentation stops short of walls and player, and does not adjudicate damage',()=>{
 const d=combatDisplay();d.accept([q],0,x=>x>=1);
 assert.ok(d.shots(500)[0].x<.5);
 const hero=Object.freeze({x:1.4,y:0,hp:5});
 d.accept([q],0,()=>false,hero);assert.ok(d.shots(600)[0].x<.9);assert.equal(hero.hp,5);
});
test('manual steering after approach animates before a slow receipt; wire commands remain homogeneous and ordered',()=>{
 const m=createGroundMotion({start:{x:4,y:4},animate(){},blocked:()=>false});
 assert.ok(m.predict(1,0,0));assert.ok(m.steer(1,0,311));const mark=m.mark();
 const a=m.next(312,true);assert.deepEqual(a,{kind:'walk_path',fromX:4,fromY:4,dirs:'E'});
 assert.ok(m.steer(1,0,370));assert.equal(m.next(400,true),null);
 assert.ok(m.ack({x:5,y:4}));const b=m.next(800,true,m.through(mark));
 assert.equal(b.kind,'steer_path');assert.equal(b.fromX,5);assert.equal(b.dirs.length,1);
});
