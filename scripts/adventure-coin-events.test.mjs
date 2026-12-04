import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,hit,advanceDefense} from '../outputs/sky-island-preview/world.mjs';
import {packWorld} from '../src/modules/ServerProgress/world-service.mjs';
import {freshServerWorld} from '../src/modules/ServerProgress/world-engine.mjs';

test('three named wild defeats and a defended night produce two checkpoint receipts',()=>{
 const world=freshServerWorld(1000),s=world.state;
 s.backpack={slot:'1'};s.creative=false;
 for(const kind of ['reed-toad','bramble-boar','lantern-moth']){
  const monster={id:'encounter-'+kind,type:'slime',kind,hp:1,x:12,y:23};
  s.objects.push(monster);hit(s,monster,'practice');
  assert.equal(monster.hp,0);hit(s,monster,'practice');
 }
 assert.equal(s.earnings.kills,3);assert.equal(s.earnings.receipts.length,1);
 Object.assign(world.defense,{phase:'night',wave:3,time:0});
 advanceDefense(s,world.defense,.1);
 const earnings=packWorld(world).island.world.earnings;
 assert.deepEqual(earnings.events,['1:hunt-3','1:night-1']);
 assert.deepEqual(earnings.receipts.map(r=>[r.amount,r.slot]),[[1,'1'],[1,'1']]);
});

test('a practice creature and a summoned creature grant no hunt credit',()=>{
 const s=fresh();s.backpack={slot:'1'};s.creative=false;
 for(const extra of [{practiceOnly:true},{isSummoned:true}]){
  const creature={id:'test-creature',kind:'reed-toad',type:'slime',hp:1,x:12,y:23,...extra};
  s.objects.push(creature);hit(s,creature,'practice');
 }
 assert.equal(s.earnings?.kills??0,0);
});
