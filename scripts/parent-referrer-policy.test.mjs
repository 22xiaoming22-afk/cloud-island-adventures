import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import * as policy from '../src/modules/ParentAccess/policy.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(import.meta.url),ts=require('typescript');
const {NextRequest,NextResponse}=require('next/server');
const ORIGIN='https://parents.example';
const env={NODE_ENV:'production',CLOUD_ISLAND_SITE_URL:ORIGIN,SUPABASE_URL:'https://synthetic.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic_test_key_1234567890'};

function fixture(environment=env){
 const calls=[];
 const response=NextResponse.next();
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
   if(name==='@/modules/ParentAccess/requests')return{async authorizeParentRequest(request){calls.push(request);return{response};}};
   if(name==='@/modules/ParentAccess/speakingAccess')return{async speakingRequestContext(){return{allowed:false,finish:value=>value};}};
   if(name==='@/modules/Marketing/seo')return{SITE_INDEXING_ENABLED:false,isPrivateSeoPath:()=>true};
   if(name==='./server')return{createParentServerClient(){throw Error('No provider calls in form policy tests');},getParentAccess(){throw Error('No real accounts in form policy tests');}};
   throw Error('Unexpected import: '+name);
  }
  vm.runInNewContext(result.outputText,{module,exports:module.exports,require:imported,process:{env:environment},URL,URLSearchParams,Headers,Request,Response,TextDecoder,Uint8Array,Map,Set},{filename});
  return module.exports;
 }
 return{load,response,calls};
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

test('only the exact adult trial document can request a mic, and is never frameable',async()=>{
 for(const path of ['/parents/adult-speaking','/parents/adult-speaking/other','/play','/labs/cave-rescue','/island/']){
  const f=fixture(),r=await f.load('src/proxy.ts').proxy(new NextRequest(ORIGIN+path));
  assert.equal(r.headers.get('Permissions-Policy'),path==='/parents/adult-speaking'?'microphone=(self), camera=(), geolocation=()':'microphone=(), camera=(), geolocation=()');
  if(path==='/parents/adult-speaking')assert.equal(r.headers.get('X-Frame-Options'),'DENY');
 }
 assert.equal(policy.safeReturnPath('/parents/adult-speaking'),'/parents/adult-speaking');
 assert.equal(policy.safeReturnPath('/parents/adult-speaking/other'),'/play');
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
