import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import * as policy from '../src/modules/ParentAccess/policy.mjs';
import * as speakingPolicy from '../src/modules/ParentAccess/speakingPolicy.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(import.meta.url),ts=require('typescript');
const {NextRequest,NextResponse}=require('next/server');
const ORIGIN='https://parents.example';
const env={NODE_ENV:'production',CLOUD_ISLAND_SITE_URL:ORIGIN,SUPABASE_URL:'https://synthetic.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic_test_key_1234567890'};

function fixture(environment=env,{userId,rpc,gateStatus=200,speaking=false}={}){
 const calls=[],lookups=[];
 const response=gateStatus===200?NextResponse.next():new NextResponse(null,{status:gateStatus});
 response.headers.set('Cache-Control','private, no-store');
 response.headers.set('Referrer-Policy','no-referrer');
 response.cookies.set('synthetic-session','fixture-only',{httpOnly:true,secure:true,sameSite:'lax'});
 function load(relative){
  const filename=path.join(root,relative),module={exports:{}};
  const result=ts.transpileModule(fs.readFileSync(filename,'utf8'),{fileName:filename,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
  assert.equal((result.diagnostics??[]).filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
  function imported(name){
   if(name==='server-only')return{};
   if(name==='next/server')return{NextRequest,NextResponse};
   if(name.endsWith('policy.mjs'))return policy;
   if(name.endsWith('speakingPolicy.mjs'))return speakingPolicy;
   if(name==='@/modules/ParentAccess/requests')return{async authorizeParentRequest(request){calls.push(request);return{response,userId,verifiedClient:userId?{rpc:async(...args)=>{lookups.push(args);return rpc?rpc(...args):{data:{balance:0},error:null};}}:undefined};}};
   if(name==='@/modules/ParentAccess/speakingAccess')return{async speakingRequestContext(){return{allowed:speaking,finish:value=>value};}};
   if(name==='@/modules/Marketing/seo')return{SITE_INDEXING_ENABLED:false,isPrivateSeoPath:()=>true};
   if(name==='@/modules/Operations/coinMicrophone')return load('src/modules/Operations/coinMicrophone.ts');
   if(name==='./speakingCoins')return load('src/modules/Operations/speakingCoins.ts');
   if(name==='@/modules/ParentAccess/server')return{getParentAccess(){throw Error('Reuse the already verified game session');}};
   if(name==='./server')return{createParentServerClient(){throw Error('No provider calls in form policy tests');},getParentAccess(){throw Error('No real accounts in form policy tests');}};
   throw Error('Unexpected import: '+name);
  }
  vm.runInNewContext(result.outputText,{module,exports:module.exports,require:imported,process:{env:environment},URL,URLSearchParams,Headers,Request,Response,TextDecoder,Uint8Array,Map,Set},{filename});
  return module.exports;
 }
 return{load,response,calls,lookups};
}

test('native account and device forms keep same-origin POST metadata without removing other protections',async()=>{
 const pages=['/login','/signup','/forgot-password','/account','/parents/invite','/parents/reset-password','/parents/device','/play','/room','/labs/cloudhaven-link'];
 for(const page of pages)for(const method of ['GET','HEAD']){
  const f=fixture(),request=new NextRequest(ORIGIN+page,{method});
  const response=await f.load('src/proxy.ts').proxy(request);
  assert.equal(response,f.response);assert.deepEqual(f.calls,[request]);
  assert.equal(response.headers.get('Referrer-Policy'),'same-origin',page);
  assert.match(response.headers.get('Cache-Control'),/private.*no-store/);
  assert.match(response.headers.get('Set-Cookie'),/HttpOnly/);
  assert.match(response.headers.get('Set-Cookie'),/Secure/);
  assert.equal(response.headers.get('X-Robots-Tag'),'noindex, nofollow');
  assert.equal(response.headers.get('X-Frame-Options'),'SAMEORIGIN');
  assert.match(response.headers.get('Content-Security-Policy'),/frame-ancestors 'self'/);
  assert.match(response.headers.get('Permissions-Policy'),/microphone=\(\)/);
 }
});

test('with the pilot off, only the exact adult trial document can request a mic and it is never frameable',async()=>{
 for(const path of ['/parents/adult-speaking','/parents/adult-speaking/other','/play','/labs/cave-rescue','/island/']){
  const f=fixture(),r=await f.load('src/proxy.ts').proxy(new NextRequest(ORIGIN+path));
  assert.equal(r.headers.get('Permissions-Policy'),path==='/parents/adult-speaking'?'microphone=(self), camera=(), geolocation=()':'microphone=(), camera=(), geolocation=()');
  if(path==='/parents/adult-speaking')assert.equal(r.headers.get('X-Frame-Options'),'DENY');
 }
 assert.equal(policy.safeReturnPath('/parents/adult-speaking'),'/parents/adult-speaking');
 assert.equal(policy.safeReturnPath('/parents/adult-speaking/other'),'/play');
});

const pilot='12345678-1234-4234-8234-123456789012',other='22345678-1234-4234-8234-123456789012';
const pilotEnv={...env,SKYSPRIG_SPEAKING_COIN_ENABLED:'1',SKYSPRIG_SPEAKING_COIN_PILOT_USER_ID:pilot,
 SKYSPRIG_OPERATOR_ENABLED:'1',SKYSPRIG_OPERATOR_USER_ID:pilot,SKYSPRIG_SPEAKING_COIN_VOICE_ENABLED:'1',
 SPEAKING_ALLOWED_USER_IDS:other,OPENAI_API_KEY:'fixture-only',SKYSPRIG_SPEAKING_COIN_DATABASE_URL:'fixture-only'};

test('the verified adult pilot may use a mic only in the live mission documents and their starter iframe parent',async()=>{
 const pages=['/play','/play/sky-palace','/labs/cave-rescue?slot=1','/labs/companion-help?slot=1','/island/starter.html?slot=1'];
 for(const page of pages){
  const f=fixture(pilotEnv,{userId:pilot,speaking:true}),request=new NextRequest(ORIGIN+page,{headers:{'x-cloud-parent-id':other}});
  const r=await f.load('src/proxy.ts').proxy(request);
  assert.equal(r.headers.get('Permissions-Policy'),'microphone=(self), camera=(), geolocation=()',page);
  assert.match(r.headers.get('Cache-Control'),/private.*no-store/);
  assert.equal(r.headers.get('X-Frame-Options'),'SAMEORIGIN');
  assert.equal(f.lookups.length,1);assert.equal(f.lookups[0][0],'speaking_coin_status');assert.equal(f.lookups[0][1]?.p_mission,'wallet-overview');
 }
});

test('pilot permission fails closed for unsigned or wrong accounts, absent grants, previews, redirects and alternate hosts',async()=>{
 for(const scenario of [
  {userId:undefined},{userId:other},{gateStatus:303},{rpc:()=>({data:null,error:{code:'42501'}})},{rpc:()=>{throw Error('Unavailable');}},
  {flags:{SKYSPRIG_SPEAKING_COIN_VOICE_ENABLED:'0'}},{flags:{SKYSPRIG_OPERATOR_USER_ID:other}},{flags:{SKYSPRIG_SPEAKING_COIN_PILOT_USER_ID:other}},
  {flags:{SKYSPRIG_SPEAKING_COIN_DATABASE_URL:''}},{flags:{OPENAI_API_KEY:''}},
  {path:'/labs/companion-help?preview=1'},{path:'/labs/cave-rescue?slot=test'},{path:'/play?STRESS=1'},{path:'/play/sky-palace?tour=meadow'},
  {path:'/room'},{path:'/labs/mission-scene'},{path:'/island/'},{path:'/labs/cave-rescue/anything'},
  {headers:{Host:'alternate.example'}},{method:'POST'},
 ]){
  const f=fixture({...pilotEnv,...scenario.flags},{userId:Object.hasOwn(scenario,'userId')?scenario.userId:pilot,gateStatus:scenario.gateStatus,rpc:scenario.rpc});
  const r=await f.load('src/proxy.ts').proxy(new NextRequest(ORIGIN+(scenario.path??'/play'),{method:scenario.method??'GET',headers:{'x-cloud-parent-id':pilot,...scenario.headers}}));
  assert.equal(r.headers.get('Permissions-Policy'),'microphone=(), camera=(), geolocation=()');
  assert.equal(f.lookups.length,scenario.rpc?1:0);
 }
});

test('production hides old review documents without blocking the live game or checking a private session',async()=>{
 for(const page of ['/labs/hero-equipment','/labs/speaking-motion/','/labs/speech-preview','/labs/transaction-check/integration','/labs/%68ero-equipment']){
  const f=fixture(pilotEnv,{userId:pilot}),r=await f.load('src/proxy.ts').proxy(new NextRequest(ORIGIN+page));
  assert.equal(r.status,404,page);assert.equal(r.headers.get('Cache-Control'),'no-store');assert.equal(f.calls.length,0);
 }
 for(const [page,config] of [['/labs/hero-equipment',{NODE_ENV:'development'}],['/labs/speaking-questions',pilotEnv],['/labs/cave-rescue?slot=1',pilotEnv]]){
  const f=fixture(config,{userId:pilot}),r=await f.load('src/proxy.ts').proxy(new NextRequest(ORIGIN+page));
  assert.equal(r.status,200,page);
 }
});

test('email callbacks continue to suppress referrers containing one-use codes',async()=>{
 for(const page of ['/auth/confirm?flow=signup&code=synthetic-one-use-code','/auth/confirm?flow=recovery&code=synthetic-one-use-code','/auth/confirm/'])for(const method of ['GET','HEAD']){
  const f=fixture(),response=await f.load('src/proxy.ts').proxy(new NextRequest(ORIGIN+page,{method}));
  assert.equal(response.headers.get('Referrer-Policy'),'no-referrer');
  const privateResponse=f.load('src/modules/ParentAccess/requests.ts').privateParentResponse(new NextResponse(null,{status:303}));
  assert.equal(privateResponse.headers.get('Referrer-Policy'),'no-referrer');
 }
});

test('development without network mode does not acquire a new global policy',async()=>{
 const f=fixture({NODE_ENV:'development'}),response=await f.load('src/proxy.ts').proxy(new NextRequest(ORIGIN+'/signup'));
 assert.equal(response.headers.get('Referrer-Policy'),'no-referrer');
});

test('valid same-origin native form encoding passes the unchanged parser',async()=>{
 const f=fixture(),request=new Request(ORIGIN+'/parents/actions',{method:'POST',headers:{Origin:ORIGIN,'Content-Type':'application/x-www-form-urlencoded'},body:'action=diagnostic-invalid-action'});
 const form=await f.load('src/modules/ParentAccess/requests.ts').readParentForm(request,env);
 assert.equal(form.get('action'),'diagnostic-invalid-action');
});

test('missing, null, cross-site and lookalike Origins still fail closed even with a trusted Referer',async()=>{
 for(const origin of [undefined,'null','https://wrong.example','http://parents.example','https://parents.example.wrong.example',ORIGIN+':444']){
  const f=fixture(),headers={'Content-Type':'application/x-www-form-urlencoded',Referer:ORIGIN+'/signup','Sec-Fetch-Site':'same-origin'};
  if(origin!==undefined)headers.Origin=origin;
  const request=new Request(ORIGIN+'/parents/actions',{method:'POST',headers,body:'action=diagnostic-invalid-action'});
  await assert.rejects(f.load('src/modules/ParentAccess/requests.ts').readParentForm(request,env),error=>error.status===403);
 }
});

test('form encoding, duplicate fields and body limits remain enforced',async()=>{
 for(const [body,type,status]of [['{}','application/json',415],['action=login&action=signup','application/x-www-form-urlencoded',400],['x'.repeat(8193),'application/x-www-form-urlencoded',413]]){
  const f=fixture(),request=new Request(ORIGIN+'/parents/actions',{method:'POST',headers:{Origin:ORIGIN,'Content-Type':type},body});
  await assert.rejects(f.load('src/modules/ParentAccess/requests.ts').readParentForm(request,env),error=>error.status===status);
 }
});
