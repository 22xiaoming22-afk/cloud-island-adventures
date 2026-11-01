import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';

// Works both from scripts/ and as an isolated draft run from the project cwd.
const adjacentRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const root=fs.existsSync(path.join(adjacentRoot,'src/modules/ParentAccess/policy.mjs'))?adjacentRoot:process.cwd();
const dependencyRoot=fs.existsSync(path.join(root,'node_modules'))?root:process.cwd();
const require=createRequire(path.join(dependencyRoot,'package.json'));
const ts=require('typescript'),{NextRequest,NextResponse}=require('next/server');
const policy=await import(pathToFileURL(path.join(root,'src/modules/ParentAccess/policy.mjs')).href);
const routePath='src/app/parents/game-actions/route.ts';
const envBase={
 NODE_ENV:'production',CLOUD_ISLAND_NETWORK_PREVIEW:'1',
 SUPABASE_URL:'https://synthetic-project.supabase.co',
 SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic_test_key_1234567890',
 CLOUD_ISLAND_SITE_URL:'https://parents.example',
 // Stale bindings must not silently restore a retired public endpoint.
 GAME_ACCOUNT_NICOLAS_EMAIL:'synthetic-parent+player@example.test',
 GAME_ACCOUNT_GM_EMAIL:'synthetic-parent+test@example.test',
};

function fixture(extraEnv={}){
 const env={...envBase,...extraEnv},calls=[],cache=new Map();
 function resolve(name,owner){
  const base=name.startsWith('@/')?path.join(root,'src',name.slice(2)):path.resolve(path.dirname(owner),name);
  for(const candidate of [base,base+'.ts',base+'.tsx'])if(fs.existsSync(candidate))return candidate;
  throw Error('Unexpected or retired source import: '+name);
 }
 function load(relative){
  const filename=path.isAbsolute(relative)?relative:path.join(root,relative);
  if(cache.has(filename))return cache.get(filename).exports;
  const source=fs.readFileSync(filename,'utf8');
  const compiled=ts.transpileModule(source,{fileName:filename,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}});
  assert.deepEqual((compiled.diagnostics??[]).filter(d=>d.category===ts.DiagnosticCategory.Error),[],relative);
  const module={exports:{}};cache.set(filename,module);
  function imported(name){
   if(name==='server-only')return{};
   if(name==='next/server')return{NextRequest,NextResponse};
   if(name==='next/headers')return{cookies:async()=>{calls.push('cookies');return{getAll:()=>[],set(){calls.push('cookie-write');}};}};
   if(name==='next/navigation')return{redirect(destination){const error=Error('Synthetic Next redirect');error.destination=destination;throw error;}};
   if(name==='@supabase/ssr')return{createServerClient(){calls.push('provider-created');throw Error('Provider forbidden for retired endpoints');}};
   if(name==='react/jsx-runtime')return require('react/jsx-runtime');
   if(name==='react')return require('react');
   if(name.endsWith('.module.css'))return{};
   if(name.endsWith('/ParentAuthSignal')||name==='./ParentAuthSignal')return{ParentAuthSignal:()=>null};
   if(name.endsWith('policy.mjs'))return policy;
   if(name.startsWith('@/')||name.startsWith('.'))return load(resolve(name,filename));
   throw Error('Unexpected test import: '+name);
  }
  vm.runInNewContext(compiled.outputText,{module,exports:module.exports,require:imported,process:{env},URL,URLSearchParams,Headers,Request,Response,TextDecoder,Uint8Array,Map,Set,console:{log(){throw Error('Auth logging forbidden');},error(){throw Error('Auth logging forbidden');}},fetch(){calls.push('network');throw Error('Network forbidden in offline regression');}},{filename});
  return module.exports;
 }
 function request(pathname,method='GET',body='',headers={}){
  const request=new NextRequest('https://parents.example'+pathname,{method,headers,...(method==='POST'?{body}:{} )});
  // The retired endpoint must return before parsing or streaming credentials.
  for(const name of ['text','json','formData','arrayBuffer'])Object.defineProperty(request,name,{value(){calls.push('body-read');throw Error('Retired endpoint read request credentials');}});
  Object.defineProperty(request,'body',{get(){calls.push('body-read');throw Error('Retired endpoint streamed request credentials');}});
  return request;
 }
 return{env,calls,load,request};
}

function privateHeaders(response){
 assert.match(response.headers.get('cache-control'),/private.*no-store/);
 assert.equal(response.headers.get('referrer-policy'),'no-referrer');
 assert.match(response.headers.get('vary'),/Cookie/i);
 assert.equal(response.headers.get('set-cookie'),null);
 assert.equal(response.headers.get('location'),null);
}

test('retired family action endpoint is gone in production, network preview and local development',async()=>{
 for(const env of [{},{NODE_ENV:'development',CLOUD_ISLAND_NETWORK_PREVIEW:'1'},{NODE_ENV:'development',CLOUD_ISLAND_NETWORK_PREVIEW:undefined},{SUPABASE_URL:undefined,SUPABASE_PUBLISHABLE_KEY:undefined}]){
  for(const method of ['GET','HEAD','POST']){
   const f=fixture(env),handler=f.load(routePath)[method];
   assert.equal(typeof handler,'function',method+' must fail closed explicitly');
   const response=await handler(f.request('/parents/game-actions',method,'action=login&username=retired-player&password=Synthetic-long-pass-12',{Origin:'https://parents.example','Content-Type':'application/x-www-form-urlencoded'}));
   assert.equal(response.status,410);privateHeaders(response);assert.deepEqual(f.calls,[]);
   if(method==='HEAD')assert.equal(await response.text(),'');
  }
 }
});

test('retired actions never parse credentials or call Auth, even with stale bindings and hostile payloads',async()=>{
 const payloads=[
  'action=login&username=nicolas&password=Synthetic-long-pass-12',
  'action=login&username=GM&role=admin&password=Synthetic-long-pass-12',
  'action=signup&username=another-player&consent=on&password=Synthetic-long-pass-12',
  'action=recover&username=GM',
  'action=login&username=one&username=two&email=synthetic-override%40example.test',
  'action=logout',
  '{"action":"login","username":"nicolas"}',
  'x='+'.'.repeat(16384),
 ];
 for(const body of payloads)for(const origin of ['https://parents.example','https://wrong.example','']){
  const f=fixture(),response=await f.load(routePath).POST(f.request('/parents/game-actions','POST',body,{Origin:origin,'Content-Type':'application/json',Cookie:'sb-synthetic-auth-token=synthetic-session'}));
  assert.equal(response.status,410);privateHeaders(response);assert.deepEqual(f.calls,[]);
  const outward=JSON.stringify([...response.headers])+await response.text();
  assert.doesNotMatch(outward,/nicolas|\bGM\b|synthetic-parent|Synthetic-long-pass|synthetic-session|provider/i);
 }
});

test('Proxy strips spoofed identity and skips Auth refresh for retired pages and endpoint',async()=>{
 for(const route of ['game-login','game-signup','game-recover','game-actions'])for(const suffix of ['','/']){
  const f=fixture(),request=f.request('/parents/'+route+suffix,'GET','',{'x-cloud-parent-id':'11111111-2222-4333-8444-555555555555',Cookie:'sb-synthetic-auth-token=synthetic-session'});
  const result=await f.load('src/modules/ParentAccess/requests.ts').authorizeParentRequest(request,f.env);
  assert.equal(result.response.status,200);assert.equal(result.userId,undefined);
  assert.equal(result.response.headers.get('x-middleware-request-x-cloud-parent-id'),null);
  assert.deepEqual(f.calls,[]);assert.equal(result.response.headers.get('set-cookie'),null);
 }
});

test('legacy page aliases redirect to generic account pages with only a safe next parameter',async()=>{
 const routes=[['game-login','/login'],['game-signup','/signup'],['game-recover','/forgot-password']];
 const values=[undefined,'/','/play','/room','/account','/island/?slot=1','/labs/cloudhaven-link','https://wrong.example/steal','//wrong.example','/parents/game-login','/%2fwrong.example',['/room','/account']];
 for(const [legacy,destination]of routes)for(const next of values){
  const f=fixture(),page=f.load('src/app/parents/'+legacy+'/page.tsx').default;
  let target;
  try{await page({searchParams:Promise.resolve({next,username:'nicolas',email:'synthetic-parent@example.test',password:'Synthetic-long-pass-12',error:'GM'})});}
  catch(error){target=error.destination;}
  assert.equal(typeof target,'string','legacy alias must redirect rather than render a named form');
  const url=new URL(target,'https://parents.example');
  assert.equal(url.origin,'https://parents.example');assert.equal(url.pathname,destination);
  assert.equal(url.searchParams.get('next')??'/play',policy.safeReturnPath(next));
  assert.ok([...url.searchParams.keys()].every(key=>key==='next'));
  assert.ok(url.searchParams.getAll('next').length<=1);
  assert.deepEqual(f.calls,[]);assert.doesNotMatch(target,/nicolas|\bGM\b|synthetic-parent|Synthetic-long-pass/);
 }
});

test('retired fixed bindings and UI helpers cannot be reintroduced through the environment template',()=>{
 for(const relative of ['src/modules/ParentAccess/gameAccounts.ts','src/modules/ParentAccess/GameAccountForm.tsx'])assert.equal(fs.existsSync(path.join(root,relative)),false,relative);
 const template=fs.readFileSync(path.join(root,'.env.example'),'utf8');
 assert.doesNotMatch(template,/GAME_ACCOUNT_(?:NICOLAS|GM)_EMAIL/);
});
