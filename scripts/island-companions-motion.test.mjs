import test from 'node:test';
import assert from 'node:assert/strict';
import {followerTrail} from '../outputs/sky-island-preview/rig/followerTrail.mjs';
import {createIslandTaskNpcView,registerNpcScene,islandTaskNpcPosition} from '../outputs/sky-island-preview/rig/islandTaskNpcView.mjs';
import {fresh,blocked} from '../outputs/sky-island-preview/world.mjs';
import {HELP_PLACES} from '../outputs/sky-island-preview/cave/companionHelp.mjs';
import {ISLAND_TASKS} from '../outputs/sky-island-preview/rig/islandTasks.mjs';
import {islandTaskFriend} from '../outputs/sky-island-preview/cave/islandTaskFriends.mjs';
test('Leaf Deer, Peach Panda and Moon Bunny can move away from a player standing at their real quest anchors',()=>{
 for(const [id,places] of [['garden',ISLAND_TASKS],['home',HELP_PLACES],['cub',ISLAND_TASKS]]){
  const s=fresh(),session={},view=createIslandTaskNpcView(islandTaskFriend,{reduced:()=>false});
  const p=places.find(p=>p.id===id);view.step(0,s,blocked,places);
  const start=view.position(p);s.hero={...start};let travel=0;
  for(let i=0;i<200;i++){
   const snapshot={...s};registerNpcScene(snapshot,session);view.step(.035,snapshot,blocked,places);
   const at=view.position(p);assert.ok(!blocked(s,Math.round(at.x),Math.round(at.y)));travel=Math.max(travel,Math.hypot(at.x-start.x,at.y-start.y));
  }
  assert.ok(travel>.35,id+' moved '+travel);
 }
});
test('Moon Bunny and Peach Panda can find grass again when their spot is built over',()=>{
 for(const [id,places] of [['cub',ISLAND_TASKS],['home',HELP_PLACES]]){
  const place=places.find(p=>p.id===id),view=createIslandTaskNpcView(islandTaskFriend,{reduced:()=>false});
  const s=fresh();s.hero={x:2,y:2};s.fox={x:3,y:3};view.step(0,s,blocked,[place]);
  const origin=view.position(place);s.tiles.set(Math.round(origin.x)+','+Math.round(origin.y),{wall:0});
  const locations=new Set();for(let i=0;i<250;i++){view.step(.04,s,blocked,[place]);if(i>100){const p=view.position(place);locations.add(p.x.toFixed(2)+','+p.y.toFixed(2));}}
  assert.ok(locations.size>6,id+' should resume strolling, not just relocate');
 }
});
test('reduced effects do not freeze outdoor quest actors',()=>{
 for(const [id,places] of [['cub',ISLAND_TASKS],['home',HELP_PLACES]]){
 const v=createIslandTaskNpcView(islandTaskFriend,{reduced:()=>true}),s=fresh(),p=places.find(o=>o.id===id),steps=new Set();
 for(let i=0;i<180;i++){v.step(.05,s,blocked,places);const a=v.position(p);steps.add(a.x.toFixed(2)+','+a.y.toFixed(2));}
 assert.ok(steps.size>12,id);
 }});
test('fox follows predicted corners with footfalls, then rests, without editing either input',()=>{
 const trail=followerTrail(),anchor=Object.freeze({x:4,y:4}),hero={...anchor};
 for(let i=0;i<100;i++){if(i<50)hero.x+=.04;else hero.y+=.04;const p=trail.step(hero,anchor,.016);if(p.y>4.01)assert.ok(p.x>5.99);}
 assert.ok(trail.view.moving&&trail.view.stride>0);for(let i=0;i<80;i++)trail.step(hero,anchor,.016);
 assert.equal(trail.view.moving,false);assert.ok(Math.abs(trail.view.y-5.25)<.05);
 trail.step({x:25,y:26},{x:25,y:26},.02);assert.equal(trail.view.x,25);assert.equal(trail.view.stride,0);
});
test('new snapshots do not restart quest patrols; a new session does',()=>{
 const view=createIslandTaskNpcView(()=>({}),{reduced:()=>false}),place={id:'garden',x:22,y:12},session={},start=islandTaskNpcPosition(place);
 const advance=(key,dt)=>{const state={hero:{x:1,y:1},fox:{x:2,y:2},tiles:new Map()};registerNpcScene(state,key);view.step(dt,state,()=>false,[place]);};
 let travel=0;for(let i=0;i<150;i++){advance(session,.035);const p=view.position(place);travel=Math.max(travel,Math.hypot(p.x-start.x,p.y-start.y));}
 assert.ok(travel>.2);advance({},.01);assert.deepEqual(view.position(place),start);
});
