import test from 'node:test';
import assert from 'node:assert/strict';
import {applyWorldIntent,freshServerWorld} from '../src/modules/ServerProgress/world-engine.mjs';
import {packWorld,unpackWorld} from '../src/modules/ServerProgress/world-service.mjs';
import {blueprints,previewBlueprint,blueprintCost} from '../outputs/sky-island-preview/building.mjs';
const roundtrip=s=>unpackWorld(JSON.parse(JSON.stringify(packWorld(s))));
for(const plan of Object.keys(blueprints))test('special construction economy, reload and denied double placement: '+plan,()=>{
 const w=freshServerWorld(1);w.state.materials={wood:999,stone:999,crystal:999};let p;
 for(let y=2;y<24&&!p;y++)for(let x=2;x<35;x++)if(previewBlueprint(w.state,plan,x,y,0).ok){const q={kind:'blueprint',plan,x,y,turn:0};if(applyWorldIntent(w,q,1).ok){p=q;break;}}
 assert.ok(p);const accepted=roundtrip(applyWorldIntent(w,p,1).next);
 assert.equal(accepted.state.materials.wood,999-blueprintCost(plan).wood);assert.equal(accepted.state.materials.stone,999-blueprintCost(plan).stone);
 assert.equal(applyWorldIntent(accepted,p,1).ok,false);
 // Force a JSONB-like canonical key order on reload, as real Postgres does.
 const sorted=JSON.stringify(packWorld(accepted),(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
 const undone=applyWorldIntent(unpackWorld(JSON.parse(sorted)),{kind:'undo_build'},1);assert.equal(undone.ok,true);
 assert.deepEqual(undone.next.state.materials,w.state.materials);assert.equal(applyWorldIntent(roundtrip(undone.next),{kind:'undo_build'},1).ok,false);
 for(const fail of [{...p,plan:'__proto__'},{...p,turn:5},{...p,x:p.x+.5}])assert.equal(applyWorldIntent(w,fail,1).ok,false);
});
test('a wall turns, moves and survives a reload; stale or occupied destinations do not modify the map',()=>{
 let w=freshServerWorld(1);w.state.materials.wood=60;
 const put=c=>{const v=applyWorldIntent(w,c,1);assert.equal(v.ok,true,JSON.stringify(c));w=roundtrip(v.next);};
 put({kind:'build',piece:'floor',x:3,y:6,turn:0});put({kind:'build',piece:'wall',x:3,y:6,turn:0});
 const initial=structuredClone(w.state.tiles.get('3,6'));put({kind:'rotate_building',x:3,y:6});const turned=structuredClone(w.state.tiles.get('3,6'));assert.notDeepEqual(initial,turned);
 const move={kind:'move_building',x:3,y:6,toX:w.state.hero.x,toY:w.state.hero.y,whole:false};
 assert.equal(applyWorldIntent(w,move,1).ok,false);assert.deepEqual(w.state.tiles.get('3,6'),turned);
 let dest;for(let y=5;y<11&&!dest;y++)for(let x=2;x<10;x++){const c={...move,toX:x,toY:y};if(applyWorldIntent(w,c,1).ok){dest=c;break;}}assert.ok(dest);put(dest);assert.equal(w.state.tiles.has('3,6'),false);assert.deepEqual(w.state.tiles.get(dest.toX+','+dest.toY),turned);
 put({kind:'undo_build'});assert.deepEqual(w.state.tiles.get('3,6'),turned);
});
test('harvesting uses actual distance and server-grown saplings; rewards cannot be repeated',()=>{
 const w=freshServerWorld(1),{x,y}=w.state.hero,k=x+','+y;w.state.tiles.set(k,{floor:true,garden:true});w.state.gardenTimers.set(k,24.8);
 const cmd={kind:'harvest_garden',x,y};assert.equal(applyWorldIntent(w,cmd,1).reason,'cooldown');const far=structuredClone(w);far.state.hero.x+=4;assert.equal(applyWorldIntent(far,cmd,501).reason,'out_of_range');
 const saved=roundtrip(applyWorldIntent(w,cmd,501).next);assert.equal(saved.state.materials.wood,29);assert.equal(applyWorldIntent(saved,cmd,502).reason,'cooldown');
});
