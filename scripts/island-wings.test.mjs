import test from 'node:test';
import assert from 'node:assert/strict';
import {FLYING_ART,flyingPose} from '../outputs/sky-island-preview/rig/flyingAnimation.mjs';
import {SKY_SCHOOLS} from '../outputs/sky-island-preview/rig/coastalWildlife.mjs';
test('every coastal flyer beats its own wings even with reduced motion, at a gentler cadence',()=>{
 for(const kind of new Set(SKY_SCHOOLS.flat())){
  assert.ok(FLYING_ART[kind]);
  const sequence=reduced=>Array.from({length:181},(_,i)=>flyingPose(kind,i/60,.13,reduced).frame);
  const transitions=s=>s.filter((f,i)=>i&&f!==s[i-1]).length;
  const normal=sequence(false),gentle=sequence(true);
  assert.equal(new Set(normal).size,4,kind);assert.equal(new Set(gentle).size,4,kind);
  assert.ok(transitions(gentle)<transitions(normal),kind);
 }
});
