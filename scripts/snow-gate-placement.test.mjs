import test from 'node:test';
import assert from 'node:assert/strict';
import {SNOW_GATE} from '../outputs/sky-island-preview/cave/snowIsland.mjs';
import {CAVES} from '../outputs/sky-island-preview/cave/caveContent.mjs';
import {fresh,blocked,buildRestriction,destinations,routeToAny,waterAt} from '../outputs/sky-island-preview/world.mjs';

test('Snow Island trailhead is farther from home, dry and reachable without crowding another cave',()=>{
 const before={x:17,y:12},world=fresh(),home=destinations.home;
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 assert.ok(distance(SNOW_GATE,home)-distance(before,home)>8);
 assert.ok(CAVES.every(cave=>distance(cave,SNOW_GATE)>5));
 assert.equal(waterAt(SNOW_GATE.x,SNOW_GATE.y),false);
 assert.equal(blocked(world,SNOW_GATE.x,SNOW_GATE.y),false);
 assert.ok(routeToAny(world,home,[SNOW_GATE]).found);
 assert.match(buildRestriction(SNOW_GATE.x,SNOW_GATE.y),/entrance/);
 assert.equal(buildRestriction(before.x,before.y),null);
});
