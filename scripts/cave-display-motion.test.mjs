import test from 'node:test';
import assert from 'node:assert/strict';
import {caveDisplayMotion,createLocalCaveWalk} from '../outputs/sky-island-preview/rig/caveDisplayMotion.mjs';
const hero=Object.freeze({x:0,y:0,hp:5,walk:0}),right={x:1,y:0},idle={x:0,y:0};
test('held cave direction moves on first display frame, prediction is bounded and never writes authority',()=>{
 const f=caveDisplayMotion(()=>true);f.step(hero,idle,0,3.1,true);
 assert.ok(f.step(hero,right,16,3.1,true).x>0);let view;
 for(let t=32;t<1600;t+=16)view=f.step(hero,right,t,3.1,true);
 assert.ok(view.x<=1.55&&view.x>1.45);assert.equal(hero.x,0);
 const stop=f.step(hero,idle,1650,3.1,true,true);assert.equal(stop.x,view.x);
 const corrected=f.step(hero,idle,1700,3.1,true,false);
 assert.ok(corrected.x<stop.x&&stop.x-corrected.x<=.156);
 assert.equal(f.step(hero,right,1750,3.1,false).x,0);
 f.reset();assert.equal(f.step({...hero,x:9},idle,1800,3.1,true).x,9);
});
test('cave display respects walls, including blocked diagonal corners',()=>{
 const f=caveDisplayMotion((x,y)=>Math.round(x)===0&&Math.round(y)===0||Math.round(x)===1&&Math.round(y)===1);let v;
 for(let i=0;i<80;i++)v=f.step(hero,{x:1,y:1},i*16,3.1,true);
 assert.equal(Math.round(v.x),0);assert.equal(Math.round(v.y),0);
});
test('800ms moving snapshots do not stall held walking after the first sample; a lost stream is still bounded',()=>{
 const f=caveDisplayMotion(()=>true),speed=2;let view=hero,auth=hero,stalls=0;
 for(let t=0;t<=4800;t+=16){
  if(t%800===0&&t<=3200)auth={...hero,x:speed*t/1000};
  const next=f.step(auth,right,t,speed,true,true);
  if(t>800&&t<=3200&&next.x<=view.x)stalls++;
  view=next;
 }
 assert.equal(stalls,0);assert.ok(view.x<=auth.x+speed*.9&&view.x>auth.x);
});
test('releasing before the first moving receipt does not immediately pull the hero backwards',()=>{
 const f=caveDisplayMotion(()=>true);f.step(hero,idle,0,3,true);
 const held=f.step(hero,right,16,3,true);
 for(const t of [32,64,112,160])assert.equal(f.step(hero,idle,t,3,true).x,held.x);
 assert.equal(f.step({...hero,x:held.x},idle,256,3,true).moving,false);
});
test('a held cave direction animates the walk on a blocked tile and release idles',()=>{
 const f=caveDisplayMotion(()=>false),east={x:1,y:-1};
 f.step(hero,idle,0,3.1,true);
 const a=f.step(hero,east,16,3.1,true);
 const b=f.step(hero,east,32,3.1,true);
 assert.deepEqual([a.x,a.y,b.x,b.y],[0,0,0,0]);
 assert.ok(a.moving&&b.moving&&b.walk>a.walk);
 assert.equal(b.facing,'right');
 const released=f.step(hero,idle,48,3.1,true,true);
 assert.equal(released.moving,false);
 assert.equal(released.walk,b.walk);
});
test('offline cave/snow blocked steps affect only the displayed pose',()=>{
 const sample=createLocalCaveWalk(),run={hero,walk:2,moving:false,face:1,facing:'right'};
 const held=sample(run,{x:-1,y:1},.04,3);
 assert.ok(held.moving&&held.walk>2);
 assert.equal(held.facing,'left');
 assert.deepEqual(run,{hero,walk:2,moving:false,face:1,facing:'right'});
 const released=sample(run,null,.04,3);
 assert.equal(released.moving,false);
 assert.equal(released.walk,held.walk);
 assert.equal(sample({...run},null,.04,3).walk,2);
});
