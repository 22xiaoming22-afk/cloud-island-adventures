import assert from 'node:assert/strict';
import test from 'node:test';
import {heading,heldDirections,steerPoint} from '../outputs/sky-island-preview/rig/steering.mjs';
import {actorFrames,createGroundMotion} from '../outputs/sky-island-preview/rig/groundMotion.mjs';
import {freshServerWorld,applyWorldIntent} from '../src/modules/ServerProgress/world-engine.mjs';
test('render snapshots smoothly without mutating targets or dragging in a respawn',()=>{
 const f=actorFrames(),a={id:'bat',hp:3,x:1,y:2,walk:1},b={...a,x:2,walk:5};
 f.accept([a],0);f.accept([b],400);assert.equal(f.pose(b,600).x,1.5);assert.equal(f.pose(b,600).walk,3);
 assert.equal(b.x,2);const c={...b,x:2.5};f.accept([c],600);assert.equal(f.pose(c,600).x,1.5);
 assert.equal(f.pose(c,900).x,2.5);const warp={...c,x:18};f.accept([warp],900);assert.equal(f.pose(warp,901).x,18);
 f.reset();assert.equal(f.pose(c,1000),c);
});
test('W, W+D, release D: immediate sub-tile change and continued W, independent of key repeat',()=>{
 const k=heldDirections(),start={x:7,y:9},points=[],m=createGroundMotion({start,animate:p=>points.push(p),blocked:()=>false});
 function step(ms){const d=k.read();assert(m.steer(d.x,d.y,ms));}
 k.down('w');step(10);k.down('d');step(60);k.up('d');step(110);
 assert(points[0].x<7&&points[0].y<9);assert.equal(points[1].x,points[0].x);
 assert(points[2].x<points[1].x);assert(Math.hypot(7-points[2].x,9-points[2].y)<1);
 k.up('w');assert.deepEqual(k.read(),{x:0,y:0});
 const cmd=m.next(111,true),seed=freshServerWorld(0),ok=applyWorldIntent(seed,cmd,111);
 assert(ok.ok);assert.equal(ok.next.state.hero.x,m.end().x);assert(m.ack(ok.next.state.hero));assert.equal(m.pending(),0);
 assert.equal(applyWorldIntent(seed,cmd,99).reason,'cooldown');assert.equal(applyWorldIntent(seed,{...cmd,dirs:'012345678'},1000).reason,'invalid_command');
 assert.equal(steerPoint({x:.49,y:.49},heading(1,1),(x,y)=>x===1&&y===0),null);
});
