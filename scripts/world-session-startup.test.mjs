import {test} from 'node:test';
import assert from 'node:assert/strict';
import {connectOnlineWorld} from '../outputs/sky-island-preview/rig/onlineWorld.mjs';
import {DEVICE_OWNER_KEY} from '../outputs/sky-island-preview/rig/parentDevicePolicy.mjs';
import {PARENT_AUTH_CHANGE_KEY,createParentSessionLifecycle} from '../outputs/sky-island-preview/rig/parentSession.mjs';
const uid='11111111-2222-4333-8444-555555555555';
test('startup waits out revalidation but never reads a world after takeover or an identity change',async t=>{
 for(const status of ['allowed','replaced','different-user','auth-change'])await t.test(status,async()=>{
  const doc=new EventTarget();doc.hidden=false;doc.documentElement={dataset:{parentSessionPaused:'true'}};let generation='first',requests=0;
  const vars={document:doc,localStorage:{getItem:k=>{assert.notEqual(k,DEVICE_OWNER_KEY,'connected world does not consult legacy owner');return k===PARENT_AUTH_CHANGE_KEY?generation:null;}},navigator:{locks:{request:async(k,opts,fn)=>fn({})}},fetch:async()=>{requests++;return Response.json({accountId:uid,revision:26,snapshot:{version:1,island:{world:{}}}});}};
  const original=Object.fromEntries(Object.keys(vars).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  try{for(const [k,v]of Object.entries(vars))Object.defineProperty(globalThis,k,{value:v,configurable:true});
   const opening=connectOnlineWorld(uid,generation);await new Promise(resolve=>setImmediate(resolve));assert.equal(requests,0);
   if(status==='allowed')doc.documentElement.dataset.parentSessionPaused='false';
   if(status==='auth-change')generation='second';
   doc.dispatchEvent(new CustomEvent('parent-session-state',{detail:{status}}));
   if(status==='allowed'){const client=await opening;assert.equal(client.current().revision,26);client.close();assert.equal(requests,1);}
   else{await assert.rejects(opening,/session_blocked/);assert.equal(requests,0);}
  }finally{for(const [k,descriptor]of Object.entries(original)){if(descriptor)Object.defineProperty(globalThis,k,descriptor);else delete globalThis[k];}}
 });
});

test('island reconnect verifies the original account before reloading authority, with no action replay',async t=>{
 for(const outcome of ['allowed','different-user','replaced','unavailable'])await t.test(outcome,async()=>{
  const doc=new EventTarget(),win=new EventTarget();doc.hidden=false;doc.documentElement={dataset:{parentSessionPaused:'false'}};
  const requests=[];let resolveSession;
  const vars={document:doc,localStorage:{getItem:k=>{assert.notEqual(k,DEVICE_OWNER_KEY,'connected reconnect does not consult legacy owner');return null;}},navigator:{locks:{request:async(k,opts,fn)=>fn({})}},fetch:async(url,options)=>{
   requests.push([url,options.method]);return Response.json({accountId:uid,revision:26,snapshot:{version:1,island:{world:{}}}});
  }};
  const original=Object.fromEntries(Object.keys(vars).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));let client,life;
  try{for(const [k,v]of Object.entries(vars))Object.defineProperty(globalThis,k,{value:v,configurable:true});
   life=createParentSessionLifecycle({userId:uid,window:win,document:doc,initiallyVerified:true,channelFactory:()=>null,
    fetcher:()=>new Promise(resolve=>{resolveSession=resolve;}),onState(status){doc.documentElement.dataset.parentSessionPaused=String(status!=='allowed');doc.dispatchEvent(new CustomEvent('parent-session-state',{detail:{status}}));}});
   client=await connectOnlineWorld(uid,null);assert.equal(requests.length,1);
   win.dispatchEvent(new Event('offline'));
   const first=client.refresh(),second=client.refresh();assert.equal(first,second,'one reconnect for repeated clicks');
   const result=Promise.allSettled([first,second]);assert.equal(requests.length,1,'no world request until Auth confirms');
   resolveSession(Response.json(outcome==='allowed'?{configured:true,authenticated:true,active:true,userId:uid}:outcome==='different-user'?{configured:true,authenticated:true,active:true,userId:'22222222-2222-4222-8222-222222222222'}:{status:outcome}));
   const results=await result;assert.ok(results.every(v=>v.status===(outcome==='allowed'?'fulfilled':'rejected')));
   assert.equal(requests.length,outcome==='allowed'?2:1);assert.ok(requests.every(([,method])=>method==='GET'),'never replay an uncertain action');
  }finally{client?.close();life?.destroy();for(const [k,descriptor]of Object.entries(original)){if(descriptor)Object.defineProperty(globalThis,k,descriptor);else delete globalThis[k];}}
 });
});
