import test from 'node:test';
import assert from 'node:assert/strict';
import {checkedUpdate,expectedRemote,postBufferFor,validatePushRefs,validatePublication} from './workflow.mjs';

test('only the selected HTTPS repository is accepted',()=>{
 assert.equal(expectedRemote('https://github.com/22xiaoming22-afk/cloud-island-adventures.git'),true);
 assert.equal(expectedRemote('https://github.com/22xiaoming22-afk/cloud-island-adventures'),true);
 for(const remote of ['https://github.com/someone/other.git','https://github.com/22xiaoming22-afk/cloud-island-adventures.git.evil','file:local','ssh:other'])assert.equal(expectedRemote(remote),false);
});
test('only normal main updates can be pushed',()=>{
 const oid='a'.repeat(40),remote='b'.repeat(40),zero='0'.repeat(40);
 assert.equal(validatePushRefs('HEAD '+oid+' refs/heads/main '+remote+'\n'),true);
 assert.throws(()=>validatePushRefs('HEAD '+zero+' refs/heads/main '+remote));
 assert.throws(()=>validatePushRefs('HEAD '+oid+' refs/heads/other '+remote));
 assert.throws(()=>validatePushRefs(''));
});
test('small updates keep the network buffer bounded',()=>{
 assert.equal(postBufferFor(1000),32*1024*1024);
 assert.ok(postBufferFor(40*1024*1024)>40*1024*1024);
 assert.throws(()=>postBufferFor(1500*1024*1024));
 assert.throws(()=>postBufferFor(-1));
 assert.throws(()=>postBufferFor(NaN));
});
test('the exact checked revision and remote base are bound to the upload',()=>{
 const head='a'.repeat(40),base='b'.repeat(40),other='c'.repeat(40),input='HEAD '+head+' refs/heads/main '+base;
 assert.equal(validatePublication({input,head,base,commits:1,fastForward:true}),true);
 assert.throws(()=>validatePublication({input,head:other,base,commits:1,fastForward:true}));
 assert.throws(()=>validatePublication({input,head,base:other,commits:1,fastForward:true}));
});
test('multiple unreviewed commits cannot carry removed private history',()=>{
 const head='a'.repeat(40),base='b'.repeat(40),input='HEAD '+head+' refs/heads/main '+base;
 assert.throws(()=>validatePublication({input,head,base,commits:2,fastForward:true}));
 assert.throws(()=>validatePublication({input,head,base,commits:0,fastForward:true}));
});
test('a single unrelated commit cannot force-rewrite the remote history',()=>{
 const head='a'.repeat(40),base='b'.repeat(40),input='HEAD '+head+' refs/heads/main '+base;
 assert.throws(()=>validatePublication({input,head,base,commits:1,fastForward:false}),/main/);
});
test('a successful update checks before committing and pushing',async()=>{
 const calls=[];
 const steps=Object.fromEntries(['stage','check','verify','commit','push'].map(step=>[step,async()=>calls.push(step)]));
 await checkedUpdate(steps);assert.deepEqual(calls,['stage','check','verify','commit','push']);
});
for(const failure of ['stage','check','verify','commit'])test('failure at '+failure+' prevents any later action',async()=>{
 const calls=[],order=['stage','check','verify','commit','push'];
 const steps=Object.fromEntries(order.map(step=>[step,async()=>{calls.push(step);if(step===failure)throw Error('Synthetic failure');}]));
 await assert.rejects(checkedUpdate(steps),/Synthetic failure/);
 assert.deepEqual(calls,order.slice(0,order.indexOf(failure)+1));assert.equal(calls.includes('push'),false);
});
test('a failed push is not reported as successful',async()=>{
 await assert.rejects(checkedUpdate({stage(){},check(){},verify(){},commit(){},push(){throw Error('Synthetic network failure');}}),/Synthetic network failure/);
});
