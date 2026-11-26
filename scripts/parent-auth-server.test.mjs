import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import * as policy from '../src/modules/ParentAccess/policy.mjs';
import * as usernames from '../src/modules/ParentAccess/username-policy.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(import.meta.url),ts=require('typescript');
const {NextRequest,NextResponse}=require('next/server');
const UID='11111111-2222-4333-8444-555555555555';
const OTHER='aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const ENV={NODE_ENV:'production',CLOUD_ISLAND_NETWORK_PREVIEW:'1',SUPABASE_URL:'https://synthetic-project.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic_test_key_1234567890',CLOUD_ISLAND_SITE_URL:'https://parents.example'};
const user={id:UID,email:'synthetic-parent@example.test',email_confirmed_at:'2026-10-31T00:00:00.000Z'};
const formHeaders={Origin:'https://parents.example','Content-Type':'application/x-www-form-urlencoded'};
const password='Synthetic-long-pass-12';
const code='12345678-1234-4321-8765-123456789abc',invite='b'.repeat(32);
function fixture(options={}){
 const env={...ENV,...options.env},calls=[],cache=new Map(),cookieWrites=[];
 let member=options.active??false;
 const renderJar={getAll:()=>[],set:(...args)=>cookieWrites.push(args)};
 const scenario={user:options.user===undefined?user:options.user,...options};
 const sdk=(url,key,settings)=>{
   calls.push(['create',url,key]);
   if(scenario.realSDK)return require('@supabase/ssr').createServerClient(url,key,{...settings,global:{fetch:async()=>{calls.push(['forbidden-network']);throw Error('Provider calls forbidden in offline test');}}});
   const response=async(name,args)=>{calls.push([name,args]);if(scenario.throwOn===name)throw Error('synthetic provider failure with secret details');return scenario.errors?.[name]?{data:{user:null},error:{message:'raw provider detail must not escape'}}:{data:{user:scenario.user},error:null};};
   return{
     auth:{
       getSession(){throw Error('Never authorize with getSession');},
       async getUser(){
         if(scenario.refresh)settings.cookies.setAll([{name:'sb-synthetic-auth-token.0',value:'synthetic-refreshed-cookie',options:{httpOnly:false,secure:false,sameSite:'none',path:'/unsafe',domain:'.example.test',maxAge:3600}}]);
         return response('getUser');
       },
       async signInWithPassword(args){
         if(scenario.issueLoginCookie)settings.cookies.setAll([{name:'sb-synthetic-project-auth-token.0',value:'synthetic-new-login-token',options:{}}]);
         const result=await response('login',args);
         return{...result,data:{user:scenario.emptyLogin?null:scenario.loginUser??scenario.user,session:scenario.emptyLogin?null:{user:scenario.loginUser??scenario.user}}};
       },
       signUp:args=>{settings.cookies.setAll([{name:'sb-synthetic-auth-token-code-verifier',value:'synthetic-pkce-verifier',options:{}}]);return response('signup',args);},
       resetPasswordForEmail:(email,args)=>{settings.cookies.setAll([{name:'sb-synthetic-auth-token-code-verifier',value:'synthetic-recovery-verifier',options:{}}]);return response('recover',{email,...args});},
       updateUser:args=>response('reset',args),
       async exchangeCodeForSession(authCode){
         calls.push(['confirm',authCode]);
         if(scenario.throwOn==='confirm')throw Error('synthetic exchange outage');
         const verifier=settings.cookies.getAll().find(cookie=>cookie.name==='sb-synthetic-auth-token-code-verifier');
         if(!verifier||scenario.errors?.confirm)return{data:{session:null,user:null},error:{name:'AuthPKCECodeVerifierMissingError'}};
         settings.cookies.setAll([{name:'sb-synthetic-auth-token',value:'synthetic-confirm-cookie',options:{}}]);
         return{data:{session:scenario.emptySession?null:{access_token:'synthetic-token'},user:scenario.user},error:null};
       },
       verifyOtp(){throw Error('Custom-template token hash flow must not be used');},
       signOut:args=>{if(!scenario.errors?.logout)settings.cookies.setAll([{name:'sb-synthetic-auth-token',value:'',options:{maxAge:0}}]);return response('logout',args);},
     },
     from(table){
       calls.push(['from',table]);const filters=[];
       return{select(columns){calls.push(['select',columns]);return{eq(key,value){filters.push([key,value]);return this;},async maybeSingle(){calls.push(['membership',filters]);if(scenario.throwOn==='membership')throw Error('synthetic membership outage');return{data:member?{user_id:scenario.membershipUser??UID,state:'active'}:null,error:scenario.membershipError?{message:'synthetic'}:null};}};} };
     },
     async rpc(name,args){if(name==='current_game_session'){calls.push(['game-session']);return{data:scenario.currentGameSession??true,error:scenario.sessionCheckError??null};}calls.push(['rpc',name,args]);if(scenario.throwOn==='rpc')throw Error('synthetic RPC outage');if(name==='game_admission'&&scenario.rpcResult?.active===true)member=true;return{data:scenario.rpcResult??{ok:true,reason:'ok'},error:scenario.rpcError?{message:'private provider error'}:null};},
   };
 };
 function load(relative){
   const filename=path.join(root,relative);
   if(cache.has(filename))return cache.get(filename).exports;
   const source=fs.readFileSync(filename,'utf8');
   const compiled=ts.transpileModule(source,{fileName:filename,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}});
   assert.equal((compiled.diagnostics??[]).filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
   const module={exports:{}};cache.set(filename,module);
   function imported(name){
     if(name==='server-only')return{};
     if(name==='next/server')return{NextRequest,NextResponse};
     if(name==='next/headers')return{cookies:async()=>renderJar};
     if(name==='next/navigation')return{redirect(destination){const redirect=Error('Synthetic Next redirect');redirect.destination=destination;throw redirect;}};
     if(name==='react'||name==='react/jsx-runtime')return require(name);
     if(name.endsWith('.module.css'))return{};
     if(name.endsWith('/ParentAuthSignal')||name==='./ParentAuthSignal')return{ParentAuthSignal:()=>null};
     if(name==='@supabase/ssr')return{createServerClient:sdk};
     if(name.endsWith('/player-login')||name==='./player-login')return{playerLoginConfigured:()=>scenario.usernames===true,async lookupPlayerLogin(identifier){calls.push(['lookup',identifier]);return scenario.lookupResult??null;}};
     if(name.endsWith('username-policy.mjs'))return usernames;
     if(name.endsWith('policy.mjs'))return policy;
     if(name==='@/modules/Network/islandProxy.mjs')return{async proxyIslandRequest(request,parts){calls.push(['islandProxy',request.method,parts]);return new Response(request.method==='HEAD'?null:scenario.upstreamBody??'<html><body>Synthetic island</body></html>',{status:200,headers:{'Content-Type':scenario.upstreamType??'text/html','Cache-Control':'public, max-age=60'}});}};
     if(name.startsWith('@/')||name.startsWith('.')){
       const base=name.startsWith('@/')?path.join(root,'src',name.slice(2)):path.resolve(path.dirname(filename),name);
       const resolved=[base,base+'.ts',base+'.tsx',base+'.mjs'].find(file=>fs.existsSync(file)&&fs.statSync(file).isFile());
       if(!resolved)throw Error('Unexpected source import: '+name);
       return load(path.relative(root,resolved));
     }
     throw Error('Unexpected runtime import: '+name);
   }
   vm.runInNewContext(compiled.outputText,{module,exports:module.exports,require:imported,process:{env},URL,URLSearchParams,Headers,Request,Response,TextDecoder,Uint8Array,Map,Set,console:{log(){throw Error('Auth code must not log');},error(){throw Error('Auth code must not log');}},fetch(){throw Error('External calls forbidden');}},{filename});
   return module.exports;
 }
 const request=(pathname='/',settings={})=>new NextRequest('https://parents.example'+pathname,settings);
 const post=(fields,settings={})=>request('/parents/actions',{method:'POST',headers:{...formHeaders,...settings.headers},body:settings.body??new URLSearchParams(fields).toString()});
 return{env,calls,load,request,post,cookieWrites};
}
const location=response=>new URL(response.headers.get('location'));
test('only a completed same-origin form echoes an opaque transition receipt',async()=>{
 const f=fixture(),route=f.load('src/app/parents/actions/route.ts'),id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
 const fields={action:'login',email:user.email,password,auth_transition:id};
 const done=await route.POST(f.post(fields));assert.equal(done.status,303);assert.equal(done.cookies.get('skysprig_auth_done')?.value,id);
 for(const value of ['bad-id',''])assert.equal((await route.POST(f.post({...fields,auth_transition:value}))).cookies.get('skysprig_auth_done'),undefined);
 assert.equal((await route.POST(f.post(fields,{headers:{origin:'https://wrong.example'}}))).cookies.get('skysprig_auth_done'),undefined);
});
const callNames=f=>f.calls.map(item=>item[0]);
test('island and palace keep the destination through login, retry and invite; a form receipt does not invalidate login',async()=>{
 for(const next of ['/island/','/play/sky-palace']){
  const f=fixture({active:true}),route=f.load('src/app/parents/actions/route.ts');
  const fields={action:'login',email:user.email,password,next,auth_transition:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'};
  assert.equal(location(await route.POST(f.post(fields))).pathname,next);
  const retry=location(await route.POST(f.post({...fields,password:'bad'})));
  assert.equal(retry.pathname,'/login');assert.equal(retry.searchParams.get('next'),next);
  const uninvited=fixture(),invite=location(await uninvited.load('src/app/parents/actions/route.ts').POST(uninvited.post(fields)));
  assert.equal(invite.pathname,'/parents/game-access');assert.equal(invite.searchParams.get('next'),next);
  assert.equal(f.load('src/modules/ParentAccess/requests.ts').protectedParentEntry(next),true);
 }
});

test('username login resolves only after form validation and authenticates through the normal cookie client',async()=>{
 const f=fixture({active:true,usernames:true,lookupResult:{userId:UID,email:user.email}});
 const response=await f.load('src/app/parents/actions/route.ts').POST(f.post({action:'login',identifier:'  Adventurer_7  ',password,next:'/room'}));
 assert.equal(location(response).pathname,'/room');assert.deepEqual(f.calls.find(c=>c[0]==='lookup'),['lookup','Adventurer_7']);
 assert.deepEqual(JSON.parse(JSON.stringify(f.calls.find(c=>c[0]==='login')[1])),{email:user.email,password});
 assert.equal(callNames(f).filter(n=>n==='getUser').length,1);assert.doesNotMatch(response.headers.get('location'),/Adventurer|synthetic-parent|11111111/i);privateHeaders(response);
 const missing=fixture({usernames:true}),denied=await missing.load('src/app/parents/actions/route.ts').POST(missing.post({action:'login',identifier:'unknown_player',password}));assert.equal(location(denied).searchParams.get('error'),'login_failed');assert.ok(!callNames(missing).includes('login'));
});

test('displaced session or unavailable session service cannot enter even with verified active membership',async()=>{
 for(const [opts,expected]of [[{currentGameSession:false},'replaced'],[{sessionCheckError:{code:'outage'}},'unavailable']]){const f=fixture({active:true,...opts});const result=await f.load('src/modules/ParentAccess/server.ts').getParentAccess();assert.equal(result.status,expected);assert.equal(result.active,false);assert.equal(result.userId,null);}
});
test('resolved username cannot admit a different or unconfirmed Auth UUID',async()=>{
 for(const person of [{...user,id:OTHER},{...user,email_confirmed_at:null},{...user,is_anonymous:true},null]){
  const f=fixture({user:person,active:true,usernames:true,lookupResult:{userId:UID,email:user.email}}),response=await f.load('src/app/parents/actions/route.ts').POST(f.post({action:'login',identifier:'adventurer_7',password}));
  assert.equal(location(response).searchParams.get('error'),'login_failed');assert.ok(callNames(f).includes('logout'));assert.ok(!callNames(f).includes('from'));privateHeaders(response);
 }
});
test('legacy email and identifier-email login never invoke username lookup',async()=>{
 for(const fields of [{email:user.email},{identifier:user.email}]){
  const f=fixture({active:true}),response=await f.load('src/app/parents/actions/route.ts').POST(f.post({action:'login',...fields,password}));assert.equal(location(response).pathname,'/play');assert.ok(!callNames(f).includes('lookup'));
 }
});
test('password result must supply its own session and match the final verified user, even with an old active cookie',async()=>{
 for(const options of [{emptyLogin:true},{loginUser:{...user,id:OTHER}},{throwOn:'getUser'},{throwOn:'membership'},{throwOn:'login'},{errors:{login:true}},{user:{...user,id:OTHER},loginUser:user,errors:{logout:true}},{user:{...user,id:OTHER},loginUser:user,throwOn:'logout'}]){
  const f=fixture({active:true,issueLoginCookie:true,...options}),response=await f.load('src/app/parents/actions/route.ts').POST(f.post({action:'login',email:user.email,password},{headers:{Cookie:'sb-synthetic-project-auth-token.1=synthetic-old-chunk; unrelated=keep; sb-synthetic-project-auth-token-code-verifier=keep-verifier'}}));
  assert.equal(location(response).pathname,'/login');assert.equal(location(response).searchParams.get('error'),'login_failed');
  const cookies=response.cookies.getAll().filter(cookie=>cookie.name.startsWith('sb-synthetic-project-auth-token.'));
  assert.equal(cookies.length,2);for(const cookie of cookies){assert.equal(cookie.value,'');assert.equal(cookie.maxAge,0);assert.equal(cookie.expires.getTime(),0);}
  assert.ok(!response.cookies.getAll().some(cookie=>cookie.name==='unrelated'||cookie.name.endsWith('-code-verifier')));privateHeaders(response);
 }
});
test('duplicate usernames, ambiguous identifiers, unknown fields and CSRF fail before private lookup',async()=>{
 for(const body of ['action=login&identifier=one&identifier=two&password='+password,'action=claim-username&username=one&username=two&consent=on','action=login&identifier=one&email=synthetic%40example.test&password='+password,'action=login&username=one&identifier=two&password='+password,'action=login&identifier=one&password='+password+'&unexpected=1']){
  const f=fixture({usernames:true}),response=await f.load('src/app/parents/actions/route.ts').POST(f.post({}, {body}));assert.ok([303,400].includes(response.status));assert.deepEqual(f.calls,[]);
 }
 const f=fixture({usernames:true}),response=await f.load('src/app/parents/actions/route.ts').POST(f.post({action:'login',identifier:'adventurer',password},{headers:{Origin:'https://wrong.example'}}));assert.equal(response.status,403);assert.deepEqual(f.calls,[]);
});
test('username claim requires enabled configuration, valid unreserved name, consent and verified user',async()=>{
 for(const fields of [{username:'gm',consent:'on'},{username:'1player',consent:'on'},{username:'valid_player'}]){
  const f=fixture({usernames:true}),response=await f.load('src/app/parents/actions/route.ts').POST(f.post({action:'claim-username',...fields}));assert.equal(location(response).pathname,'/account');assert.deepEqual(f.calls,[]);
 }
 for(const person of [null,{...user,email_confirmed_at:null},{...user,is_anonymous:true}]){
  const f=fixture({usernames:true,user:person}),response=await f.load('src/app/parents/actions/route.ts').POST(f.post({action:'claim-username',username:'valid_player',consent:'on'}));assert.equal(location(response).pathname,'/login');assert.ok(!callNames(f).includes('rpc'));
 }
 const unconfigured=fixture(),closed=await unconfigured.load('src/app/parents/actions/route.ts').POST(unconfigured.post({action:'claim-username',username:'valid_player',consent:'on'}));assert.equal(location(closed).searchParams.get('error'),'username_unavailable');assert.deepEqual(unconfigured.calls,[]);
 const f=fixture({usernames:true,rpcResult:{ok:true,username:'valid_player'}}),saved=await f.load('src/app/parents/actions/route.ts').POST(f.post({action:'claim-username',username:'Valid_Player',consent:'on'}));assert.equal(location(saved).pathname,'/account');assert.equal(location(saved).searchParams.get('status'),'username_saved');
 const rpc=f.calls.find(c=>c[0]==='rpc');assert.equal(rpc[1],'claim_player_username');assert.deepEqual(JSON.parse(JSON.stringify(rpc[2])),{p_username:'valid_player',p_policy_version:usernames.PLAYER_USERNAME_POLICY_VERSION});assert.ok(!callNames(f).includes('login'));assert.ok(!callNames(f).includes('signup'));
});
test('own username reader accepts only canonical own-RPC shape and hides provider failures',async()=>{
 for(const [result,expected]of [[{username:null},{available:true,username:null}],[{username:'adventurer_7'},{available:true,username:'adventurer_7'}],[{username:'Not_Canonical'},{available:false,username:null}],[{username:{email:'private@example.test'}},{available:false,username:null}],[{email:'private@example.test'},{available:false,username:null}],[[],{available:false,username:null}]]){
  const f=fixture({rpcResult:result}),actual=await f.load('src/modules/ParentAccess/username-account.ts').getOwnPlayerUsername();assert.deepEqual(JSON.parse(JSON.stringify(actual)),expected);assert.equal(f.calls.find(c=>c[0]==='rpc')[1],'get_player_username');assert.ok(!JSON.stringify(actual).includes('private@example'));
 }
 const f=fixture({throwOn:'rpc'});assert.deepEqual(JSON.parse(JSON.stringify(await f.load('src/modules/ParentAccess/username-account.ts').getOwnPlayerUsername())),{available:false,username:null});
});
test('verified signup goes straight to game activation even when login names are available',async()=>{
 const f=fixture({usernames:true});
 const response=await f.load('src/app/auth/confirm/route.ts').GET(f.request('/auth/confirm?code='+code+'&flow=signup',{headers:{Cookie:'sb-synthetic-auth-token-code-verifier=synthetic-pkce-verifier'}}));
 assert.equal(location(response).pathname,'/parents/game-access');
 privateHeaders(response);
});
function privateHeaders(response){assert.match(response.headers.get('cache-control'),/private.*no-store/);assert.equal(response.headers.get('referrer-policy'),'no-referrer');}

test('unconfigured auth is fail-closed and never instantiates or contacts a provider',async()=>{
 const f=fixture({env:{SUPABASE_URL:undefined,SUPABASE_PUBLISHABLE_KEY:undefined}}),server=f.load('src/modules/ParentAccess/server.ts');
 assert.equal((await server.getParentAccess()).status,'unconfigured');
 const gate=await f.load('src/modules/ParentAccess/requests.ts').authorizeParentRequest(f.request('/play'),f.env);
 assert.equal(gate.response.status,303);assert.equal(location(gate.response).pathname,'/parents/setup');
 const session=await f.load('src/app/parents/session/route.ts').GET(f.request('/parents/session'));assert.equal((await session.json()).active,false);
 assert.deepEqual(f.calls,[]);privateHeaders(gate.response);privateHeaders(session);
});
test('server identity comes from getUser, and membership is limited to that same active user',async()=>{
 const f=fixture({active:true}),server=f.load('src/modules/ParentAccess/server.ts'),access=await server.getParentAccess();
 assert.equal(access.active,true);assert.equal(access.userId,UID);assert.ok(callNames(f).includes('getUser'));
 assert.deepEqual(JSON.parse(JSON.stringify(f.calls.find(c=>c[0]==='membership')[1])),[['user_id',UID],['state','active']]);
 const forged=fixture({user:null,active:true});assert.equal((await forged.load('src/modules/ParentAccess/server.ts').getParentAccess()).active,false);assert.ok(!callNames(forged).includes('from'));
 const wrong=fixture({active:true,membershipUser:OTHER});assert.equal((await wrong.load('src/modules/ParentAccess/server.ts').getParentAccess()).active,false);
});
test('unverified, anonymous, revoked and unavailable identities cannot become active',async()=>{
 for(const options of [{user:{...user,email_confirmed_at:null}},{user:{...user,is_anonymous:true}},{active:false},{active:true,membershipError:true},{throwOn:'getUser'},{throwOn:'membership'}]){
  const f=fixture(options),access=await f.load('src/modules/ParentAccess/server.ts').getParentAccess();assert.equal(access.active,false);
 }
});
test('refreshed cookies are HttpOnly, host-only, secure on HTTPS, and survive redirects',async()=>{
 const f=fixture({refresh:true}),request=f.request('/labs/cloudhaven-link',{headers:{'x-cloud-parent-id':OTHER}});
 const {response}=await f.load('src/modules/ParentAccess/requests.ts').authorizeParentRequest(request,f.env);
 assert.equal(response.status,303);assert.equal(location(response).pathname,'/parents/game-access');
 const cookie=response.headers.get('set-cookie');assert.match(cookie,/HttpOnly/);assert.match(cookie,/Secure/);assert.match(cookie,/SameSite=lax/i);assert.match(cookie,/Path=\//);assert.ok(!cookie.includes('Domain='));assert.ok(!cookie.includes('/unsafe'));privateHeaders(response);
});
test('only verified active parents inject an ID; spoofed headers and static requests never authorize',async()=>{
 const f=fixture({active:true,refresh:true}),auth=f.load('src/modules/ParentAccess/requests.ts');
 const request=f.request('/island/',{headers:{'x-cloud-parent-id':OTHER,Cookie:'synthetic=original'}}),result=await auth.authorizeParentRequest(request,f.env);
 assert.equal(result.userId,UID);assert.equal(result.response.headers.get('x-middleware-request-x-cloud-parent-id'),UID);assert.match(result.response.headers.get('x-middleware-request-cookie'),/synthetic-refreshed-cookie/);
 for(const pathname of ['/island/rig/siteRuntime.mjs','/island/starter.css','/assets/room/synthetic.png','/_next/static/synthetic.js']){
  const before=f.calls.length,out=await auth.authorizeParentRequest(f.request(pathname,{headers:{'x-cloud-parent-id':OTHER}}),f.env);assert.equal(out.userId,undefined);assert.equal(out.response.headers.get('x-middleware-request-x-cloud-parent-id'),null);assert.equal(f.calls.length,before);
 }
 assert.equal(auth.protectedParentEntry('/island/starter.html'),true);
 assert.equal(auth.protectedParentEntry('/LABS/cloudhaven-link'),true);
 assert.equal(auth.protectedParentEntry('/labs/preview.html'),true);
 assert.equal(auth.protectedParentEntry('/labs/mission-scene'),true);
 for(const pathname of ['/play','/room'])assert.equal(auth.protectedParentEntry(pathname),true);
 for(const pathname of ['/','/login','/signup','/forgot-password','/account','/play/other','/room/other','/playground','/roommate'])assert.equal(auth.protectedParentEntry(pathname),false,pathname);
});
test('parent HTML refreshes cookies without gating; local development remains ungated but strips IDs',async()=>{
 const f=fixture({user:null,refresh:true}),auth=f.load('src/modules/ParentAccess/requests.ts');
 const page=await auth.authorizeParentRequest(f.request('/login'),f.env);assert.equal(page.response.status,200);assert.match(page.response.headers.get('set-cookie'),/HttpOnly/);
 const before=f.calls.length,local=await auth.authorizeParentRequest(f.request('/',{headers:{'x-cloud-parent-id':OTHER}}),{NODE_ENV:'development'});assert.equal(local.response.status,200);assert.equal(local.userId,undefined);assert.equal(local.response.headers.get('x-middleware-request-x-cloud-parent-id'),null);assert.equal(f.calls.length,before);
 const active=fixture({active:true,refresh:true}),parentAuth=active.load('src/modules/ParentAccess/requests.ts');
 for(const path of ['/account','/login','/signup','/forgot-password','/parents/device']){const unlocked=await parentAuth.authorizeParentRequest(active.request(path,{headers:{'x-cloud-parent-id':OTHER}}),active.env);assert.equal(unlocked.response.status,200);assert.equal(unlocked.userId,undefined);assert.equal(unlocked.response.headers.get('x-middleware-request-x-cloud-parent-id'),null);assert.match(unlocked.response.headers.get('set-cookie'),/HttpOnly/);}
});
test('CSRF, missing Origin, non-form, duplicate sensitive fields and streaming bodies over 8KB are refused before SDK creation',async()=>{
 const cases=[{headers:{Origin:'https://evil.example'},status:403},{headers:{Origin:''},status:403},{headers:{'Content-Type':'application/json'},status:415},{body:'action=login&action=logout',status:400},{body:'x='+ 'a'.repeat(8192),headers:{'Content-Length':'1'},status:413},{body:'action=login',headers:{'Content-Length':'8193'},status:413}];
 for(const {status,...settings} of cases){const f=fixture(),response=await f.load('src/app/parents/actions/route.ts').POST(f.post({action:'login',email:user.email,password},settings));assert.equal(response.status,status);assert.deepEqual(f.calls,[]);privateHeaders(response);}
 const f=fixture(),missing=f.request('/parents/actions',{method:'POST',headers:{'Content-Type':formHeaders['Content-Type']},body:'action=logout'});assert.equal((await f.load('src/app/parents/actions/route.ts').POST(missing)).status,403);
});
test('signup requires parent acknowledgment and 12 characters while legacy login accepts eight',async()=>{
 const f=fixture(),route=f.load('src/app/parents/actions/route.ts');
 for(const fields of [{action:'signup',email:user.email,password},{action:'signup',email:user.email,password:'12345678',consent:'on'}]){const response=await route.POST(f.post(fields));assert.equal(response.status,303);assert.equal(location(response).pathname,'/signup');}
 assert.deepEqual(f.calls,[]);
 const signup=await route.POST(f.post({action:'signup',email:user.email,password,consent:'on'}));assert.equal(location(signup).pathname,'/parents/check-email');assert.equal(f.calls.find(c=>c[0]==='signup')[1].options.emailRedirectTo,'https://parents.example/auth/confirm?flow=signup');assert.ok(!signup.headers.get('location').includes(user.email));assert.match(signup.headers.get('set-cookie'),/code-verifier/);assert.match(signup.headers.get('set-cookie'),/HttpOnly/);assert.match(signup.headers.get('set-cookie'),/Secure/);
 const login=fixture({active:true}),result=await login.load('src/app/parents/actions/route.ts').POST(login.post({action:'login',email:user.email,password:'12345678',next:'/labs/cloudhaven-link'}));assert.equal(location(result).pathname,'/labs/cloudhaven-link');assert.equal(result.status,303);
});
test('provider errors never disclose passwords, emails, codes or raw descriptions',async()=>{
 const f=fixture({errors:{login:true}}),response=await f.load('src/app/parents/actions/route.ts').POST(f.post({action:'login',email:user.email,password,next:'https://evil.example/steal'}));
 assert.equal(location(response).pathname,'/login');assert.equal(location(response).searchParams.get('error'),'login_failed');assert.ok(!response.headers.get('location').includes(password));assert.ok(!response.headers.get('location').includes(user.email));assert.ok(!response.headers.get('location').includes('raw'));privateHeaders(response);
});
test('recovery is neutral and password updates require a verified server user',async()=>{
 const f=fixture({errors:{recover:true}}),response=await f.load('src/app/parents/actions/route.ts').POST(f.post({action:'recover',email:user.email}));assert.equal(location(response).pathname,'/parents/check-email');assert.equal(f.calls.find(c=>c[0]==='recover')[1].redirectTo,'https://parents.example/auth/confirm?flow=recovery');assert.match(response.headers.get('set-cookie'),/code-verifier/);assert.match(response.headers.get('set-cookie'),/HttpOnly/);
 const signedOut=fixture({user:null}),route=signedOut.load('src/app/parents/actions/route.ts');assert.equal(location(await route.POST(signedOut.post({action:'reset-password',password}))).pathname,'/login');assert.ok(!callNames(signedOut).includes('reset'));
 const active=fixture({active:true}),updated=await active.load('src/app/parents/actions/route.ts').POST(active.post({action:'reset-password',password}));assert.equal(location(updated).pathname,'/account');assert.equal(location(updated).searchParams.get('status'),'password_updated');
});
test('legacy invite submission cannot call a redemption RPC',async()=>{
 const f=fixture(),response=await f.load('src/app/parents/actions/route.ts').POST(f.post({action:'redeem',invite_code:invite,consent:'on'}));
 assert.equal(location(response).searchParams.get('error'),'invalid_request');
 assert.ok(!callNames(f).includes('rpc'));
 assert.ok(!response.headers.get('location').includes(invite));
});
test('verified inactive parents can confirm consent without a code and continue to the requested game',async()=>{
 const next='/island/';
 const payload={policy:'game-access-v2-20261101',consent:'on',next};
 const f=fixture({active:false,rpcResult:{ok:true,active:true}});
 const response=await f.load('src/app/parents/activate/route.ts').POST(f.post(payload));
 assert.equal(location(response).pathname,next);
 assert.deepEqual(JSON.parse(JSON.stringify(f.calls.find(c=>c[0]==='rpc'))),['rpc','game_admission',{accept:true,policy:payload.policy}]);
 for(const options of [{user:null},{user:{...user,email_confirmed_at:null}},{active:true,currentGameSession:false}]){
  const blocked=fixture(options);
  assert.equal((await blocked.load('src/app/parents/activate/route.ts').POST(blocked.post(payload))).status,403);
  assert.ok(!callNames(blocked).includes('rpc'));
 }
 const noConsent=fixture();
 assert.equal((await noConsent.load('src/app/parents/activate/route.ts').POST(noConsent.post({...payload,consent:'off'}))).status,400);
});
test('logout changes only auth cookies and never claims success on a provider failure',async()=>{
 const f=fixture(),response=await f.load('src/app/parents/actions/route.ts').POST(f.post({action:'logout'}));assert.equal(location(response).searchParams.get('status'),'signed_out');assert.match(response.headers.get('set-cookie'),/Max-Age=0/);assert.equal(f.calls.find(c=>c[0]==='logout')[1].scope,'local');
 const failed=fixture({errors:{logout:true}}),denied=await failed.load('src/app/parents/actions/route.ts').POST(failed.post({action:'logout'}));assert.equal(location(denied).searchParams.get('error'),'logout_failed');
});
test('confirmation exchanges only a single PKCE code with an allowed flow and clears sensitive query strings',async()=>{
 const head=fixture(),inspected=await head.load('src/app/auth/confirm/route.ts').HEAD();assert.equal(inspected.status,200);assert.deepEqual(head.calls,[]);privateHeaders(inspected);
 const invalid=['token_hash=legacy&type=signup','code='+code+'&flow=email','code='+code+'&flow=unknown','code='+code+'&flow=signup&next=https://evil.example','code='+code+'&code=duplicate&flow=signup','code='+code+'&flow=signup&flow=recovery','flow=signup','code=&flow=signup','code='+code+'&flow=signup&token_hash=legacy'];
 for(const query of invalid){const f=fixture(),response=await f.load('src/app/auth/confirm/route.ts').GET(f.request('/auth/confirm?'+query));assert.equal(location(response).searchParams.get('error'),'confirmation_failed');assert.deepEqual(f.calls,[]);assert.ok(!response.headers.get('location').includes(code));}
 for(const flow of ['signup','recovery']){const f=fixture(),response=await f.load('src/app/auth/confirm/route.ts').GET(f.request('/auth/confirm?code='+code+'&flow='+flow,{headers:{Cookie:'sb-synthetic-auth-token-code-verifier=synthetic-pkce-verifier'}}));assert.equal(response.status,303);assert.equal(location(response).pathname,flow==='signup'?'/parents/game-access':'/parents/reset-password');assert.ok(!response.headers.get('location').includes(code));assert.match(response.headers.get('set-cookie'),/HttpOnly/);assert.equal(f.calls.find(c=>c[0]==='confirm')[1],code);privateHeaders(response);}
});
test('missing verifier or failed/empty exchanges cannot borrow an existing authenticated session',async()=>{
 for(const options of [{active:true},{active:true,errors:{confirm:true}},{active:true,emptySession:true},{active:true,throwOn:'confirm'}]){
  const f=fixture(options),cookie=Object.keys(options).length>1?'sb-synthetic-auth-token-code-verifier=synthetic-pkce-verifier':'sb-synthetic-auth-token=already-signed-in';
  const response=await f.load('src/app/auth/confirm/route.ts').GET(f.request('/auth/confirm?code='+code+'&flow=recovery',{headers:{Cookie:cookie}}));assert.equal(location(response).pathname,'/login');assert.equal(location(response).searchParams.get('error'),'confirmation_failed');assert.ok(!callNames(f).includes('getUser'));assert.ok(!callNames(f).includes('from'));privateHeaders(response);
 }
});
test('the pinned real SSR/Auth SDK rejects a missing PKCE verifier without contacting the provider',async()=>{
 const f=fixture({realSDK:true}),response=await f.load('src/app/auth/confirm/route.ts').GET(f.request('/auth/confirm?code='+code+'&flow=signup'));
 assert.equal(location(response).pathname,'/login');assert.equal(location(response).searchParams.get('error'),'confirmation_failed');assert.ok(!callNames(f).includes('forbidden-network'));privateHeaders(response);
});
test('session exposes only an active parent UUID, never email or auth tokens',async()=>{
 for(const options of [{active:true},{active:false},{user:null},{user:{...user,email_confirmed_at:null}},{membershipError:true}]){const f=fixture(options),response=await f.load('src/app/parents/session/route.ts').GET(f.request('/parents/session')),json=await response.json();privateHeaders(response);assert.equal('email' in json,false);assert.equal('access_token' in json,false);assert.equal('refresh_token' in json,false);assert.equal('userId' in json,!!options.active);if(options.active)assert.equal(json.userId,UID);}
});
test('membership outages stay unavailable rather than pretending the verified parent signed out',async()=>{
 const f=fixture({throwOn:'membership'}),response=await f.load('src/app/parents/session/route.ts').GET(f.request('/parents/session')),json=await response.json();assert.equal(json.status,'unavailable');assert.equal(json.authenticated,true);assert.equal(json.active,false);assert.equal('userId' in json,false);
});
test('refreshed cookies remain on error redirects after a provider exception',async()=>{
 const f=fixture({refresh:true,throwOn:'rpc',active:false}),response=await f.load('src/app/parents/activate/route.ts').POST(f.post({policy:'game-access-v2-20261101',consent:'on'}));assert.equal(response.status,503);assert.match(response.headers.get('set-cookie'),/synthetic-refreshed-cookie/);privateHeaders(response);
});

test('server component entrance validates Auth and membership without trusting any Proxy header',async()=>{
 for(const options of [{user:null},{active:false},{user:{...user,email_confirmed_at:null}},{active:true,membershipError:true}]){
  const f=fixture(options),entry=f.load('src/modules/ParentAccess/entry.ts');
  await assert.rejects(entry.requireParentGameAccess('/labs/cloudhaven-link?slot=1',f.env),error=>{
   const url=new URL(error.destination,'https://parents.example');
   assert.equal(url.pathname,options.user===null?'/login':'/parents/game-access');
   assert.equal(url.searchParams.get('next'),'/labs/cloudhaven-link?slot=1');
   return true;
  });
  assert.ok(callNames(f).includes('getUser'));
 }
 const active=fixture({active:true}),entry=active.load('src/modules/ParentAccess/entry.ts');
 for(const pathname of ['/play','/room'])assert.equal(await entry.requireParentGameAccess(pathname,active.env),UID);
 const local=fixture({env:{NODE_ENV:'development',CLOUD_ISLAND_NETWORK_PREVIEW:undefined}}),localEntry=local.load('src/modules/ParentAccess/entry.ts');
 assert.equal(await localEntry.requireParentGameAccess('/play',local.env),null);assert.deepEqual(local.calls,[]);
 const missing=fixture({env:{SUPABASE_URL:undefined}});
 await assert.rejects(missing.load('src/modules/ParentAccess/entry.ts').requireParentGameAccess('/room',missing.env),error=>error.destination==='/parents/setup');
 assert.deepEqual(missing.calls,[]);
});

test('direct island document route rejects bypassed Proxy requests before contacting the island server',async()=>{
 for(const method of ['GET','HEAD']){
  for(const [options,destination] of [[{user:null},'/login'],[{active:false},'/parents/game-access'],[{env:{SUPABASE_URL:undefined}},'/parents/setup']]){
   const f=fixture(options),route=f.load('src/app/island/[[...path]]/route.ts');
   const response=await route[method](f.request('/island/starter.html?slot=1',{method,headers:{'x-cloud-parent-id':OTHER}}),{params:Promise.resolve({path:['starter.html']})});
   assert.equal(response.status,303);assert.equal(location(response).pathname,destination);
   assert.ok(!callNames(f).includes('islandProxy'));privateHeaders(response);
  }
 }
});

test('authorized island document routes preserve refreshed cookies and inject the pre-save owner guard',async()=>{
 const f=fixture({active:true,refresh:true}),route=f.load('src/app/island/[[...path]]/route.ts');
 const response=await route.GET(f.request('/island/starter.html'),{params:Promise.resolve({path:['starter.html']})});
 assert.equal(response.status,200);assert.match(await response.text(),/<html data-parent-access="required"/);
 assert.match(response.headers.get('set-cookie'),/synthetic-refreshed-cookie/);privateHeaders(response);
 assert.ok(callNames(f).indexOf('getUser')<callNames(f).indexOf('islandProxy'));
});

test('activity is enabled only on authenticated real island document routes',async()=>{
 const enabled={SKYSPRIG_OPERATOR_ENABLED:'1',SKYSPRIG_ACTIVITY_ENABLED:'1'};
 for(const [url,path,marked] of [
  ['/island/',[],true],['/island/index.html?slot=1',['index.html'],true],
  ['/island/index.html?slot=2',['index.html'],false],
  ['/island/index.html?slot=test',['index.html'],false],
  ['/island/index.html?tour=meadow',['index.html'],false],
  ['/island/starter.html',['starter.html'],false],
 ]){
  const f=fixture({active:true,env:enabled}),route=f.load('src/app/island/[[...path]]/route.ts');
  const response=await route.GET(f.request(url),{params:Promise.resolve({path})});
  assert.equal((await response.text()).includes('data-ops-activity="true"'),marked,url);
 }
 const f=fixture({active:true,env:{...enabled,SKYSPRIG_ACTIVITY_ENABLED:'0'}});
 const response=await f.load('src/app/island/[[...path]]/route.ts').GET(f.request('/island/'),{params:Promise.resolve({path:[]})});
 assert.doesNotMatch(await response.text(),/data-ops-activity/);
});

test('island static dependencies skip Auth but unexpected HTML cannot become a second entry',async()=>{
 const asset=fixture({user:null,upstreamType:'text/javascript',upstreamBody:'export const synthetic=true;'}),assetRoute=asset.load('src/app/island/[[...path]]/route.ts');
 const response=await assetRoute.GET(asset.request('/island/rig/synthetic.mjs'),{params:Promise.resolve({path:['rig','synthetic.mjs']})});
 assert.equal(response.status,200);assert.ok(!callNames(asset).includes('getUser'));assert.equal(callNames(asset).includes('create'),false);
 const fallback=fixture({user:null}),fallbackRoute=fallback.load('src/app/island/[[...path]]/route.ts');
 const denied=await fallbackRoute.GET(fallback.request('/island/rig/missing.mjs'),{params:Promise.resolve({path:['rig','missing.mjs']})});
 assert.equal(denied.status,303);assert.equal(location(denied).pathname,'/login');privateHeaders(denied);
});

test('play, room and nested labs own trusted boundaries; public root/global layout never read saves',()=>{
 const home=fs.readFileSync(path.join(root,'src/app/page.tsx'),'utf8');
 const play=fs.readFileSync(path.join(root,'src/app/play/page.tsx'),'utf8');
 const room=fs.readFileSync(path.join(root,'src/app/room/page.tsx'),'utf8');
 const labs=fs.readFileSync(path.join(root,'src/app/labs/layout.tsx'),'utf8');
 const layout=fs.readFileSync(path.join(root,'src/app/layout.tsx'),'utf8');
 const boundary=fs.readFileSync(path.join(root,'src/modules/ParentAccess/ParentGameBoundary.tsx'),'utf8');
 assert.doesNotMatch(home,/ParentGameBoundary|OriginalAdventure|SaveWarning|loadSave|getParentAccess/);
 assert.match(play,/<ParentGameBoundary\b[^>]*returnTo=["']\/play["']/);
 assert.match(room,/<ParentGameBoundary\b[^>]*returnTo=["']\/room["']/);
 assert.match(room,/<OriginalAdventure\b[^>]*initialScreen=["']room["']/);
 assert.match(labs,/<ParentGameBoundary\b/);
 assert.doesNotMatch(layout,/x-cloud-parent-id|headers\(|<DeviceAccountBoundary\b|<SaveWarning\b|import[^\n]*(?:DeviceAccountBoundary|SaveWarning)/);
 assert.match(boundary,/await requireParentGameAccess\(returnTo\)/);
 assert.match(boundary,/<DeviceAccountBoundary userId=\{verifiedParentId\}><CloudSyncBoundary accountId=\{verifiedParentId\}>\{game\(<SaveWarning\s*\/>\)\}/);
 assert.match(boundary,/if\(!verifiedParentId\)return [^;]+<SaveWarning\s*\/>/);
 assert.match(boundary,/SKYSPRIG_OPERATOR_ENABLED==='1'&&process\.env\.SKYSPRIG_OPERATIONS_INSIGHTS_ENABLED==='1'/);
});

test('canonical public root skips all Auth work even with a stale session or missing provider configuration',async()=>{
 for(const options of [{refresh:true,throwOn:'getUser'},{env:{SUPABASE_URL:undefined,SUPABASE_PUBLISHABLE_KEY:undefined}}]){
  const f=fixture(options),auth=f.load('src/modules/ParentAccess/requests.ts');
  for(const method of ['GET','HEAD']){
   const result=await auth.authorizeParentRequest(f.request('/',{method,headers:{Cookie:'synthetic=stale','x-cloud-parent-id':OTHER}}),f.env);
   assert.equal(result.response.status,200);assert.equal(result.userId,undefined);
   assert.equal(result.response.headers.get('location'),null);assert.equal(result.response.headers.get('set-cookie'),null);
   assert.equal(result.response.headers.get('x-middleware-request-x-cloud-parent-id'),null);assert.deepEqual(f.calls,[]);
  }
 }
});
test('GET and HEAD on alternate hosts canonicalize public/account/retired pages before creating Auth clients',async()=>{
 const paths=['/','/login?next=%2Froom','/signup','/forgot-password','/account','/parents','/parents/login','/parents/signup','/parents/recover','/parents/game-login','/parents/game-signup','/parents/game-recover'];
 for(const pathname of paths)for(const method of ['GET','HEAD']){
  const f=fixture({refresh:true}),auth=f.load('src/modules/ParentAccess/requests.ts');
  const request=new NextRequest('https://alternate.example'+pathname,{method,headers:{Cookie:'synthetic=stale','x-cloud-parent-id':OTHER}});
  const result=await auth.authorizeParentRequest(request,f.env),url=location(result.response);
  assert.equal(result.response.status,303);assert.equal(url.origin,'https://parents.example');assert.equal(url.pathname,new URL(request.url).pathname);
  if(pathname.startsWith('/login?'))assert.equal(url.searchParams.get('next'),'/room');
  assert.equal(result.response.headers.get('set-cookie'),null);assert.deepEqual(f.calls,[]);
 }
});
test('alternate-host actions/session/retired actions are never redirected by Proxy',async()=>{
 for(const pathname of ['/parents/actions','/parents/session','/parents/game-actions'])for(const method of ['GET','HEAD','POST']){
  const f=fixture(),request=new NextRequest('https://alternate.example'+pathname,{method,headers:{'x-cloud-parent-id':OTHER}});
  const result=await f.load('src/modules/ParentAccess/requests.ts').authorizeParentRequest(request,f.env);
  assert.equal(result.response.status,200);assert.equal(result.response.headers.get('location'),null);assert.equal(result.response.headers.get('set-cookie'),null);
  assert.equal(result.response.headers.get('x-middleware-request-x-cloud-parent-id'),null);assert.deepEqual(f.calls,[]);
 }
});
test('pending and signed-out account pages stay reachable but protected play/room preserve exact safe next',async()=>{
 for(const options of [{user:null,refresh:true},{active:false,refresh:true}]){
  for(const path of ['/login','/signup','/forgot-password','/account']){
   const f=fixture(options),result=await f.load('src/modules/ParentAccess/requests.ts').authorizeParentRequest(f.request(path),f.env);
   assert.equal(result.response.status,200);assert.equal(result.userId,undefined);assert.equal(result.response.headers.get('location'),null);assert.match(result.response.headers.get('set-cookie'),/HttpOnly/);
  }
  for(const path of ['/play','/room']){
   const f=fixture(options),result=await f.load('src/modules/ParentAccess/requests.ts').authorizeParentRequest(f.request(path),f.env);
   assert.equal(result.response.status,303);assert.equal(location(result.response).pathname,options.user===null?'/login':'/parents/game-access');assert.equal(location(result.response).searchParams.get('next'),path);privateHeaders(result.response);
  }
 }
});
test('internal Next server URLs respect the real canonical Host without trusting forwarded Host for authorization',async()=>{
 for(const pathname of ['/','/login'])for(const host of ['parents.example','PARENTS.EXAMPLE'])for(const method of ['GET','HEAD']){
  const f=fixture({user:null,refresh:true}),request=new NextRequest('http://127.0.0.1:10000'+pathname,{method,headers:{Host:host,'x-forwarded-host':'alternate.example','x-cloud-parent-id':OTHER}});
  const result=await f.load('src/modules/ParentAccess/requests.ts').authorizeParentRequest(request,f.env);
  assert.equal(result.response.status,200);assert.equal(result.response.headers.get('location'),null);assert.equal(result.userId,undefined);assert.equal(result.response.headers.get('x-middleware-request-x-cloud-parent-id'),null);
  if(pathname==='/'){assert.deepEqual(f.calls,[]);assert.equal(result.response.headers.get('set-cookie'),null);}else{assert.ok(callNames(f).includes('getUser'));assert.match(result.response.headers.get('set-cookie'),/HttpOnly/);}
 }
 for(const origin of ['http://127.0.0.1:10000','https://parents.example'])for(const pathname of ['/','/login'])for(const method of ['GET','HEAD']){
  const f=fixture({user:null,refresh:true}),request=new NextRequest(origin+pathname,{method,headers:{Host:'alternate.example','x-forwarded-host':'parents.example','x-cloud-parent-id':OTHER}});
  const result=await f.load('src/modules/ParentAccess/requests.ts').authorizeParentRequest(request,f.env);
  assert.equal(result.response.status,303);assert.equal(location(result.response).origin,'https://parents.example');assert.equal(location(result.response).pathname,pathname);assert.deepEqual(f.calls,[]);assert.equal(result.response.headers.get('set-cookie'),null);
 }
});
