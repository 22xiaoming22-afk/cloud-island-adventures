import test from 'node:test';
import assert from 'node:assert/strict';
import {createEntryGate} from '../outputs/sky-island-preview/rig/entryGate.mjs';
test('slow foreground frames may enter only after terrain and hero stayed ready',()=>{
 const gate=createEntryGate();
 const step=(time,ready,hidden=false)=>gate.step({time,frame:320,ready,hidden});
 assert.notEqual(step(30000,false),'ready');
 assert.notEqual(step(30400,true),'ready');
 assert.notEqual(step(33400,true,true),'ready');
 assert.notEqual(step(34000,true),'ready');
 assert.notEqual(step(35000,false),'ready');
 assert.notEqual(step(36000,true),'ready');
 assert.equal(step(38600,true),'ready');
});
