import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
// A staged test may use the caller's checked-out dependency runtime, never .env.
const fallbackRoot=process.cwd();
const sourceFile=relative=>fs.existsSync(path.join(root,relative))?path.join(root,relative):path.join(fallbackRoot,relative);
const require=createRequire(path.join(fs.existsSync(path.join(root,'node_modules'))?root:fallbackRoot,'package.json'));
const ts=require('typescript'),{NextRequest,NextResponse}=require('next/server');
const policy=await import(pathToFileURL(sourceFile('src/modules/ParentAccess/policy.mjs')).href);
const NICOLAS='11111111-2222-4333-8444-555555555555',GM='aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const ENV={NODE_ENV:'production',CLOUD_ISLAND_NETWORK_PREVIEW:'1',SUPABASE_URL:'https://synthetic-project.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic_test_key_1234567890',CLOUD_ISLAND_SITE_URL:'https://parents.example',GAME_ACCOUNT_NICOLAS_EMAIL:'synthetic-parent+player@example.test',GAME_ACCOUNT_GM_EMAIL:'synthetic-parent+test@example.test'};
const password='Synthetic-long-pass-12';
const routePath='src/app/parents/game-actions/route.ts';
function fixture(options={}){
 const env={...ENV,...options.env},calls=[],cache=new Map();
 const normalUser={id:NICOLAS,email:env.GAME_ACCOUNT_NICOLAS_EMAIL,email_confirmed_at:'2026-10-31T00:00:00.000Z'};
 const user=options.user===undefined?normalUser:options.user;
 const sdk=(url,key,settings)=>{
  calls.push(['create',url,key]);
  const reply=(name,args)=>{
   calls.push([name,args===undefined?undefined:JSON.parse(JSON.stringify(args))]);
   if(options.cookieOn===name)settings.cookies.setAll([{name:'sb-synthetic-auth-token.0',value:'synthetic-refreshed-cookie',options:{httpOnly:false,secure:false,path:'/unsafe',domain:'.example.test',sameSite:'none'}}]);
   if(options.throwOn===name)throw Error('synthetic provider failure with private details');
   return options.errors?.[name]?{data:{user:null},error:{message:'synthetic private provider error'}}:{data:{user},error:null};
  };
  return{
   auth:{
    getSession(){throw Error('Unverified session authorization forbidden');},
    getUser:async()=>reply('getUser'),
    signInWithPassword:async args=>reply('login',args),
    signUp:async args=>{
     settings.cookies.setAll([{name:'sb-synthetic-auth-token-code-verifier',value:'synthetic-pkce-verifier',options:{}}]);
     return reply('signup',args);
    },
    resetPasswordForEmail:async(email,args)=>{
     settings.cookies.setAll([{name:'sb-synthetic-auth-token-code-verifier',value:'synthetic-recovery-verifier',options:{}}]);
     return reply('recover',{email,...args});
    },
    signOut:async args=>{settings.cookies.setAll([{name:'sb-synthetic-auth-token',value:'',options:{maxAge:0}}]);return reply('logout',args);},
   },
   from(table){
    calls.push(['from',table]);const filters=[];
    return{select(columns){calls.push(['select',columns]);return{eq(key,value){filters.push([key,value]);return this;},async maybeSingle(){calls.push(['membership',filters]);if(options.throwOn==='membership')throw Error('synthetic membership unavailable');return{data:options.active?{user_id:options.membershipUser??user?.id,state:'active'}:null,error:options.membershipError?{message:'synthetic failure'}:null};}};} };
   },
   rpc(){throw Error('Named login must never grant membership or invoke an administrator RPC');},
  };
 };
 function load(relative){
  const filename=sourceFile(relative);
  if(cache.has(filename))return cache.get(filename).exports;
  const source=fs.readFileSync(filename,'utf8');
  const compiled=ts.transpileModule(source,{fileName:filename,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
  assert.equal((compiled.diagnostics??[]).filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
  const module={exports:{}};cache.set(filename,module);
  const imported=name=>{
   if(name==='server-only')return{};
   if(name==='next/server')return{NextRequest,NextResponse};
   if(name==='next/headers')return{cookies:async()=>({getAll:()=>[],set(){}})};
   if(name==='@supabase/ssr')return{createServerClient:sdk};
   if(name.endsWith('policy.mjs'))return policy;
   if(name.startsWith('@/'))return load('src/'+name.slice(2)+'.ts');
   if(name.startsWith('.')){
    const owner=relative.slice(0,relative.lastIndexOf('/'));
    return load(path.posix.normalize(owner+'/'+name+'.ts'));
   }
   throw Error('Unexpected import: '+name);
  };
  vm.runInNewContext(compiled.outputText,{module,exports:module.exports,require:imported,process:{env},URL,URLSearchParams,Headers,Request,Response,TextDecoder,Uint8Array,Map,Set,console:{log(){throw Error('Logging forbidden');},error(){throw Error('Logging forbidden');}},fetch(){throw Error('Network forbidden in offline tests');}},{filename});
  return module.exports;
 }
 const request=(pathname,settings={})=>new NextRequest('https://parents.example'+pathname,settings);
 const post=(fields,settings={})=>request('/parents/game-actions',{method:'POST',headers:{Origin:'https://parents.example','Content-Type':'application/x-www-form-urlencoded',...settings.headers},body:settings.body??new URLSearchParams(fields).toString()});
 return{env,calls,user,load,request,post};
}
const location=response=>new URL(response.headers.get('location'));
const names=f=>f.calls.map(call=>call[0]);
function privateHeaders(response){assert.match(response.headers.get('cache-control'),/private.*no-store/);assert.equal(response.headers.get('referrer-policy'),'no-referrer');}
function noDisclosure(response){const text=JSON.stringify([...response.headers]);for(const value of [ENV.GAME_ACCOUNT_NICOLAS_EMAIL,ENV.GAME_ACCOUNT_GM_EMAIL,password,'synthetic private provider error','private details'])assert.ok(!text.includes(value));assert.ok(!/[?&]username=|[?&]password=|[?&]email=/i.test(text));privateHeaders(response);}

test('fixed game bindings expose readiness only and preserve distinct guardian-controlled addresses',()=>{
 const f=fixture(),accounts=f.load('src/modules/ParentAccess/gameAccounts.ts');
 assert.deepEqual(JSON.parse(JSON.stringify(accounts.gameAccountConfig())),{configured:true,status:'ready'});
 assert.deepEqual(JSON.parse(JSON.stringify(accounts.resolveGameAccount('nicolas'))),{username:'nicolas',displayName:'nicolas',email:ENV.GAME_ACCOUNT_NICOLAS_EMAIL});
 assert.deepEqual(JSON.parse(JSON.stringify(accounts.resolveGameAccount(' GM '))),{username:'gm',displayName:'GM',email:ENV.GAME_ACCOUNT_GM_EMAIL});
 const source=fs.readFileSync(sourceFile('src/modules/ParentAccess/gameAccounts.ts'),'utf8');assert.match(source,/import 'server-only'/);assert.doesNotMatch(source.replace(/\/\*[\s\S]*?\*\//g,''),/user_metadata|app_metadata|password|service_role|admin\./i);
});

test('missing, invalid or duplicate guardian addresses disable both fixed names without SDK creation',async()=>{
 for(const env of [{GAME_ACCOUNT_GM_EMAIL:undefined},{GAME_ACCOUNT_NICOLAS_EMAIL:''},{GAME_ACCOUNT_GM_EMAIL:ENV.GAME_ACCOUNT_NICOLAS_EMAIL.toUpperCase()},{GAME_ACCOUNT_NICOLAS_EMAIL:'not-an-email'},{GAME_ACCOUNT_NICOLAS_EMAIL:'unsafe\r\n@example.test'},{GAME_ACCOUNT_NICOLAS_EMAIL:'name@example.test,other@example.test'},{GAME_ACCOUNT_NICOLAS_EMAIL:'<name@example.test>'},{GAME_ACCOUNT_NICOLAS_EMAIL:'name@localhost'},{GAME_ACCOUNT_NICOLAS_EMAIL:'a'.repeat(65)+'@example.test'}]){
  const f=fixture({env}),accounts=f.load('src/modules/ParentAccess/gameAccounts.ts');
  assert.equal(accounts.gameAccountConfig().configured,false);assert.equal(accounts.resolveGameAccount('nicolas'),null);assert.equal(accounts.resolveGameAccount('GM'),null);
  const response=await f.load(routePath).POST(f.post({action:'login',username:'nicolas',password}));assert.equal(location(response).pathname,'/parents/game-login');assert.equal(location(response).searchParams.get('error'),'not_configured');assert.deepEqual(f.calls,[]);noDisclosure(response);
 }
});

test('unknown or non-ASCII names never resolve to arbitrary emails or create a provider client',async()=>{
 for(const username of ['',null,{},'admin','nicolas@example.test','nicolas\n','ＮＩＣＯＬＡＳ','gm\u0000','x'.repeat(33)]){
  const f=fixture(),accounts=f.load('src/modules/ParentAccess/gameAccounts.ts');assert.equal(accounts.resolveGameAccount(username),null);
  const response=await f.load(routePath).POST(f.post({action:'login',username:typeof username==='string'?username:'',password}));assert.equal(location(response).searchParams.get('error'),'login_failed');assert.deepEqual(f.calls,[]);noDisclosure(response);
 }
});

test('named action endpoint bypasses Proxy provider refresh until POST CSRF and input validation',async()=>{
 const f=fixture({active:true});
 const result=await f.load('src/modules/ParentAccess/requests.ts').authorizeParentRequest(f.request('/parents/game-actions',{method:'POST',headers:{'x-cloud-parent-id':NICOLAS}}),f.env);
 assert.equal(result.userId,undefined);assert.equal(result.response.status,200);assert.equal(result.response.headers.get('x-middleware-request-x-cloud-parent-id'),null);assert.deepEqual(f.calls,[]);
});

test('CSRF, duplicate fields, unknown fields and email overrides are rejected before any SDK use',async()=>{
 const cases=[{headers:{Origin:'https://wrong.example'},status:403},{headers:{Origin:''},status:403},{headers:{'Content-Type':'application/json'},status:415},{body:'action=login&username=nicolas&username=gm&password='+password,status:400},{body:'action=login&username=nicolas&password='+password+'&email=override%40example.test',status:400},{body:'action=login&username=nicolas&password='+password+'&role=admin',status:400},{body:'action=login&action=recover',status:400},{body:'x='+'.'.repeat(8192),headers:{'Content-Length':'1'},status:413}];
 for(const {status,...settings} of cases){const f=fixture(),response=await f.load(routePath).POST(f.post({action:'login',username:'nicolas',password},settings));assert.equal(response.status,status);assert.deepEqual(f.calls,[]);assert.deepEqual(await response.json(),{error:'request_rejected'});privateHeaders(response);}
});

test('nicolas and GM use independent Supabase password identities with no administrator grant',async()=>{
 for(const [username,email,id]of [['nicolas',ENV.GAME_ACCOUNT_NICOLAS_EMAIL,NICOLAS],['GM',ENV.GAME_ACCOUNT_GM_EMAIL,GM]]){
  const f=fixture({active:true,user:{id,email,email_confirmed_at:'2026-10-31T00:00:00.000Z'}}),response=await f.load(routePath).POST(f.post({action:'login',username,password,next:'/island/?slot=1'}));
  assert.equal(location(response).pathname,'/island/');assert.equal(location(response).search,'?slot=1');
  assert.deepEqual(f.calls.find(call=>call[0]==='login')[1],{email,password});assert.ok(names(f).includes('getUser'));assert.ok(names(f).includes('membership'));assert.ok(!names(f).includes('logout'));
  assert.deepEqual(JSON.parse(JSON.stringify(f.calls.find(call=>call[0]==='membership')[1])),[['user_id',id],['state','active']]);noDisclosure(response);
 }
});

test('confirmed named accounts still require invitation membership and reject another user membership row',async()=>{
 for(const options of [{active:false},{active:true,membershipUser:GM}]){
  const f=fixture(options),response=await f.load(routePath).POST(f.post({action:'login',username:'nicolas',password}));assert.equal(location(response).pathname,'/parents/invite');noDisclosure(response);
 }
});

test('unconfirmed, anonymous, absent and wrong-email sessions never borrow a prior identity',async()=>{
 for(const user of [null,{id:NICOLAS,email:ENV.GAME_ACCOUNT_NICOLAS_EMAIL,email_confirmed_at:null},{id:NICOLAS,email:ENV.GAME_ACCOUNT_NICOLAS_EMAIL,email_confirmed_at:'confirmed',is_anonymous:true},{id:GM,email:ENV.GAME_ACCOUNT_GM_EMAIL,email_confirmed_at:'confirmed'}]){
  const f=fixture({active:true,user}),response=await f.load(routePath).POST(f.post({action:'login',username:'nicolas',password}));
  assert.equal(location(response).pathname,'/parents/game-login');assert.equal(location(response).searchParams.get('error'),'login_failed');assert.ok(names(f).includes('logout'));assert.deepEqual(f.calls.find(call=>call[0]==='logout')[1],{scope:'local'});noDisclosure(response);
 }
});

test('provider and membership failures remain closed and preserve refreshed host-only HttpOnly cookies',async()=>{
 for(const options of [{errors:{login:true}},{throwOn:'login'},{throwOn:'getUser'},{membershipError:true},{throwOn:'membership'}]){
  const f=fixture({active:true,cookieOn:'login',...options}),response=await f.load(routePath).POST(f.post({action:'login',username:'nicolas',password}));assert.equal(location(response).pathname,'/parents/game-login');
  const cookie=response.headers.get('set-cookie');assert.match(cookie,/HttpOnly/);assert.match(cookie,/Secure/);assert.match(cookie,/SameSite=lax/i);assert.doesNotMatch(cookie,/Domain=|unsafe/);noDisclosure(response);
 }
});

test('signup requires a long password and explicit parent acknowledgment before provider creation',async()=>{
 for(const fields of [{action:'signup',username:'nicolas',password},{action:'signup',username:'nicolas',password:'12345678',consent:'on'},{action:'signup',username:'nicolas',password:'x'.repeat(129),consent:'on'}]){
  const f=fixture(),response=await f.load(routePath).POST(f.post(fields));assert.equal(location(response).pathname,'/parents/game-signup');assert.deepEqual(f.calls,[]);noDisclosure(response);
 }
});

test('both named signups retain the default fixed PKCE callback without setting metadata or bypassing verification',async()=>{
 for(const [username,email]of [['nicolas',ENV.GAME_ACCOUNT_NICOLAS_EMAIL],['GM',ENV.GAME_ACCOUNT_GM_EMAIL]])for(const scenario of [{},{errors:{signup:true}},{throwOn:'signup'}]){
  const f=fixture(scenario),response=await f.load(routePath).POST(f.post({action:'signup',username,password,consent:'on'}));assert.equal(location(response).pathname,'/parents/check-email');assert.equal(location(response).searchParams.get('status'),'check_email');
  assert.deepEqual(f.calls.find(call=>call[0]==='signup')[1],{email,password,options:{emailRedirectTo:'https://parents.example/auth/confirm?flow=signup'}});
  assert.match(response.headers.get('set-cookie'),/code-verifier=.*HttpOnly/);assert.ok(!names(f).includes('getUser'));assert.ok(!names(f).includes('membership'));noDisclosure(response);
 }
});

test('known and unknown recovery names have a neutral result even when the provider throws',async()=>{
 for(const username of ['nicolas','GM','unknown'])for(const scenario of [{},{errors:{recover:true}},{throwOn:'recover'}]){
  const f=fixture(scenario),response=await f.load(routePath).POST(f.post({action:'recover',username}));assert.equal(location(response).pathname,'/parents/check-email');assert.equal(location(response).searchParams.get('status'),'check_email');
  if(username==='unknown')assert.deepEqual(f.calls,[]);else{
   assert.deepEqual(f.calls.find(call=>call[0]==='recover')[1],{email:username==='GM'?ENV.GAME_ACCOUNT_GM_EMAIL:ENV.GAME_ACCOUNT_NICOLAS_EMAIL,redirectTo:'https://parents.example/auth/confirm?flow=recovery'});
   assert.match(response.headers.get('set-cookie'),/code-verifier=.*HttpOnly/);
  }
  noDisclosure(response);
 }
});

test('return paths remain confined to the game and passwords are passed unchanged',async()=>{
 const secret='  Synthetic-password-with-spaces  ';
 for(const next of ['https://wrong.example','//wrong.example','/parents/game-login','/%2fwrong.example','/labs/ok?slot=1']){
  const f=fixture({active:true}),response=await f.load(routePath).POST(f.post({action:'login',username:' nIcOlAs ',password:secret,next}));
  assert.equal(f.calls.find(call=>call[0]==='login')[1].password,secret);assert.equal(location(response).origin,'https://parents.example');assert.equal(location(response).pathname,next.startsWith('/labs/')?'/labs/ok':'/');noDisclosure(response);
 }
});
