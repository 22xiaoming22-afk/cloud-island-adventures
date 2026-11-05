import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {timingSafeEqual} from 'node:crypto';
const require=createRequire(import.meta.url),ts=require('typescript'),{NextRequest,NextResponse}=require('next/server');
const account='11111111-2222-4333-8444-555555555555',session='22222222-3333-4444-8555-666666666666',secret='a'.repeat(64);
const source=ts.transpileModule(fs.readFileSync(new URL('../src/app/api/game-world/live-auth/route.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
function fixture(options={}){
 let accesses=0,claimsRead=0;
 const env={SKYSPRIG_WORLD_LIVE:'1',SKYSPRIG_SERVER_PROGRESS:'1',SKYSPRIG_SERVER_WORLD:'1',SKYSPRIG_LIVE_BRIDGE_SECRET:secret,...options.env};
 const finish=response=>{response.headers.set('Cache-Control','private, no-store');return response;};
 const client={auth:{getClaims:async()=>{claimsRead++;if(options.throw)throw Error('private auth details');return {data:{claims:{sub:account,session_id:session,exp:9999999999,...options.claims}},error:options.error};}}};
 const module={exports:{}};
 const imported=name=>{
  if(name==='node:crypto')return {timingSafeEqual};
  if(name==='next/server')return {NextRequest,NextResponse};
  if(name.endsWith('/ParentAccess/requests'))return {privateParentResponse:finish,parentRequestContext:async()=>({client:options.noClient?null:client,finish:response=>{finish(response);response.headers.set('Set-Cookie','synthetic-session=refreshed; HttpOnly; Secure');return response;}})};
  if(name.endsWith('/ParentAccess/server'))return {getParentAccess:async()=>{accesses++;return {active:options.active!==false,userId:options.signedOut?null:account};}};
  throw Error('Unexpected dependency');
 };
 vm.runInNewContext(source,{module,exports:module.exports,require:imported,process:{env},Buffer},{filename:'live-auth-route.ts'});
 return {run:(header=secret,query='')=>module.exports.GET(new NextRequest('https://synthetic.example/api/game-world/live-auth'+query,{headers:header===null?{}:{'x-skysprig-live-bridge':header}})),calls:()=>({accesses,claimsRead})};
}
test('live auth rejects public calls, malformed bridge secrets and query identity before reading auth',async()=>{
 for(const [header,query] of [[null,''],['bad',''],['b'.repeat(64),''],[secret,'?accountId=other'],['z'.repeat(64),'']]){
  const f=fixture(),r=await f.run(header,query);assert.equal(r.status,403);assert.deepEqual(f.calls(),{accesses:0,claimsRead:0});assert.match(r.headers.get('cache-control'),/no-store/);
 }
 for(const key of ['SKYSPRIG_WORLD_LIVE','SKYSPRIG_SERVER_PROGRESS','SKYSPRIG_SERVER_WORLD','SKYSPRIG_LIVE_BRIDGE_SECRET']){const f=fixture({env:{[key]:'0'}});assert.equal((await f.run()).status,403);assert.equal(f.calls().accesses,0);}
});
test('live auth requires active access and verified JWT subject/session, never editable metadata',async()=>{
 for(const options of [{active:false},{signedOut:true},{noClient:true},{error:{}},{claims:{sub:'other',user_metadata:{sub:account}}},{claims:{session_id:null}},{claims:{exp:'later'}},{throw:true}]){
  const r=await fixture(options).run();assert.equal(r.status,403);assert.deepEqual(await r.json(),{error:'access_required'});
 }
});
test('live auth forwards only verified scope and refreshed HttpOnly cookies without exposing tokens',async()=>{
 const f=fixture(),r=await f.run();assert.equal(r.status,200);assert.deepEqual(await r.json(),{accountId:account,sessionId:session,expiresAt:9999999999000});assert.match(r.headers.get('set-cookie'),/HttpOnly/);assert.match(r.headers.get('cache-control'),/no-store/);assert.deepEqual(f.calls(),{accesses:1,claimsRead:1});
});
