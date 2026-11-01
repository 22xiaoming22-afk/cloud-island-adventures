import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {createRequire} from 'node:module';
import * as payload from '../src/modules/CloudSave/payload.mjs';
import * as policy from '../src/modules/ParentAccess/policy.mjs';
import {DEVICE_OWNER_KEY} from '../src/modules/ParentAccess/devicePolicy.mjs';
import {PARENT_AUTH_CHANGE_KEY} from '../src/modules/ParentAccess/parentSession.mjs';
const require=createRequire(import.meta.url),ts=require('typescript'),{NextRequest,NextResponse}=require('next/server');
const root=new URL('../',import.meta.url).pathname,uid='11111111-2222-4333-8444-555555555555';
const env={NODE_ENV:'production',CLOUD_ISLAND_NETWORK_PREVIEW:'1',CLOUD_ISLAND_SITE_URL:'https://synthetic.example',SUPABASE_URL:'https://synthetic-project.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic_1234567890'};
const sample=()=>payload.cloudBundle({format:'local-adventure-slot',version:1,slot:1,savedAt:'2026-11-01T00:00:00.000Z',save:{captures:[],settings:{},missions:{},room:{}}},null,1);
function fixture(options={}){
 const calls=[],values=new Map([[DEVICE_OWNER_KEY,uid]]),cache=new Map();let opened=0;
 const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};
 const finish=res=>{res.headers.set('Cache-Control','private, no-store');return res;};
 const access={active:options.active!==false,userId:options.signedOut?null:uid};
 const context={client:{rpc:async(name,args)=>{calls.push({name,args});if(options.throwRpc)throw Error('private provider details');return{data:options.data??{ok:true,revision:1},error:options.error??null};}},finish};
 function load(relative){
  if(cache.has(relative))return cache.get(relative);
  const filename=path.join(root,relative),module={exports:{}};
  const source=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  function imported(name){
   if(name==='server-only')return{};
   if(name==='next/server')return{NextRequest,NextResponse};
   if(name.endsWith('/ParentAccess/server'))return{getParentAccess:async()=>access};
   if(name.endsWith('/ParentAccess/requests'))return{privateParentResponse:finish,parentRequestContext:async()=>context};
   if(name.endsWith('/policy.mjs'))return policy;
   if(name.endsWith('/devicePolicy.mjs'))return{DEVICE_OWNER_KEY};
   if(name.endsWith('/parentSession.mjs'))return{PARENT_AUTH_CHANGE_KEY,readParentSession:async()=>{if(options.changeDuringAuth)values.set(PARENT_AUTH_CHANGE_KEY,'changed');return{status:options.sessionStatus??'allowed'};}};
   if(name.endsWith('payload.mjs'))return payload;
   if(name.startsWith('@/'))return load('src/'+name.slice(2)+'.ts');
   if(name==='./constants')return load('src/modules/CloudSave/constants.ts');
   throw Error('Unexpected import '+name);
  }
  vm.runInNewContext(source,{module,exports:module.exports,require:imported,process:{env},URL,Headers,Request,Response,TextDecoder,Uint8Array,fetch(){throw Error('Network forbidden');},localStorage:storage,indexedDB:{open(){opened++;throw Error('No IndexedDB expected');}}},{filename});
  cache.set(relative,module.exports);return module.exports;
 }
 const body=()=>({accountId:uid,slot:1,revision:0,requestId:'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',policy:'game-progress-cloud-v1-20261101',payload:sample()});
 const request=(method='POST',value=body(),headers={},query='')=>new NextRequest('https://synthetic.example/api/cloud-save'+query,{method,headers:{Origin:'https://synthetic.example','Content-Type':'application/json',...headers},...(method==='GET'?{}:{body:typeof value==='string'?value:JSON.stringify(value)})});
 return{load,calls,values,body,request,opened:()=>opened};
}
test('cloud routes require verified active access and never trust a client account id',async()=>{
 for(const options of [{active:false},{signedOut:true}]){const f=fixture(options),r=await f.load('src/app/api/cloud-save/route.ts').POST(f.request());assert.equal(r.status,403);assert.equal(f.calls.length,0);assert.match(r.headers.get('Cache-Control'),/no-store/);}
 const f=fixture(),r=await f.load('src/app/api/cloud-save/route.ts').POST(f.request('POST',{...f.body(),accountId:'another-account'}));assert.equal(r.status,409);assert.equal(f.calls.length,0);
});
test('cloud write endpoints reject CSRF, wrong types, malformed JSON and oversized streams',async()=>{
 for(const [method,body,headers,status]of [['POST',null,{Origin:'https://elsewhere.example'},403],['DELETE',null,{Origin:''},403],['POST',null,{'Content-Type':'text/plain'},415],['POST','{broken',{},400],['POST','[]',{},400],['POST','x'.repeat(4002049),{'Content-Length':'1'},413],['POST',null,{'Content-Length':'4002049'},413]]){
  const f=fixture(),r=await f.load('src/app/api/cloud-save/route.ts')[method](f.request(method,body??f.body(),headers));assert.equal(r.status,status);assert.equal(f.calls.length,0);
 }
});
test('cloud route projection, slot, revision, consent and exact request fields are enforced',async()=>{
 const alterations=[{slot:2},{revision:-1},{revision:2147483647},{requestId:'invalid'},{policy:'no-consent'},{owner:uid},{payload:{...sample(),privateNote:'no'}}];
 for(const delta of alterations){const f=fixture(),r=await f.load('src/app/api/cloud-save/route.ts').POST(f.request('POST',{...f.body(),...delta}));assert.equal(r.status,400);assert.equal(f.calls.length,0);}
 const f=fixture(),r=await f.load('src/app/api/cloud-save/route.ts').POST(f.request());assert.equal(r.status,200);assert.equal((await r.json()).accountId,uid);assert.equal(f.calls[0].name,'write_cloud_save');assert.equal('user_id' in f.calls[0].args,false);
});
test('cloud reads reject owner selectors and ambiguous query parameters',async()=>{
 for(const query of ['?accountId=other','?slot=1&slot=2','?slot=4','?revision=1','?slot=1&revision=-1']){const f=fixture(),r=await f.load('src/app/api/cloud-save/route.ts').GET(f.request('GET',null,{},query));assert.equal(r.status,400);assert.equal(f.calls.length,0);}
 const f=fixture({data:{slots:[]}}),r=await f.load('src/app/api/cloud-save/route.ts').GET(f.request('GET'));assert.equal(r.status,200);assert.equal(f.calls[0].name,'read_cloud_save');
});
test('conflict, throttling and provider failures have safe statuses without raw errors',async()=>{
 for(const [options,status]of [[{data:{ok:false,reason:'conflict'}},409],[{data:{ok:false,reason:'rate_limited'}},429],[{error:{code:'42501',message:'private detail'}},403],[{throwRpc:true},503]]){const f=fixture(options),r=await f.load('src/app/api/cloud-save/route.ts').POST(f.request());assert.equal(r.status,status);assert.doesNotMatch(await r.text(),/private detail|provider/);}
});
test('cloud deletion requires exact scope and an explicit acknowledgement',async()=>{
 const f=fixture(),route=f.load('src/app/api/cloud-save/route.ts');assert.equal((await route.DELETE(f.request('DELETE',{accountId:uid,slot:1,revision:1}))).status,400);
 assert.equal((await route.DELETE(f.request('DELETE',{accountId:uid,slot:1,revision:1,confirmDelete:true}))).status,200);assert.equal(f.calls[0].name,'delete_cloud_save');
});
test('device restore never overwrites existing main, island, backup or legacy progress',async()=>{
 for(const key of ['pokemon-adventure-save-v2-slot-1','pokemon-adventure-save-v2-slot-1.backup','cloudhaven.private-preview.world.v1.slot-1','cloudhaven.private-preview.world.v1.slot-1.backup','pokemon-adventure-save-v1']){
  const f=fixture();f.values.set(key,'original');await assert.rejects(f.load('src/modules/CloudSave/local.ts').restoreEmptyDevice(sample(),uid),/已有進度/);assert.equal(f.values.get(key),'original');assert.equal(f.opened(),0);
 }
});
test('device restore stops on wrong ownership, revoked session or mid-flight auth change',async()=>{
 for(const options of [{sessionStatus:'different-user'},{changeDuringAuth:true},{sessionStatus:'inactive'}]){const f=fixture(options);await assert.rejects(f.load('src/modules/CloudSave/local.ts').restoreEmptyDevice(sample(),uid));assert.equal(f.opened(),0);assert.equal(f.values.has('pokemon-adventure-save-v2-slot-1'),false);}
 const f=fixture();f.values.set(DEVICE_OWNER_KEY,'another-account');await assert.rejects(f.load('src/modules/CloudSave/local.ts').restoreEmptyDevice(sample(),uid),/歸屬/);assert.equal(f.opened(),0);
});
