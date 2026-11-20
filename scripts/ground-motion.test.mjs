import test from 'node:test';
import assert from 'node:assert/strict';
import {createGroundMotion} from '../outputs/sky-island-preview/rig/groundMotion.mjs';
import {TILE_STEP_MS} from '../outputs/sky-island-preview/rig/steering.mjs';
import {applyWorldIntent,freshServerWorld} from '../src/modules/ServerProgress/world-engine.mjs';
test('predict before any reply and keep later steps when a delayed batch returns',()=>{
 const seen=[],m=createGroundMotion({start:{x:7,y:9},blocked:x=>x===17,animate:p=>seen.push(p)});
 for(let i=0;i<3;i++)assert(m.predict(1,0,i*310));
 const first=m.next(620,false);assert.deepEqual(first,{kind:'walk_path',fromX:7,fromY:9,dirs:'EEE'});
 for(let i=3;i<6;i++)assert(m.predict(1,0,i*310));
 assert.equal(seen.length,6);assert.equal(m.predict(1,0,1860),false);assert.equal(m.next(1860,true),null);
 assert(m.ack({x:10,y:9}));assert.equal(m.end().x,13);
 assert.equal(m.next(1860,true).fromX,10);assert(!m.ack({x:7,y:9}));assert.equal(m.pending(),0);
 assert(!m.predict(2,0,2200));m.clear({x:16,y:9});assert(!m.predict(1,0,2200));
});
test('server still validates every tile and the elapsed time, all or nothing',()=>{
 const s=freshServerWorld(1000),cmd={kind:'walk_path',fromX:7,fromY:9,dirs:'EW'};
 const time=1000+TILE_STEP_MS;
 const ok=applyWorldIntent(s,cmd,time);assert(ok.ok);assert.equal(ok.next.state.hero.x,7);
 assert.equal(ok.next.nextStep,time+TILE_STEP_MS);assert.equal(applyWorldIntent(s,cmd,time-1).reason,'cooldown');
 assert.equal(applyWorldIntent(s,{...cmd,fromX:8},1300).reason,'blocked');
 for(const dirs of ['','EEEEE','EX'])assert.equal(applyWorldIntent(s,{...cmd,dirs},9000).reason,'invalid_command');
 s.state.objects.push({id:'wall-test',type:'tree',hp:1,x:9,y:9});
 assert.equal(applyWorldIntent(s,{...cmd,dirs:'EE'},3000).reason,'blocked');assert.equal(s.state.hero.x,7);assert.equal(s.last,1000);
});
