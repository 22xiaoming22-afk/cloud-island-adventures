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
  assert.ok(next.x<=confirmed.x+.210001);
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
