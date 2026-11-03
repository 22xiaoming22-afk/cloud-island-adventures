import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {createRequire} from 'node:module';
import * as policy from '../src/modules/ParentAccess/policy.mjs';
const require=createRequire(import.meta.url),ts=require('typescript'),{NextRequest,NextResponse}=require('next/server');
const root=new URL('../',import.meta.url).pathname,uid='11111111-2222-4333-8444-555555555555';
function fixture(options={}){
 const env={NODE_ENV:'production',CLOUD_ISLAND_NETWORK_PREVIEW:'1',CLOUD_ISLAND_SITE_URL:'https://synthetic.example',SUPABASE_URL:'https://synthetic-project.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic_1234567890',SKYSPRIG_SERVER_PROGRESS:options.disabled?'0':'1'};
 const calls=[],cache=new Map();
 const finish=response=>{response.headers.set('Cache-Control','private, no-store');response.headers.set('Set-Cookie','synthetic-refreshed-session=1; HttpOnly; Secure; SameSite=Lax');return response;};
 const client={rpc:async(name,args)=>{calls.push({name,args});if(options.throwRpc)throw Error('private provider details');return{data:options.data??{ok:true,revision:2,state:{}},error:options.error??null};}};
 function load(relative){
  if(cache.has(relative))return cache.get(relative);
  const filename=path.join(root,relative),module={exports:{}};
  const code=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const imported=name=>{
   if(name==='server-only')return{};if(name==='next/server')return{NextRequest,NextResponse};
   if(name.endsWith('/ParentAccess/server'))return{getParentAccess:async()=>({active:options.active!==false,userId:options.signedOut?null:uid})};
   if(name.endsWith('/ParentAccess/requests'))return{privateParentResponse:finish,parentRequestContext:async()=>({client,finish})};
   if(name.endsWith('/policy.mjs'))return policy;
   if(name==='./constants')return load('src/modules/CloudSave/constants.ts');
   if(name.startsWith('@/'))return load('src/'+name.slice(2)+'.ts');
   throw Error('Unexpected dependency '+name);
  };
  vm.runInNewContext(code,{module,exports:module.exports,require:imported,process:{env},URL,Headers,Request,Response,TextDecoder,Uint8Array,Set,fetch(){throw Error('Network forbidden');}},{filename});cache.set(relative,module.exports);return module.exports;
 }
 const body={accountId:uid,slot:1,revision:1,requestId:'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',command:{type:'purchase',kind:'avatar',itemId:'cloud-robes'}};
 const request=(value=body,headers={})=>new NextRequest('https://synthetic.example/api/game-progress',{method:'POST',headers:{Origin:'https://synthetic.example','Content-Type':'application/json',...headers},body:typeof value==='string'?value:JSON.stringify(value)});
 return {body,calls,post:(value,headers)=>load('src/app/api/game-progress/route.ts').POST(request(value,headers)),get:query=>load('src/app/api/game-progress/route.ts').GET(new NextRequest('https://synthetic.example/api/game-progress'+query))};
}
test('game progression API is off by default and requires verified active access',async()=>{
 for(const options of [{active:false},{signedOut:true},{disabled:true}]){
  const f=fixture(options),response=await f.post();assert.equal(response.status,403);assert.equal(f.calls.length,0);assert.match(response.headers.get('cache-control'),/no-store/);
 }
 const f=fixture({disabled:true}),response=await f.get('?slot=1');assert.equal((await response.json()).data.enabled,false);assert.equal(f.calls.length,0);
});
test('write API rejects cross-origin, wrong content type, malformed or oversized bodies before RPC',async()=>{
 for(const [body,headers,status]of [[undefined,{Origin:'https://attacker.example'},403],[undefined,{'Content-Type':'text/plain'},415],['{',{},400],['[]',{},400],['x'.repeat(8193),{'Content-Length':'1'},413],[undefined,{'Content-Length':'9000'},413]]){
  const f=fixture(),r=await f.post(body,headers);assert.equal(r.status,status);assert.equal(f.calls.length,0);
 }
});
test('account id is only a stale-session guard; no caller-selected owner is sent to the database',async()=>{
 const f=fixture();assert.equal((await f.post({...f.body,accountId:'another'})).status,409);
 for(const delta of [{slot:'1'},{slot:2},{slot:3},{slot:4},{slot:'test'},{revision:-1},{revision:2147483647},{requestId:'bad'},{command:[]},{userId:'forged'},{state:{coins:99999}}])assert.equal((await f.post({...f.body,...delta})).status,400);
 assert.equal(f.calls.length,0);const response=await f.post();assert.equal(response.status,200);assert.equal((await response.json()).accountId,uid);
 assert.equal(f.calls[0].name,'command_online_progress');assert.deepEqual(Object.keys(f.calls[0].args).sort(),['target_slot','expected_revision','operation_id','intent'].sort());
 assert.match(response.headers.get('set-cookie'),/HttpOnly/);
});
test('read API cannot select another user or ambiguous save slot',async()=>{
 for(const query of ['', '?slot=1&slot=2','?slot=0','?slot=2','?slot=3','?slot=1&accountId=other','?slot=test']){const f=fixture();assert.equal((await f.get(query)).status,400);assert.equal(f.calls.length,0);}
 const f=fixture();assert.equal((await f.get('?slot=1')).status,200);assert.equal(f.calls[0].name,'read_online_progress');assert.equal(f.calls[0].args.target_slot,1);
});
test('conflicts and server rejections remain actionable without exposing provider messages',async()=>{
 for(const [options,status,reason]of [[{data:{ok:false,reason:'conflict'}},409,'conflict'],[{data:{ok:false,reason:'rate_limited'}},429,'rate_limited'],[{data:{ok:false,reason:'reward_not_issued'}},422,'reward_not_issued'],[{data:{ok:false,reason:'private provider detail'}},503,'unavailable'],[{error:{code:'42501',message:'private provider detail'}},403,'unavailable'],[{throwRpc:true},503,'request_rejected']]){
  const f=fixture(options),response=await f.post();assert.equal(response.status,status);const value=await response.json();assert.equal(value.error,reason);assert.doesNotMatch(JSON.stringify(value),/provider|detail/);
 }
});
