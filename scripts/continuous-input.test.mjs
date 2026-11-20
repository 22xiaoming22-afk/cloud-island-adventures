import assert from 'node:assert/strict';
import test from 'node:test';
import {heading,heldDirections,steerPoint,MAX_STEER_BATCH} from '../outputs/sky-island-preview/rig/steering.mjs';
import {actorFrames,createGroundMotion} from '../outputs/sky-island-preview/rig/groundMotion.mjs';
import {freshServerWorld,applyWorldIntent} from '../src/modules/ServerProgress/world-engine.mjs';
import {confirmedHurt} from '../outputs/sky-island-preview/rig/confirmedHurt.mjs';
test('cave camera keeps its pace across clustered replies and a stalled frame',()=>{
 const f=actorFrames({pace:()=>3.1});let actor={id:'hero',hp:5,x:0,y:0},x=0;f.accept([actor],0);
 for(let ms=10;ms<=1800;ms+=10){
  if([410,900,950,1360].includes(ms)){actor={...actor,x:actor.x+1};f.accept([actor],ms);}
  const view=f.pose(actor,ms);assert.ok(view.x>=x&&view.x-x<=.031001);x=view.x;
 }
 assert.ok(x>3&&x<=4);assert.ok(f.pose(actor,2800).x-x<=.155001);
 const reset={...actor,x:10};f.accept([reset],2810);assert.equal(f.pose(reset,2810).x,10);
});
test('hurt is confirmed once, survives a duplicate snapshot and ends without more packets',()=>{
 const hits=[],fx=confirmedHurt(o=>hits.push(o.id)),frog={id:'frog',type:'slime',hp:3};
 fx.accept(10,[frog],0);fx.accept(11,[{...frog,hp:2}],100);fx.accept(11,[{...frog,hp:2}],110);
 fx.accept(9,[frog],120);assert(fx.remaining('frog',130)>0);assert.equal(fx.remaining('frog',175),0);
 fx.accept(12,[frog],200);fx.accept(13,[{...frog,hp:0}],240);
 assert.equal(fx.remaining('frog',241),0);assert.deepEqual(hits,['frog','frog']);
});
test('feet advance with displayed travel even when the destination pose is idle',()=>{
 const f=actorFrames(),a={id:'wolf',hp:3,x:1,y:1,walk:0,moving:false},b={...a,x:2};
 f.accept([a],0);f.accept([b],600);
 assert.equal(f.pose(b,900).moving,true);assert.equal(f.pose(b,900).walk,2);
 assert.equal(f.pose(b,1300).moving,false);assert.equal(b.walk,0);
});
test('continuous steering does not run out of predicted steps across repeated 1200ms replies',()=>{
 const m=createGroundMotion({start:{x:7,y:9},blocked:()=>false,animate(){}});
 let ack=null,confirmed=0;
 for(let ms=0;ms<=10000;ms+=50){
  if(ack&&ms>=ack.at){assert(m.ack(ack.end));confirmed++;ack=null;}
  assert(m.steer(1,0,ms),'walk stopped at '+ms);
  if(!ack){const batch=m.next(ms,false);if(batch){const end=[...batch.dirs].reduce((p,code)=>steerPoint(p,+code,()=>false),{x:batch.fromX,y:batch.fromY});ack={at:ms+1200,end};}}
 }
 assert(confirmed>=7);
});
test('delayed steering batch remains bounded by elapsed time, collision and a single legal attack',()=>{
 const s=freshServerWorld(0),base={kind:'steer_path',fromX:7,fromY:9,dirs:'26'.repeat(16)};
 const bare=applyWorldIntent(s,base,4000);assert(bare.ok);
 const miss=applyWorldIntent(s,{...base,strike:'missing'},4000);
 assert.deepEqual(miss,bare);
 assert.equal(applyWorldIntent(s,{...base,strike:'missing'},1499).reason,'cooldown');
 assert.equal(applyWorldIntent(s,{...base,dirs:'2'.repeat(MAX_STEER_BATCH+1)},4000).reason,'invalid_command');
 assert.equal(applyWorldIntent(s,{...base,strike:{damage:99}},4000).reason,'invalid_command');
 assert.equal(applyWorldIntent(s,{...base,fromX:8,strike:'missing'},4000).reason,'blocked');
});
test('slow snapshots animate beyond 550ms but never overshoot the authoritative endpoint',()=>{
 const f=actorFrames(),a={id:'wolf',hp:3,x:1,y:1,walk:0},b={...a,x:2,walk:4};
 f.accept([a],0);f.accept([b],960);
 const first=f.pose(b,1560).x;assert(first<f.pose(b,1800).x);
 assert.equal(f.pose(b,2000).x,2);assert.equal(b.hp,3);
});
test('a swing splits movement at its input, even with another batch in flight',()=>{
 const m=createGroundMotion({start:{x:7,y:9},animate(){},blocked:()=>false});
 for(const ms of [0,50,100])m.steer(1,0,ms);
 const before=m.end();assert.equal(m.next(100,false).dirs.length,3);
 m.steer(1,0,150);const mark=m.mark(),hitAt=m.end();
 m.steer(0,1,200);m.steer(0,1,250);assert.equal(m.next(250,true),null);
 assert(m.ack(before));assert.equal(m.next(260,true,m.through(mark)).dirs.length,1);
 assert(m.ack(hitAt));assert.equal(m.through(mark),0);assert.equal(m.pending(),2);
 assert.deepEqual(m.base(),hitAt);assert.equal(m.next(280,true).dirs.length,2);
});
test('render snapshots smoothly without mutating targets or dragging in a respawn',()=>{
 const f=actorFrames(),a={id:'bat',hp:3,x:1,y:2,walk:1},b={...a,x:2,walk:5};
 f.accept([a],0);f.accept([b],400);assert.equal(f.pose(b,600).x,1.5);assert.equal(f.pose(b,600).walk,3);
 assert.equal(b.x,2);const c={...b,x:2.5};f.accept([c],600);assert.equal(f.pose(c,600).x,1.5);
 assert.equal(f.pose(c,940).x,2.5);const warp={...c,x:18};f.accept([warp],940);assert.equal(f.pose(warp,941).x,18);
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
