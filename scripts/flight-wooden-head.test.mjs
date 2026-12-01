import {test} from 'node:test';
import assert from 'node:assert/strict';
import {woodenFlightHeadFit} from '../outputs/sky-island-preview/rig/flightWoodenHead.mjs';
import {flightAttackFrames} from '../outputs/sky-island-preview/rig/flightAttackFrames.mjs';

test('all wooden-sword flight poses on the blue-robed boy use one unchanged idle head per facing',()=>{
 const frames=flightAttackFrames['cloud-robes-boy'].frames;
 for(const [column,view] of ['front','back','left','right'].entries()){
  const first=woodenFlightHeadFit('cloud-robes-boy','practice',view,0);
  for(let frame=0;frame<4;frame++){
   const fit=woodenFlightHeadFit('cloud-robes-boy','practice',view,frame);
   assert.equal(fit.source,first.source);
   assert.deepEqual(fit,woodenFlightHeadFit('cloud-robes-boy','wooden-spirit-sword',view,frame));
   const [,,w,h]=frames[frame][column];
   assert.ok(fit.edge.length>=6&&fit.edge.length%2===0);
   assert.ok(fit.edge.every((v,i)=>v>=0&&v<(i%2?h:w)));
  }
 }
 assert.equal(woodenFlightHeadFit('cloud-robes-girl','practice','back',0),null);
 assert.equal(woodenFlightHeadFit('water-armor-boy','practice','back',0),null);
 assert.equal(woodenFlightHeadFit('cloud-robes-boy','moon-tambourine','back',0),null);
});
