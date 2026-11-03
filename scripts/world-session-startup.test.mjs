import {test} from 'node:test';
import assert from 'node:assert/strict';
import {connectOnlineWorld} from '../outputs/sky-island-preview/rig/onlineWorld.mjs';
import {DEVICE_OWNER_KEY} from '../outputs/sky-island-preview/rig/parentDevicePolicy.mjs';
import {PARENT_AUTH_CHANGE_KEY} from '../outputs/sky-island-preview/rig/parentSession.mjs';
const uid='11111111-2222-4333-8444-555555555555';
test('startup waits out revalidation but never reads a world after takeover or an identity change',async t=>{
 for(const status of ['allowed','replaced','different-user','auth-change'])await t.test(status,async()=>{
  const doc=new EventTarget();doc.hidden=false;doc.documentElement={dataset:{parentSessionPaused:'true'}};let generation='first',requests=0;
  const vars={document:doc,localStorage:{getItem:k=>k===DEVICE_OWNER_KEY?uid:k===PARENT_AUTH_CHANGE_KEY?generation:null},navigator:{locks:{request:async(k,opts,fn)=>fn({})}},fetch:async()=>{requests++;return Response.json({accountId:uid,revision:26,snapshot:{version:1,island:{world:{}}}});}};
  const original=Object.fromEntries(Object.keys(vars).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  try{for(const [k,v]of Object.entries(vars))Object.defineProperty(globalThis,k,{value:v,configurable:true});
   const opening=connectOnlineWorld(uid);await new Promise(resolve=>setImmediate(resolve));assert.equal(requests,0);
   if(status==='allowed')doc.documentElement.dataset.parentSessionPaused='false';
   if(status==='auth-change')generation='second';
   doc.dispatchEvent(new CustomEvent('parent-session-state',{detail:{status}}));
   if(status==='allowed'){const client=await opening;assert.equal(client.current().revision,26);client.close();assert.equal(requests,1);}
   else{await assert.rejects(opening,/session_blocked/);assert.equal(requests,0);}
  }finally{for(const [k,descriptor]of Object.entries(original)){if(descriptor)Object.defineProperty(globalThis,k,descriptor);else delete globalThis[k];}}
 });
});
