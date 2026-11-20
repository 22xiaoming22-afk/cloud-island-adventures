import assert from 'node:assert/strict';
import test from 'node:test';
import {blocked,collisionSnapshot,defenseState,fresh,hit,place,routeToAny} from '../outputs/sky-island-preview/world.mjs';
import {decodeSave,encodeSave} from '../outputs/sky-island-preview/persistence.mjs';
import {prepareOutdoorSites} from '../outputs/sky-island-preview/rig/islandTasks.mjs';
import {pickInteraction} from '../outputs/sky-island-preview/rig/hoverInteraction.mjs';
import {isClearedMeadowTree,isLiveIslandObject} from '../outputs/sky-island-preview/rig/meadowTrees.mjs';

const inPondView=({x,y})=>x-y>=-24&&x-y<=20&&x+y>=58&&x+y<=126;
const savedAt=new Date(0);

test('exactly half the default trees in the pond/trail/waterfall view are cleared, and no trees outside it',()=>{
 const s=fresh();prepareOutdoorSites(s);
 const forest=s.objects.filter(o=>o.type==='tree'&&o.id.startsWith('forest-'));
 const view=forest.filter(inPondView);
 assert.equal(view.length,60);
 assert.equal(view.filter(isLiveIslandObject).length,30);
 assert.equal(forest.filter(isClearedMeadowTree).every(inPondView),true);
 for(const o of s.objects.filter(o=>o.type!=='tree'||!o.id.startsWith('forest-')))assert.equal(isClearedMeadowTree(o),false);
});

test('cleared trees leave walkable grass, cannot be harvested, and do not modify the checkpoint',()=>{
 const s=fresh(),d=defenseState(),o=s.objects.find(o=>o.id==='forest-44-46'),{x,y}=o;
 s.tiles.set('45,46',{fruittree:true});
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
 assert.equal(restored.tiles.get('45,46').fruittree,true);
 assert.deepEqual(restored.objects.find(a=>a.id===o.id),o);
 assert.equal(blocked(restored,x,y),false);
 assert.match(place(restored,34,46,'floor'),/^Lovely!/);
});
