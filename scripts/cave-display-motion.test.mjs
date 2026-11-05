import test from 'node:test';
import assert from 'node:assert/strict';
import {caveDisplayMotion} from '../outputs/sky-island-preview/rig/caveDisplayMotion.mjs';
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
