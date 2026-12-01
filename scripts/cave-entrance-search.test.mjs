import {test} from 'node:test';
import assert from 'node:assert/strict';
import {findCaveEntrance,CAVE_ENTRANCE_SEARCH_RADIUS as radius} from '../outputs/sky-island-preview/cave-ui.mjs';

test('clear cave entrances do one check; fully blocked paths never scan a tile twice',()=>{
 const cave={x:21,y:12};let tests=0;
 assert.deepEqual(findCaveEntrance(cave,()=>++tests),cave);
 assert.equal(tests,1);
 const visited=new Set();
 assert.deepEqual(findCaveEntrance(cave,(x,y)=>{const key=`${x},${y}`;assert.ok(!visited.has(key));visited.add(key);return false;}),cave);
 assert.equal(visited.size,(2*radius+1)**2);
});
test('nearest entrance and tie ordering match the previous expanding search',()=>{
 const cave={x:21,y:12};
 const before=isFree=>{
  const spots=[];
  for(let d=0;d<=radius;d++)for(let dx=-d;dx<=d;dx++)for(let dy=-d;dy<=d;dy++){
   const x=cave.x+dx,y=cave.y+dy;if(isFree(x,y))spots.push({x,y,dist:dx*dx+dy*dy});
  }
  spots.sort((a,b)=>a.dist-b.dist);return spots.length?{x:spots[0].x,y:spots[0].y}:cave;
 };
 for(let n=1;n<=121;n++){
  const isFree=(x,y)=>(x*71+y*31)%n===0;
  assert.deepEqual(findCaveEntrance(cave,isFree),before(isFree));
 }
});
