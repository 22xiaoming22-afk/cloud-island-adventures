import assert from 'node:assert/strict';
import test from 'node:test';
import {blocked,collisionSnapshot,defenseState,destinations,fresh,hit,place,routeToAny} from '../outputs/sky-island-preview/world.mjs';
import {decodeSave,encodeSave} from '../outputs/sky-island-preview/persistence.mjs';
import {prepareOutdoorSites} from '../outputs/sky-island-preview/rig/islandTasks.mjs';
import {pickInteraction} from '../outputs/sky-island-preview/rig/hoverInteraction.mjs';
import {isClearedMeadowTree,isLiveIslandObject} from '../outputs/sky-island-preview/rig/meadowTrees.mjs';

const inPondView=({x,y})=>x-y>=-24&&x-y<=20&&x+y>=58&&x+y<=126;
const savedAt=new Date(0);

test('the pond, trail and waterfall keep half of the previous 30 trees; other dense areas are thinned too',()=>{
 const s=fresh();prepareOutdoorSites(s);
 const forest=s.objects.filter(o=>o.type==='tree'&&o.id.startsWith('forest-'));
 const view=forest.filter(inPondView);
 assert.equal(view.length,60);
 assert.equal(view.filter(isLiveIslandObject).length,15);
 const nearby=location=>forest.filter(o=>Math.hypot(o.x-location.x,o.y-location.y)<=12&&isLiveIslandObject(o)).length;
 assert.equal(nearby(destinations.wildwood),3);
 assert.equal(nearby(destinations.highlands),10);
 assert.equal(nearby(destinations.ruins),10);
 assert.equal(nearby(destinations.south),5);
 assert.equal(nearby(destinations.east),3);
 assert.equal(nearby(destinations.home),4);
 for(const o of s.objects.filter(o=>o.type!=='tree'||!o.id.startsWith('forest-')))assert.equal(isClearedMeadowTree(o),false);
});

test('two cleared routes now walk straight through their former tree tiles',()=>{
 const s=fresh();prepareOutdoorSites(s);
 for(const [x,y] of [[41,41],[39,32]]){
  const tree=s.objects.find(o=>o.id===`forest-${x}-${y}`);
  assert.equal(isClearedMeadowTree(tree),true);
  const now=collisionSnapshot(s),before=(a,b)=>a===x&&b===y||now(a,b);
  const start={x:x-1,y},goals=[{x:x+1,y}];
  assert.equal(routeToAny(s,start,goals,before).path.length,4);
  assert.deepEqual(routeToAny(s,start,goals,now).path,[{x,y},...goals]);
 }
});

test('cleared trees leave walkable grass, cannot be harvested, and do not modify the checkpoint',()=>{
 const s=fresh(),d=defenseState(),o=s.objects.find(o=>o.id==='forest-44-46'),{x,y}=o;
 s.tiles.set('41,41',{fruittree:true});
 const snapshot=encodeSave(s,d,savedAt);
 const visibleForest=s.objects.find(o=>o.type==='tree'&&isLiveIslandObject(o));
 assert.equal(blocked(s,x,y),false);
 assert.equal(collisionSnapshot(s)(x,y),false);
 assert.equal(blocked(s,visibleForest.x,visibleForest.y),true);
 assert.equal(routeToAny(s,{x,y:y-1},[{x,y}]).found,true);
 const point=(a,b)=>({x:a*1000,y:b*1000});
 assert.equal(pickInteraction(s,x*1000,y*1000-10,{x,y},point,1),null);
 assert.equal(hit(s,o),null);
 assert.equal(encodeSave(s,d,savedAt),snapshot);
 const restored=decodeSave(snapshot).state;
 assert.equal(restored.tiles.get('41,41').fruittree,true);
 assert.equal(isClearedMeadowTree({type:'tree',id:'custom-41-41',x:41,y:41}),false);
 assert.deepEqual(restored.objects.find(a=>a.id===o.id),o);
 assert.equal(blocked(restored,x,y),false);
 assert.match(place(restored,34,46,'floor'),/^Lovely!/);
});
