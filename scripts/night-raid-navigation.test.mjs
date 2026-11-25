import assert from 'node:assert/strict';
import test from 'node:test';
import {blocked} from '../outputs/sky-island-preview/world.mjs';
import {applyWorldIntent,freshServerWorld} from '../src/modules/ServerProgress/world-engine.mjs';
import {packWorld,unpackWorld} from '../src/modules/ServerProgress/world-service.mjs';

function tick(world){
 const result=applyWorldIntent(world,{kind:'outdoor_tick'},world.last+200);
 assert.equal(result.ok,true);
 return unpackWorld(packWorld(result.next));
}
function nightRaider(world,x,y){
 world.defense.phase='night';
 world.defense.wave=1;
 world.state.objects.push({id:'test-stone',type:'slime',kind:'stone',raid:true,x,y,home:{x,y},hp:30,maxHp:30,phase:0,rest:0});
}

test('a slow night raider rounds a built family home and finishes its attack across online snapshots',()=>{
 const fresh=freshServerWorld(1000);
 fresh.state.materials.wood=999;
 const built=applyWorldIntent(fresh,{kind:'blueprint',plan:'family',x:8,y:13,turn:0},1000);
 assert.ok(built.ok);
 let world=built.next;
 world.state.hero={x:12,y:15};
 nightRaider(world,7,15);
 const hp=world.state.hp;
 let detour=false;
 for(let i=0;i<100&&world.state.hp===hp;i++){
  world=tick(world);
  const monster=world.state.objects.find(o=>o.id==='test-stone');
  assert.ok(monster.hp>0);
  assert.ok(!blocked(world.state,Math.round(monster.x),Math.round(monster.y)));
  if(Math.abs(monster.y-15)>1)detour=true;
 }
 assert.ok(detour);
 assert.ok(world.state.hp<hp);
});

test('a slow night raider reaches the village through repeated 200ms online ticks',()=>{
 let world=freshServerWorld(1000);
 world.state.hero={x:45,y:35};
 // Isolate navigation from tower damage.
 for(const tile of world.state.tiles.values()){delete tile.tower;delete tile.frost;}
 nightRaider(world,14,9);
 for(let i=0;i<270&&world.defense.hp===100;i++)world=tick(world);
 assert.ok(world.defense.hp<100);
});
