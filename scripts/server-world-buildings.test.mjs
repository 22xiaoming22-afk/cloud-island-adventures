import test from 'node:test';
import assert from 'node:assert/strict';
import {applyWorldIntent,freshServerWorld} from '../src/modules/ServerProgress/world-engine.mjs';
import {packWorld,unpackWorld,visibleWorldSnapshot} from '../src/modules/ServerProgress/world-service.mjs';
import {blueprints,previewBlueprint,blueprintCost} from '../outputs/sky-island-preview/building.mjs';
import {connectedHomes,indoorLayout} from '../outputs/sky-island-preview/house-layout.mjs';
import {insideRoute,normalizeHomestead} from '../outputs/sky-island-preview/homestead.mjs';
import {homeAtApproach,homeDoorAhead,homeDoorApproach,homeDoorId,pickHomeDoor} from '../outputs/sky-island-preview/rig/gates.mjs';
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

test('a connected home saves entry, paid nest and Cloud Fox residency',()=>{
 let w=freshServerWorld(1);
 w.state.materials={wood:999,stone:999,crystal:0};
 function apply(c){const result=applyWorldIntent(w,c,1);assert.ok(result.ok,JSON.stringify({c,reason:result.reason}));w=roundtrip(result.next);}
 let plan;
 for(let y=2;y<24&&!plan;y++)for(let x=2;x<35;x++){
  const candidate={kind:'blueprint',plan:'family',x,y,turn:0};
  if(applyWorldIntent(w,candidate,1).ok){plan=candidate;break;}
 }
 assert.ok(plan);apply(plan);
 const gate=[...w.state.tiles].find(([,part])=>part.gate)[0];
 assert.equal(applyWorldIntent(w,{kind:'home_enter',id:'99,99'},1).ok,false);
 apply({kind:'home_story_start'});
 w.state.hero={x:17,y:14};apply({kind:'home_story_gift',gift:'leaves'});
 w.state.hero={x:27,y:22};apply({kind:'home_story_gift',gift:'stone'});
 w.state.fieldGuide=['bramble-boar'];
 apply({kind:'home_craft_nest'});
 const [x,y]=gate.split(',').map(Number);
 w.state.hero={x,y};apply({kind:'home_enter',id:gate});
 assert.equal(w.state.homestead.location.id,gate);
 assert.equal(applyWorldIntent(w,{kind:'home_welcome'},1).ok,false);
 assert.equal(applyWorldIntent(w,{kind:'step',x:1,y:0},1).ok,false);
 let placed;
 for(let y=0;y<20&&!placed;y++)for(let x=0;x<20;x++){
  const command={kind:'home_place_nest',x,y};
  if(applyWorldIntent(w,command,1).ok){placed=command;break;}
 }
 assert.ok(placed);apply(placed);
 apply({kind:'home_welcome'});
 assert.equal(w.state.homeAdventure.homeId,gate);
 assert.equal(w.state.homestead.inventory.nest??0,0);
 assert.equal(applyWorldIntent(w,{kind:'home_add_floor'},1).ok,false);
 assert.equal(applyWorldIntent(w,{kind:'home_change_floor',direction:1},1).ok,false);
 for(let i=0;i<4;i++)apply({kind:'home_craft',recipe:'planks'});
 apply({kind:'home_craft',recipe:'stairs'});
 const planks=w.state.homestead.inventory.planks;
 apply({kind:'home_add_floor'});
 assert.equal(w.state.homestead.homes[gate].floors,2);
 assert.equal(w.state.homestead.inventory.planks,planks-8);
 const stairs=w.state.homestead.homes[gate].layout.stairs;
 apply({kind:'home_walk',...stairs});
 apply({kind:'home_change_floor',direction:1});
 assert.equal(w.state.homestead.location.floor,1);
 apply({kind:'home_change_floor',direction:-1});
 assert.equal(w.state.homestead.location.floor,0);
 apply({kind:'home_leave'});
 assert.equal(w.state.homestead.location,null);
 assert.equal(w.state.homeAdventure.homeId,gate);
});

test('a second door is selected by clicks and walking, and leads to the same saved home',()=>{
 const w=freshServerWorld(1),s=w.state;
 for(let x=9;x<=12;x++)for(let y=9;y<=11;y++){
  const mask=(y===9?1:0)+(x===9?2:0)+(y===11?4:0)+(x===12?8:0);
  s.tiles.set(`${x},${y}`,{floor:true,roof:true,...(mask?{wall:mask===1?0:mask===2?1:mask-1}:{})});
 }
 const primary='10,9',secondary='11,11';
 s.tiles.set(primary,{floor:true,roof:true,gate:1});
 s.tiles.set(secondary,{floor:true,roof:true,gate:1});
 assert.deepEqual(connectedHomes(s).map(h=>h.id),[primary]);
 const enter=(state,id)=>applyWorldIntent(state,{kind:'home_enter',id},1);
 s.hero={x:10,y:8};
 const fromPrimary=enter(w,primary);
 assert.equal(fromPrimary.ok,true);
 const saved=roundtrip(fromPrimary.next);
 const room=saved.state.homestead.homes[primary];
 room.floors=2;
 room.furniture.push({kind:'lamp',x:1,y:1,floor:1,free:false});
 saved.state.homestead.location=null;
 saved.state.hero={x:11,y:12};
 assert.equal(enter(saved,primary).reason,'out_of_range');
 const approach=homeAtApproach(saved.state,{x:11,y:12});
 const ahead=homeDoorAhead(saved.state,{x:11,y:11.8},{x:0,y:-1});
 const point=(x,y,z)=>({x:32*(x-y),y:16*(x+y)-z});
 const foot=point(11,11.5,3);
 const clicked=pickHomeDoor(saved.state,foot.x,foot.y-24,point,1);
 for(const door of [approach,ahead,clicked]){
  assert.equal(door.id,primary);
  assert.equal(homeDoorId(door),secondary);
  assert.deepEqual(homeDoorApproach(saved.state,door),{x:11,y:12});
 }
 const fromSecond=enter(saved,homeDoorId(clicked));
 assert.equal(fromSecond.ok,true);
 const inside=roundtrip(fromSecond.next).state.homestead;
 assert.equal(inside.location.id,primary);
 assert.deepEqual(Object.keys(inside.homes),[primary]);
 assert.deepEqual(inside.homes[primary],room);
});

test('legacy family-room furniture, inventory and player position survive the 24-cell floor migration',()=>{
 const old=freshServerWorld(1),id='7,9';
 const layout={width:4,height:4,cells:Array.from({length:16},(_,i)=>({x:i%4,y:Math.floor(i/4)})),stairs:{x:0,y:0},exit:{x:1,y:3},origin:{x:7,y:9}};
 const furniture=[{kind:'nest',floor:0,x:7,y:7,free:false},...Array.from({length:40},(_,i)=>({kind:'lamp',floor:0,x:i%8,y:Math.floor(i/8),free:i%2===0}))];
 old.state.homestead={homes:{[id]:{layout,floors:1,furniture}},inventory:{planks:4},creativeInventory:{},mined:[],location:{kind:'house',id,floor:0,x:7,y:6}};
 const packed=packWorld(old),before=structuredClone(packed);
 const migrated=unpackWorld(packed).state.homestead;
 const home=migrated.homes[id],room=indoorLayout(home);
 assert.deepEqual(packed,before,'reading a checkpoint does not write to the previous save');
 assert.deepEqual(visibleWorldSnapshot(packed).island.world.homestead,migrated);
 assert.deepEqual([room.width,room.height,home.roomFormat],[6,4,24]);
 assert.equal(migrated.inventory.planks,4);
 assert.ok(home.furniture.some(item=>item.kind==='nest'));
 for(const free of [false,true]){
  const placed=home.furniture.filter(item=>item.kind==='lamp'&&item.free===free).length;
  const bag=free?migrated.creativeInventory:migrated.inventory;
  assert.equal(placed+(bag.lamp??0),20,'furniture without a valid spot returns to its original inventory');
 }
 assert.ok(insideRoute({homestead:migrated},room.stairs.x,room.stairs.y).length);
 assert.deepEqual(normalizeHomestead(migrated),migrated,'reopening the upgraded save does not move or duplicate items');
});
