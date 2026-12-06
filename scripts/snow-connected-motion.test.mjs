import {heading,ISLAND_WALK_SPEED,steerPoint} from '../outputs/sky-island-preview/rig/steering.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {createSnowHeroMotion} from '../outputs/sky-island-preview/rig/snowDisplayMotion.mjs';
import {actorFrames} from '../outputs/sky-island-preview/rig/groundMotion.mjs';

const east={x:1,y:0},south={x:0,y:1},idle={x:0,y:0};
const actor=(x,y)=>({x,y,hp:5,walk:0,face:1,facing:'right'});

test('snow uses delayed position receipts without jumping backward or drifting off independently',()=>{
 const motion=createSnowHeroMotion(()=>true);
 let confirmed=actor(0,0);
 motion.accept(confirmed,0);
 let previous=motion.step(east,null,0,3.1);
 for(let now=10;now<=2100;now+=10){
  if(now===950||now===1000||now===1700){confirmed=actor(confirmed.x+1.2,0);motion.accept(confirmed,now);}
  const next=motion.step(east,now<950?null:east,now,3.1);
  assert.ok(next.x>=previous.x-1e-9&&next.x-previous.x<.04);
  assert.ok(next.x<=confirmed.x+3.1*1.2+1e-6);
  previous=next;
 }
 assert.ok(previous.x>3);
 assert.equal(confirmed.walk,0);
 motion.accept(actor(28,4),2110);
 assert.equal(motion.step(idle,null,2110,3.1).x,28);
});

test('snow handles a delayed turn, stop and blocked corner without animating the correction as a reverse step',()=>{
 const motion=createSnowHeroMotion((x,y)=>x>=0&&x<1&&y>=0&&y<1);
 motion.accept(actor(.45,.45),0);
 for(let t=10;t<=110;t+=10)motion.step(east,east,t,3.1);
 const turning=motion.step(south,east,120,3.1);
 assert.ok(turning.y>.45);
 const still=motion.step(idle,east,130,3.1);
 assert.equal(still.moving,false);
 assert.equal(still.y,turning.y);
 const stop=motion.step(idle,null,140,3.1);
 assert.equal(stop.moving,false);
 for(let t=150;t<500;t+=10){const p=motion.step({x:1,y:1},{x:1,y:1},t,3.1);assert.ok(p.x<1&&p.y<1);}
});

test('holding right against a wall or while waiting for the server plays steps in place',()=>{
 const right={x:1,y:-1};
 for(const walkable of [()=>true,(x,y)=>x===0&&y===0]){
  const motion=createSnowHeroMotion(walkable),confirmed={...actor(0,0),facing:'front'};
  motion.accept(confirmed,0);
  const first=motion.step(right,right,80,3.1);
  for(let t=100;t<=1800;t+=20)motion.step(right,right,t,3.1);
  const blocked=motion.step(right,right,1820,3.1);
  const held=motion.step(right,right,1840,3.1);
  assert.equal(held.x,blocked.x);
  assert.equal(held.y,blocked.y);
  assert.ok(held.walk>blocked.walk&&blocked.walk>first.walk);
  assert.equal(held.facing,'right');
  assert.equal(held.moving,true);
  const released=motion.step(idle,right,1860,3.1);
  assert.equal(released.moving,false);
  assert.equal(released.walk,held.walk);
  assert.equal(released.facing,'right');
  assert.equal(confirmed.walk,0);
 }
});

test('snow monster stride uses the displayed distance and snaps only on a genuine reset',()=>{
 const enemies=actorFrames({pace:()=>2,walkScale:9});
 const a={...actor(1,2),id:'wolf'},b={...a,x:1.8};
 enemies.accept([a],0);enemies.accept([b],400);
 const view=enemies.pose(b,450);
 assert.ok(Math.abs(view.x-1.1)<1e-9&&Math.abs(view.walk-.9)<1e-9);
 assert.equal(b.x,1.8);
 const respawn={...b,x:9};enemies.accept([respawn],500);
 assert.equal(enemies.pose(respawn,510).x,9);
});
test('releasing before the first position receipt does not slide the player back to the start',()=>{
 const motion=createSnowHeroMotion(()=>true);
 motion.accept(actor(0,0),0);
 let pos;for(let t=16;t<=128;t+=16)pos=motion.step(east,null,t,4);
 for(const t of [144,160,192,240]){const stop=motion.step(idle,null,t,4);assert.equal(stop.x,pos.x);assert.equal(stop.moving,false);}
 motion.accept(actor(pos.x,0),260);assert.equal(motion.step(idle,null,272,4).x,pos.x);
});
test('late but plausible walking updates do not snap the player backwards; a true teleport still snaps',()=>{
 const motion=createSnowHeroMotion(()=>true);motion.accept(actor(0,0),0);
 let pos;for(let t=16;t<=960;t+=16)pos=motion.step(east,east,t,4);
 motion.accept(actor(3.2,0),964);assert.ok(motion.step(east,east,976,4).x>=pos.x);
 motion.accept(actor(31,6),992);assert.equal(motion.step(idle,null,992,4).x,31);
});

test('a held snow direction keeps walking between regular position updates',()=>{
 const motion=createSnowHeroMotion(()=>true),speed=3.1;
 let previous=0;
 for(let ms=0;ms<=1200;ms+=10){
  if(ms%200===0)motion.accept(actor(speed*ms/1000,0),ms);
  const p=motion.step(east,east,ms,speed);
  if(ms>=200)assert.ok(p.x>previous,'paused at '+ms+'ms');
  previous=p.x;
 }
 for(let ms=1210;ms<=3600;ms+=10){
  assert.ok(motion.step(east,east,ms,speed).x<=speed*1.2+speed*1.2+1e-8);
 }
});

test('snow matches outdoor steps before the first receipt, including an unacknowledged turn',()=>{
 const motion=createSnowHeroMotion(()=>true);
 let outdoor={x:0,y:0};
 motion.accept(actor(0,0),0);
 for(let i=1;i<=18;i++){
  const input=i<=10?east:{x:-1,y:1};
  outdoor=steerPoint(outdoor,heading(input.x,input.y),()=>false);
  const snow=motion.step(input,null,i*50,ISLAND_WALK_SPEED);
  assert.equal(snow.x,outdoor.x);
  assert.equal(snow.y,outdoor.y);
 }
});

test('a ground tap starts moving before the reply and a rejected preview reconciles',()=>{
 const motion=createSnowHeroMotion(()=>true);
 motion.accept(actor(0,0),0);
 const cancel=motion.previewWalk(()=>[{x:1,y:0}]);
 assert.ok(motion.step(idle,null,30,ISLAND_WALK_SPEED).x>0);
 cancel();
 assert.equal(motion.step(idle,null,80,ISLAND_WALK_SPEED).x,0);
});
