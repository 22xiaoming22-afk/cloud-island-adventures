import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';

const adjacent=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const root=fs.existsSync(path.join(adjacent,'src/modules/ParentAccess/server.ts'))?adjacent:process.cwd();
const draft=process.env.SPEAKING_GATE_DRAFT_DIR;
const read=relative=>fs.readFileSync(draft&&fs.existsSync(path.join(draft,relative))?path.join(draft,relative):path.join(root,relative),'utf8');
const require=createRequire(path.join(root,'package.json')),ts=require('typescript');
const {NextRequest,NextResponse}=require('next/server');
const parentPolicy=await import(pathToFileURL(path.join(root,'src/modules/ParentAccess/policy.mjs')).href);
const parentLifecycle=await import(pathToFileURL(path.join(root,'src/modules/ParentAccess/parentSession.mjs')).href);
const siteRuntime=await import(pathToFileURL(path.join(root,'src/modules/Network/siteRuntime.mjs')).href);
const UID='11111111-2222-4333-8444-555555555555',OTHER='aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',THIRD='bbbbbbbb-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const environment={NODE_ENV:'production',CLOUD_ISLAND_NETWORK_PREVIEW:'1',CLOUD_ISLAND_SITE_URL:'https://parents.example',SUPABASE_URL:'https://synthetic-project.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic_test_key_1234567890',SPEAKING_ALLOWED_USER_IDS:UID+','+OTHER};
const verified={configured:true,userId:UID,active:true,status:'active'};
const compiled=relative=>{
 const result=ts.transpileModule(read(relative),{fileName:relative.endsWith('.mjs')?relative+'.ts':relative,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}});
 assert.deepEqual((result.diagnostics??[]).filter(value=>value.category===ts.DiagnosticCategory.Error),[]);
 return result.outputText;
};
function fixture({access=verified,env={},throwAuth=false,refresh=false,upstreamStatus=200}={}){
 const calls=[],cache=new Map(),runtimeEnv={...environment,...env};
 const client={synthetic:true};let jar;
 const quest={id:'synthetic-fixed-mission',beastName:'QA Fox',location:'QA Cave'};
 function load(relative){
  if(cache.has(relative))return cache.get(relative).exports;
  const module={exports:{}};cache.set(relative,module);
  const filename=path.join(root,relative);
  const imported=name=>{
   if(name==='server-only')return{};
   if(name==='next/server')return{NextRequest,NextResponse};
   if(name==='next/navigation')return{notFound(){const error=Error('Synthetic not found');error.status=404;throw error;}};
   if(name==='react/jsx-runtime')return require(name);
   if(name==='./server'||name==='@/modules/ParentAccess/server')return{
    async createParentServerClient(value){calls.push(['client']);jar=value;return client;},
    async getParentAccess(value){calls.push(['verify',value===client]);if(throwAuth)throw Error('private provider error');if(refresh&&jar)jar.set('sb-synthetic-project-auth-token.0','synthetic-refresh',{httpOnly:true,secure:true,sameSite:'lax',path:'/'});return access;},
   };
   if(name==='./parentSession.mjs')return parentLifecycle;
   if(name==='./policy.mjs')return parentPolicy;
   if(name==='@/modules/Network/siteRuntime.mjs')return siteRuntime;
   if(name==='@/modules/Cultivation/cultivationContent')return{CULTIVATION_QUESTS:[quest]};
   if(name==='@/modules/Cultivation/caveContent')return{CAVE_QUESTS:[]};
   if(name==='@/modules/Cultivation/companionHelpVoice')return{companionHelpVoice:()=>null};
   if(name==='@/modules/Speaking/usageMeter')return{REALTIME_MODEL:'gpt-realtime-2.1-mini'};
   if(name.startsWith('@/')||name.startsWith('.')){
    const base=name.startsWith('@/')?'src/'+name.slice(2):path.relative(root,path.resolve(path.dirname(filename),name));
    const resolved=[base,base+'.ts',base+'.tsx',base+'.mjs'].find(file=>fs.existsSync(path.join(draft||root,file))||fs.existsSync(path.join(root,file)));
    if(resolved)return load(resolved);
   }
   throw Error('Unexpected synthetic import '+name);
  };
  vm.runInNewContext(compiled(relative),{module,exports:module.exports,require:imported,process:{env:runtimeEnv},URL,URLSearchParams,Headers,Request,Response,FormData,TextDecoder,Uint8Array,Map,Set,AbortController,setTimeout,clearTimeout,
   fetch:async(url,options)=>{calls.push(['upstream',url,options]);return new Response(upstreamStatus===200?'synthetic-sdp':'private upstream body must never be logged',{status:upstreamStatus});},
   console:{error(...args){calls.push(['log',args]);},log(){throw Error('No logs in capability checks');}},
  },{filename:relative});
  return module.exports;
 }
 const request=(path='/parents/speaking-access',settings={})=>new NextRequest((runtimeEnv.NODE_ENV==='production'?'https://parents.example':'http://localhost:3000')+path,settings);
 return{calls,load,request,env:runtimeEnv};
}
const policy=fixture().load('src/modules/ParentAccess/speakingPolicy.mjs');
test('speaking grants accept only one or two operator-bound UUIDs, never editable names or partial configuration',()=>{
 assert.equal(policy.speakingUserAllowed(UID,UID),true);assert.equal(policy.speakingUserAllowed(OTHER,UID+', '+OTHER.toUpperCase()),true);
 for(const raw of [undefined,'','gm,nicolas',UID+',',UID+','+OTHER+','+THIRD,UID+','+UID,'invalid,'+UID,UID+'\n'+OTHER,'x'.repeat(101)])assert.equal(policy.speakingUserAllowed(UID,raw),false);
 for(const user of [null,{},'gm','nicolas',THIRD])assert.equal(policy.speakingUserAllowed(user,UID+','+OTHER),false);
});
test('missing/invalid operator configuration fails closed before any Auth client or verification',async()=>{
 for(const raw of [undefined,'','gm,nicolas',UID+',invalid',UID+','+OTHER+','+THIRD]){
  const f=fixture({env:{SPEAKING_ALLOWED_USER_IDS:raw}}),server=f.load('src/modules/ParentAccess/speakingAccess.ts');
  assert.equal(await server.getSpeakingAccess(),false);assert.equal((await server.speakingRequestContext(f.request())).allowed,false);assert.deepEqual(f.calls,[]);
 }
});
test('only fresh active verified configured access to the exact UUID can show speaking, never metadata',async()=>{
 for(const access of [verified,{...verified,userId:OTHER}])assert.equal(await fixture({access}).load('src/modules/ParentAccess/speakingAccess.ts').getSpeakingAccess(),true);
 for(const access of [{...verified,configured:false},{...verified,active:false},{...verified,status:'inactive'},{...verified,status:'unverified'},{...verified,status:'unavailable'},{...verified,userId:THIRD},{...verified,userId:null},{...verified,userId:'gm',email:'gm@example.test',user_metadata:{name:'gm',role:'gm'}}])assert.equal(await fixture({access}).load('src/modules/ParentAccess/speakingAccess.ts').getSpeakingAccess(),false);
 assert.equal(await fixture({throwAuth:true}).load('src/modules/ParentAccess/speakingAccess.ts').getSpeakingAccess(),false);
});
test('capability endpoint returns only a boolean and private/no-store, preserving refreshed HttpOnly cookies',async()=>{
 for(const access of [verified,{...verified,userId:THIRD}]){
  const f=fixture({access,refresh:true}),response=await f.load('src/app/parents/speaking-access/route.ts').GET(f.request());
  assert.deepEqual(await response.json(),{allowed:access.userId===UID});assert.match(response.headers.get('cache-control'),/private.*no-store/);assert.equal(response.headers.get('referrer-policy'),'no-referrer');assert.match(response.headers.get('vary'),/Cookie/);
  const cookie=response.cookies.get('sb-synthetic-project-auth-token.0');assert.equal(cookie.value,'synthetic-refresh');assert.equal(cookie.httpOnly,true);
  assert.ok(!f.calls.some(call=>call[0]==='upstream'));
 }
});
test('server component requirement gives a real 404 without trusting headers, a login name or client flags',async()=>{
 const denied=fixture({access:{...verified,userId:THIRD}});await assert.rejects(denied.load('src/modules/ParentAccess/speakingAccess.ts').requireSpeakingAccess(),error=>error.status===404);
 const allowed=fixture();assert.equal(await allowed.load('src/modules/ParentAccess/speakingAccess.ts').requireSpeakingAccess(),undefined);
 const dirs=['speaking-questions','speaking-settings','mission-scene','cave-rescue','companion-help','companion-motion'];
 for(const dir of dirs)assert.match(read('src/app/labs/'+dir+'/layout.tsx'),['cave-rescue','companion-help'].includes(dir)?/<SpeakingOnlyLayout coinMission>/:/<SpeakingOnlyLayout>/,dir);
 assert.match(read('src/app/labs/cave-rescue/layout.tsx'),/export const metadata/,'preserve existing cave metadata');
 assert.doesNotMatch(read('src/app/labs/layout.tsx'),/SpeakingOnlyLayout/,'ordinary game/equipment/sync/phrase pages remain available');
});
test('production rejects removed review pages before checking the account',async()=>{
 const f=fixture(),proxy=f.load('src/proxy.ts').proxy;
 for(const path of ['/labs/speech-preview','/labs/speaking-motion','/labs/hero-equipment','/labs/transaction-check/integration']){
  const reply=await proxy(f.request(path));
  assert.equal(reply.status,404,path);
  assert.match(reply.headers.get('cache-control'),/no-store/,path);
 }
 assert.deepEqual(f.calls,[]);
});
test('the dedicated coin pilot can see live game missions without expanding the legacy API allowlist',async()=>{
 const env={SPEAKING_ALLOWED_USER_IDS:OTHER,SKYSPRIG_SPEAKING_COIN_ENABLED:'1',SKYSPRIG_SPEAKING_COIN_PILOT_USER_ID:UID,SKYSPRIG_OPERATOR_ENABLED:'1',SKYSPRIG_OPERATOR_USER_ID:UID};
 const f=fixture({env});
 const capability=await f.load('src/app/parents/speaking-access/route.ts').GET(f.request());
 assert.deepEqual(await capability.json(),{allowed:true});
 const legacy=await f.load('src/app/api/realtime/route.ts').POST(f.request('/api/realtime',{method:'POST',body:'synthetic'}));
 assert.equal(legacy.status,404);
 const other=fixture({env,access:{...verified,userId:THIRD}});
 assert.deepEqual(await (await other.load('src/app/parents/speaking-access/route.ts').GET(other.request())).json(),{allowed:false});
});
test('API denies unauthorized and unconfigured callers before runtime checks, body processing or paid requests',async()=>{
 for(const options of [{access:{...verified,userId:THIRD}},{env:{SPEAKING_ALLOWED_USER_IDS:''}}]){
  const f=fixture(options),request=f.request('/api/realtime',{method:'POST',headers:{'x-mission-id':'synthetic-fixed-mission','x-cloud-parent-id':UID},body:'synthetic-sdp'});
  const response=await f.load('src/app/api/realtime/route.ts').POST(request);assert.equal(response.status,404);assert.deepEqual(await response.json(),{error:'Not found'});assert.ok(!f.calls.some(call=>call[0]==='upstream'));assert.match(response.headers.get('cache-control'),/no-store/);
 }
});
test('an entitled account does not bypass production/network voice shutdown or start any paid session',async()=>{
 const f=fixture({refresh:true,env:{OPENAI_API_KEY:'synthetic-not-used'}}),response=await f.load('src/app/api/realtime/route.ts').POST(f.request('/api/realtime',{method:'POST',headers:{'x-mission-id':'synthetic-fixed-mission'},body:'synthetic-sdp'}));
 assert.equal(response.status,503);assert.ok(!f.calls.some(call=>call[0]==='upstream'));assert.match(response.headers.get('set-cookie'),/synthetic-refresh/);
});
test('only a verified allowed local account reaches the existing mission gate; upstream errors never leak raw bodies',async()=>{
 const f=fixture({upstreamStatus:502,env:{NODE_ENV:'development',CLOUD_ISLAND_NETWORK_PREVIEW:undefined,OPENAI_API_KEY:'synthetic-not-a-real-key'}}),response=await f.load('src/app/api/realtime/route.ts').POST(f.request('/api/realtime',{method:'POST',headers:{'x-mission-id':'synthetic-fixed-mission',Origin:'http://localhost:3000'},body:'synthetic-sdp'}));
 assert.equal(response.status,502);assert.equal(f.calls.filter(call=>call[0]==='upstream').length,1);assert.ok(!JSON.stringify(f.calls.filter(call=>call[0]==='log')).includes('private upstream body'));assert.ok(!JSON.stringify(await response.json()).includes('synthetic-not-a-real-key'));
});
test('client capability requests are same-origin and fail closed on malformed results, redirects, errors and timeout',async()=>{
 let options;assert.equal(await policy.readSpeakingAccess(async(url,request)=>{assert.equal(url,'/parents/speaking-access');options=request;return new Response(JSON.stringify({allowed:true}));}),true);
 assert.equal(options.credentials,'same-origin');assert.equal(options.cache,'no-store');assert.equal(options.redirect,'error');
 for(const body of [{allowed:false},{allowed:'true'},{allowed:true,userId:UID},[],null])assert.equal(await policy.readSpeakingAccess(async()=>new Response(JSON.stringify(body))),false);
 assert.equal(await policy.readSpeakingAccess(async()=>{throw Error('network');}),false);
 assert.equal(await policy.readSpeakingAccess(async()=>new Response('{}',{status:403})),false);
 assert.equal(await policy.readSpeakingAccess(()=>new Promise(()=>{}),{timeoutMs:5}),false);
 const controller=new AbortController();controller.abort();assert.equal(await policy.readSpeakingAccess(()=>{throw Error('Must not fetch');},{signal:controller.signal}),false);
});
function events(){
 const handlers=new Map();
 return{addEventListener(name,handler){if(!handlers.has(name))handlers.set(name,new Set());handlers.get(name).add(handler);},removeEventListener(name,handler){handlers.get(name)?.delete(handler);},fire(name,event={}){for(const handler of handlers.get(name)||[])handler(event);}};
}
async function settle(){await new Promise(resolve=>setImmediate(resolve));}
function lifecycleFixture({hidden=false,fetcher}={}){
 const win=events(),doc=Object.assign(events(),{hidden}),values=[],requests=[],channel={onmessage:null,close(){this.closed=true;}};
 const api=policy.createSpeakingAccessLifecycle({window:win,document:doc,onAllowed:value=>values.push(value),channelFactory:name=>{assert.equal(name,parentLifecycle.PARENT_AUTH_CHANNEL);return channel;},fetcher:fetcher??((_url,settings)=>new Promise(resolve=>requests.push({resolve,settings}))),timeoutMs:100});
 return{win,doc,values,requests,channel,api};
}
test('capability lifecycle starts hidden, revokes on blur, and never accepts a stale response',async()=>{
 const f=lifecycleFixture();assert.ok(f.values.every(value=>value===false));assert.equal(f.requests.length,1);
 f.win.fire('blur');f.requests[0].resolve(new Response('{"allowed":true}'));await settle();assert.equal(f.values.at(-1),false);
 f.win.fire('focus');assert.equal(f.requests.length,2);f.requests[1].resolve(new Response('{"allowed":true}'));await settle();assert.equal(f.values.at(-1),true);
 f.doc.hidden=true;f.doc.fire('visibilitychange');assert.equal(f.values.at(-1),false);f.doc.hidden=false;f.doc.fire('visibilitychange');assert.equal(f.requests.length,3);f.requests[2].resolve(new Response('{"allowed":true}'));await settle();assert.equal(f.values.at(-1),true);f.api.destroy();
});
test('generic auth channel/storage transitions permanently hide this document until reload, without reading values',async()=>{
 for(const transition of ['channel','storage','clear']){
  const f=lifecycleFixture();f.requests[0].resolve(new Response('{"allowed":true}'));await settle();assert.equal(f.values.at(-1),true);
  if(transition==='channel')f.channel.onmessage({data:{type:'parent-auth-change'}});else f.win.fire('storage',{key:transition==='clear'?null:parentLifecycle.PARENT_AUTH_CHANGE_KEY,get newValue(){throw Error('Never read event values');}});
  assert.equal(f.values.at(-1),false);const count=f.requests.length;f.win.fire('focus');f.win.fire('pageshow');await f.api.verify();assert.equal(f.requests.length,count);f.api.destroy();assert.equal(f.channel.closed,true);
 }
});
test('initially hidden pages do not fetch until visible; pagehide/destroy cannot restore a late capability',async()=>{
 const f=lifecycleFixture({hidden:true});assert.equal(f.requests.length,0);assert.equal(f.values.at(-1),false);f.doc.hidden=false;f.doc.fire('visibilitychange');assert.equal(f.requests.length,1);f.win.fire('pagehide');f.api.destroy();f.requests[0].resolve(new Response('{"allowed":true}'));await settle();assert.ok(f.values.every(value=>value===false));
});
