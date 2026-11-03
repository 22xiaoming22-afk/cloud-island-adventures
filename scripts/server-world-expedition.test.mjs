import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyWorldIntent,freshServerWorld} from '../src/modules/ServerProgress/world-engine.mjs';
import {atFlightEdge} from '../src/modules/ServerProgress/world-flight.mjs';
import {packWorld,unpackWorld} from '../src/modules/ServerProgress/world-service.mjs';
import {blocked,WORLD_WIDTH,WORLD_HEIGHT} from '../outputs/sky-island-preview/world.mjs';
const reload=s=>unpackWorld(JSON.parse(JSON.stringify(packWorld(s))));
test('flight requires a shore, persists everyone in the sky, rejects forged damage, pays once, and lands on valid ground',()=>{
 let s=freshServerWorld(1000);const act=(cmd,dt=0)=>{const v=applyWorldIntent(s,cmd,s.last+dt);if(v.ok)s=reload(v.next);return v;};
 assert.equal(act({kind:'takeoff'}).reason,'protected');
 let shore;for(let y=0;y<WORLD_HEIGHT&&!shore;y++)for(let x=0;x<WORLD_WIDTH;x++)if(atFlightEdge({x,y})&&!blocked(s.state,x,y)){shore={x,y};break;}
 assert.ok(shore);s.state.hero={...shore};assert.equal(act({kind:'takeoff'}).ok,true);assert.ok(s.flight.foes.length>=20);
 assert.equal(act({kind:'flight_input',x:3,y:0}).reason,'invalid_command');assert.equal(act({kind:'flight_input',x:1,y:0}).ok,true);
 const o=s.flight.foes[0];o.hp=1;Object.assign(o,s.flight.position);const before=s.state.materials.crystal;
 assert.equal(act({kind:'sky_attack',target:o.id,damage:99}).reason,'invalid_command');
 assert.equal(act({kind:'sky_attack',target:o.id}).ok,true);assert.ok(s.state.materials.crystal>before);assert.equal(s.state.defeated,1);
 assert.equal(act({kind:'sky_attack',target:o.id}).reason,'unknown_target');
 assert.equal(act({kind:'land'}).ok,true);assert.equal(s.flight.active,false);assert.equal(blocked(s.state,s.state.hero.x,s.state.hero.y),false);
});
test('night completion is server-owned: winning the last wave pays once, survives reload and cannot be fast-forwarded',()=>{
 let s=freshServerWorld(1000);const act=(cmd,dt=0)=>{const v=applyWorldIntent(s,cmd,s.last+dt);if(v.ok)s=reload(v.next);return v;};
 assert.equal(act({kind:'start_night'}).reason,'protected');s.state.caveAdventure.rescued=['glow-grotto'];assert.equal(act({kind:'start_night'}).ok,true);
 assert.equal(s.defense.phase,'dusk');assert.equal(act({kind:'outdoor_tick'},3600000).ok,true);assert.equal(s.defense.phase,'dusk');assert.ok(s.defense.time>7);
 s.defense.phase='night';s.defense.wave=3;s.defense.time=0;const before=s.state.materials.crystal;
 assert.equal(act({kind:'outdoor_tick'},500).ok,true);assert.equal(s.state.materials.crystal,before+12);
 assert.equal(s.defense.phase,'dawn');assert.equal(act({kind:'outdoor_tick'},500).ok,true);assert.equal(s.state.materials.crystal,before+12);
});
test('an injured outdoor enemy heals across distinct checkpoints without wall-clock healing or reviving on reconnect',()=>{
 let s=freshServerWorld(1000);const id='wild-slime0';const o=s.state.objects.find(a=>a.id===id);o.hp=1;o.maxHp=5;
 const step=ms=>{const v=applyWorldIntent(s,{kind:'outdoor_tick'},s.last+ms);assert.ok(v.ok);s=reload(v.next);};
 step(86400000);assert.equal(s.state.objects.find(a=>a.id===id).hp,1);
 for(let i=0;i<16;i++)step(500);assert.ok(s.state.objects.find(a=>a.id===id).hp>1);
});
