import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import * as policy from '../src/modules/ParentAccess/policy.mjs';
import * as recording from '../src/modules/AdultTrial/trial.mjs';
import {demoCoinAccounts,createCoinFixture} from './speaking-coin-fixture.mjs';
import {realCoinMission} from './speaking-coins-catalog.mjs';
import {randomUUID as newReceipt,X509Certificate} from 'node:crypto';

const require=createRequire(import.meta.url),ts=require('typescript'),{NextRequest,NextResponse}=require('next/server');
const root=fileURLToPath(new URL('../',import.meta.url));
const {operator,learner}=demoCoinAccounts;
const nonce='d0000001-0000-4000-8000-000000000001';
const origin='https://synthetic.example';
export function mockRoute({enabled='1',pilot=operator.id,owner=operator.id,actor=operator,active=true,rpc,db,judge,voice='1',voiceKey='fixture-only',pg,managed='0'}={}){
 const env={NODE_ENV:'production',CLOUD_ISLAND_NETWORK_PREVIEW:'1',CLOUD_ISLAND_SITE_URL:origin,
  SUPABASE_URL:'https://synthetic-project.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic_1234567890',
  SKYSPRIG_OPERATOR_ENABLED:'1',SKYSPRIG_OPERATOR_USER_ID:owner,SKYSPRIG_SPEAKING_COIN_ENABLED:enabled,SKYSPRIG_SPEAKING_COIN_PILOT_USER_ID:pilot,
  SKYSPRIG_SPEAKING_COIN_MANAGEMENT_ENABLED:managed,
  SKYSPRIG_SPEAKING_COIN_DATABASE_URL:'synthetic-coin-cookie-key',SKYSPRIG_SPEAKING_COIN_VOICE_ENABLED:voice,OPENAI_API_KEY:voiceKey};
 const calls=[],cache=new Map();
 const client={rpc:async(name,args)=>{calls.push({name,args});return await rpc?.(name,args)??{data:{balance:3},error:null};}};
 function load(relative){
  if(cache.has(relative))return cache.get(relative);
  const filename=path.join(root,relative),module={exports:{}};
  cache.set(relative,module.exports);
  const source=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
  const dependencies=name=>{
   if(name==='server-only')return{};
   if(name==='next/server')return{NextRequest,NextResponse};
   if(name==='node:crypto')return require(name);
   if(name==='postgres'&&pg)return pg;
   if(name==='./policy.mjs')return policy;
   if(name.endsWith('/speakingPolicy.mjs'))return {speakingUserAllowed:(id,allowed)=>allowed===id};
   if(name.endsWith('/coinMissionCatalog'))return {coinMission:realCoinMission};
   if(name.endsWith('/coinDatabase'))return {coinBackend:()=>db};
   if(name.endsWith('/usageMeter'))return {REALTIME_MODEL:'synthetic'};
   if(name.endsWith('/trial.mjs'))return recording;
   if(name.endsWith('/judge.mjs'))return {judge:judge??(()=>{throw Error('Provider must not be called');})};
   if(name==='./server'||name==='@/modules/ParentAccess/server')return{
    createParentServerClient:async()=>client,getParentAccess:async()=>({active,userId:actor.id,email:actor.email}),
   };
   if(name.startsWith('@/'))return load('src/'+name.slice(2)+'.ts');
   throw Error('Unexpected dependency '+name);
  };
  vm.runInNewContext(source,{module,exports:module.exports,require:dependencies,process:{env},URL,URLSearchParams,TextDecoder,Uint8Array,Buffer,fetch(){throw Error('Network forbidden');}},{filename});
  return module.exports;
 }
 const form=(path,body,headers={})=>{
  const merged=new Headers({Origin:origin,'Content-Type':'application/x-www-form-urlencoded'});
  for(const [field,value] of Object.entries(headers))merged.set(field,value);
  return load('src/app/api/operations/'+path+'/route.ts').POST(new NextRequest(origin+'/api/operations/'+path,{method:'POST',body,headers:merged}));
 };
 const post=(body='amount=3&requestId='+nonce,headers={})=>form('speaking-coins',body,headers);
 const manage=(params,headers={})=>form('speaking-management',new URLSearchParams(params).toString(),headers);
 let cookie='';
 const game=(mission,{method='GET',headers={},body}={})=>load('src/app/api/speaking-coins/route.ts')[method](
  new NextRequest(origin+'/api/speaking-coins?mission='+encodeURIComponent(mission),{method,body,
   headers:{Origin:origin,Cookie:cookie,'x-coin-mission':mission,...headers}}));
 const consent=async(mission,headers={})=>{
  const result=await game(mission,{method:'POST',headers:{'x-coin-action':'consent','x-coin-request':newReceipt(),'x-coin-consent':'speech-judging-v1',...headers}});
  if(result.ok)cookie=result.headers.get('set-cookie').split(';')[0];
  return result;
 };
 return{post,manage,calls,game,load,consent};
}

test('coin grant HTTP endpoint fails closed outside the explicitly verified pilot',async()=>{
 for(const options of [{enabled:'0'},{pilot:operator.id+','+learner.id},{owner:learner.id},{actor:learner},{active:false}]){
  const f=mockRoute(options),r=await f.post();
  assert.equal(r.status,404);assert.equal(f.calls.length,0);assert.match(r.headers.get('cache-control'),/no-store/);
 }
});

test('managed route keeps administrator grants, voice permission and wallet transactions independent',async()=>{
 const f=await createCoinFixture({allowed:[operator]});
 const mission='cave-moss-den-level-6',find={action:'find',email:learner.email};
 const execute=(actor,name,args,options={})=>f.execute(actor,'select '+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') as value',args,options.role,options.sid);
 const calls={
  ops_speaking_coin_find:a=>[a.p_email],ops_speaking_voice_set:a=>[a.target,a.enabled,a.expected],
  ops_speaking_coin_grant_managed:a=>[a.target,a.amount,a.receipt],
  speaking_coin_voice_allowed:()=>[],speaking_coin_status:a=>[a.p_mission],
 };
 const rpc=actor=>async(name,args)=>{
  try{return {data:await execute(actor,'public.'+name,calls[name](args)),error:null};}
  catch(error){return {data:null,error};}
 };
 const backend=(name,args)=>execute(learner,'private.'+name,args,{role:'skysprig_coin'});
 let providers=0;
 const db={ready:async()=>true,start:(...args)=>backend('speaking_coin_start_backend',args),
  reserve:(...args)=>backend('speaking_coin_reserve_backend',args),finish:(...args)=>backend('speaking_coin_finish_backend',args)};
 const admin=mockRoute({managed:'1',rpc:rpc(operator)});
 const player=mockRoute({managed:'1',actor:learner,rpc:rpc(learner),db,judge:async()=>{providers++;return false;}});
 const manage=async fields=>{
  const response=await admin.manage(fields);
  assert.equal(response.status,200);
  assert.match(response.headers.get('cache-control'),/no-store/);
  return (await response.json()).account;
 };
 const voice=async(enabled,expected)=>manage({action:'permission',target:learner.id,enabled,expected});
 const start=()=>player.game(mission,{method:'POST',headers:{'x-coin-action':'start','x-coin-request':newReceipt()}});
 try{
  await f.db.exec(fs.readFileSync(path.join(root,'supabase/migrations/20261119133813_speaking_coin_management.sql'),'utf8'));
  assert.equal(await execute(operator,'public.speaking_coin_voice_allowed',[]),true,'existing pilot retained');
  assert.equal((await mockRoute().manage(find)).status,404,'off unless explicitly enabled');
  assert.equal((await admin.manage(find,{Origin:'https://other.example'})).status,403);
  assert.equal((await admin.manage({...find,target:learner.id})).status,400);
  assert.equal((await player.manage(find)).status,404);
  assert.equal(admin.calls.length,0);
  await assert.rejects(()=>execute(learner,'public.ops_speaking_coin_find',[operator.email]),{code:'42501'});
  await assert.rejects(()=>execute(operator,'public.ops_speaking_voice_set',[learner.id,true,false],{sid:newReceipt()}),{code:'42501'});
  await assert.rejects(()=>execute(undefined,'public.ops_speaking_coin_find',[operator.email],{role:'anon'}),{code:'42501'});
  assert.deepEqual(await manage({...find,email:learner.email.toUpperCase()}),{id:learner.id,email:learner.email,voiceEnabled:false,balance:0,grants:[]});
  assert.equal(await manage({...find,email:'no-match@example.test'}),null);
  const receipt=newReceipt(),grant={action:'grant',target:learner.id,amount:'3',receipt};
  const minted=await manage(grant);
  assert.equal(minted.balance,3);assert.equal(minted.voiceEnabled,false);
  assert.deepEqual(minted.grants.map(({id,amount,by})=>({id,amount,by})),[{id:receipt,amount:3,by:operator.email}]);
  assert.deepEqual((await manage(grant)).grants,minted.grants);
  assert.equal((await admin.manage({...grant,amount:'4'})).status,400);
  assert.equal((await player.game(mission)).status,404);
  assert.equal((await start()).status,404);
  await assert.rejects(()=>f.open(learner,mission,4,newReceipt()),{code:'42501'});
  const enabled=await voice('1','0');assert.equal(enabled.voiceEnabled,true);assert.equal(enabled.balance,3);
  assert.equal(enabled.grants.length,1);
  assert.equal((await admin.manage({action:'permission',target:learner.id,enabled:'1',expected:'0'})).status,409);
  await assert.rejects(()=>execute(learner,'public.ops_speaking_coin_grant_managed',[learner.id,4,newReceipt()]),{code:'42501'});
  assert.equal((await start()).status,403,'must still explicitly consent');
  assert.equal((await player.consent(mission)).status,200);
  const opened=await (await start()).json();
  assert.equal(opened.state,'opened');assert.equal(opened.balance,2);
  const pcm=Buffer.alloc(18000);for(let i=0;i<pcm.length;i+=2)pcm.writeInt16LE(350,i);
  const answer=()=>player.game(mission,{method:'POST',headers:{'x-coin-action':'answer','x-coin-request':newReceipt(),
   'x-coin-run':opened.id,'x-coin-turn':'0','content-type':'application/octet-stream'},body:pcm});
  assert.equal((await (await answer()).json()).state,'retry');assert.equal(providers,1);
  const revoked=await voice('0','1');assert.equal(revoked.voiceEnabled,false);assert.equal(revoked.balance,2);
  assert.equal(revoked.grants.length,1);
  assert.equal((await answer()).status,404);assert.equal((await start()).status,404);assert.equal(providers,1);
  await assert.rejects(()=>backend('speaking_coin_reserve_backend',[learner.id,mission,opened.id,0,newReceipt()]),{code:'42501'});
  assert.equal((await voice('1','0')).balance,2);
  const resumed=await (await start()).json();
  assert.equal(resumed.state,'resumed');assert.equal(resumed.balance,2);assert.equal(resumed.id,opened.id);
  assert.equal((await f.db.query("select count(*)::int as n from private.speaking_coin_access where can_grant")).rows[0].n,1);
  assert.deepEqual((await f.db.query('select enabled,actor_id from private.speaking_coin_voice_event where user_id=$1 order by id',[learner.id])).rows,
   [true,false,true].map(enabled=>({enabled,actor_id:operator.id})));
  await assert.rejects(()=>f.execute(learner,'select enabled from private.speaking_coin_voice_event'),{code:'42501'});
 }finally{await f.db.close();}
});
test('coin grant only accepts a bounded same-origin form with no target account in the request',async()=>{
 const f=mockRoute();
 const valid='amount=3&requestId='+nonce;
 for(const [form,headers,status] of [[valid,{Origin:'https://other.example'},403],[valid,{'Content-Type':'text/plain'},415],
  [valid+'&target_user='+learner.id,{},400],[valid+'&amount=5',{},400],[valid.replace('amount=3','amount=1001'),{},400],
  [valid.replace(nonce,'invalid'),{},400],['x'.repeat(8193),{},413]]){
  assert.equal((await f.post(form,headers)).status,status);assert.equal(f.calls.length,0);
 }
});
test('endpoint binds a synthetic save-free grant to the operator and repeats a receipt only once',async()=>{
 const f=await createCoinFixture({allowed:[operator]});
 try{
  const mock=mockRoute({rpc:async(name,args)=>{
   assert.equal(name,'ops_speaking_coin_grant');
   assert.equal(args.target_user,operator.id);
   try{return{data:await f.grant(operator,args.target_user,args.amount,args.grant_request),error:null};}
   catch(error){return{data:null,error};}
  }});
  for(let replay=0;replay<2;replay++){
   const r=await mock.post();assert.equal(r.status,200);assert.deepEqual(await r.json(),{ok:true,balance:3});
  }
  assert.equal((await f.status(operator,'wallet-overview')).balance,3);
  await assert.rejects(()=>f.status(learner,'wallet-overview'),{code:'42501'});
  assert.equal((await f.db.query("select count(*)::int as n from private.speaking_coin_event where kind='grant'")).rows[0].n,1);
 }finally{await f.db.close();}
});

test('game does not advertise readiness or debit with no real coin connection or voice configuration',async()=>{
 const mission='island-water-level-4';
 const open={method:'POST',headers:{'x-coin-action':'start','x-coin-request':nonce}};
 for(const state of ['disconnected','wrong-role','closed','empty-key','good']){
  let probes=0,writes=0;
  const db={
   ready:async()=>{probes++;if(state==='disconnected')throw Error('fixture peer closed');return state!=='wrong-role';},
   start:async()=>{writes++;return{state:'opened'};},
  };
  const f=mockRoute({db,voice:state==='closed'?'0':'1',voiceKey:state==='empty-key'?'   ':'fixture-only'});
  const status=await f.game(mission);
  if(state==='disconnected')assert.equal(status.status,503);
  else assert.equal((await status.json()).ready,state==='good');
  assert.equal((await f.consent(mission)).status,state==='good'?200:503);
  assert.equal((await f.game(mission,open)).status,state==='good'?200:['disconnected','wrong-role'].includes(state)?403:503);
  assert.equal(writes,state==='good'?1:0);
  assert.equal(probes,state==='closed'||state==='empty-key'?0:state==='good'?3:2);
 }
});

test('the actual backend readiness query requires all grants on the dedicated role',async()=>{
 const f=await createCoinFixture();
 try{
  const ref='a'.repeat(20);
  const config={SUPABASE_URL:`https://${ref}.supabase.co`,SKYSPRIG_SPEAKING_COIN_DATABASE_URL:
   `postgresql://skysprig_coin.${ref}:${'x'.repeat(32)}@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres?sslmode=verify-full`};
  let identity='skysprig_coin',queries=0;
  const app=mockRoute({pg:options=>{
   assert.equal(options.ssl.rejectUnauthorized,true);
   const ca=new X509Certificate(options.ssl.ca);
   assert.equal(ca.ca,true);
   assert.match(ca.subject,/CN=Supabase Root 2021 CA/);
   assert.equal(ca.checkIssued(ca)&&ca.verify(ca.publicKey),true);
   assert.equal(options.prepare,false);
   return async([sql])=>{
    queries++;
    return [{ready:await f.execute(operator,`select check_grants.ready as value from (${sql}) check_grants`,[],identity)}];
   };
  }});
  const {coinBackend}=app.load('src/modules/Speaking/coinDatabase.ts');
  assert.equal(coinBackend({...config,SKYSPRIG_SPEAKING_COIN_DATABASE_URL:config.SKYSPRIG_SPEAKING_COIN_DATABASE_URL.replace('skysprig_coin','postgres')}),null);
  const db=coinBackend(config);
  assert.equal(await db.ready(),true);
  identity='authenticated';
  assert.equal(await db.ready(),false);
  identity='skysprig_coin';
  await f.db.exec('revoke execute on function private.speaking_coin_finish_backend(uuid,uuid,boolean) from skysprig_coin');
  assert.equal(await db.ready(),false);
  assert.equal(queries,3);
 }finally{await f.db.close();}
});

test('real game routes: admin grant, start in every world, wrong answer and reconnect with no additional charge',async()=>{
 const f=await createCoinFixture({allowed:[operator]});
 try{
  const execute=(sql,args)=>f.execute(operator,sql,args,'skysprig_coin');
  const db={
   ready:async()=>await execute("select current_user='skysprig_coin' as value",[])===true,
   start:(user,mission,turns,request,seen)=>execute('select private.speaking_coin_start_backend($1,$2,$3,$4,$5) as value',[user,mission,turns,request,seen]),
   reserve:(user,mission,run,turn,request)=>execute('select private.speaking_coin_reserve_backend($1,$2,$3,$4,$5) as value',[user,mission,run,turn,request]),
   finish:(user,request,ok)=>execute('select private.speaking_coin_finish_backend($1,$2,$3) as value',[user,request,ok]),
  };
  await assert.rejects(()=>execute('select * from private.speaking_coin_wallet'),{code:'42501'});
  await assert.rejects(()=>db.start(learner.id,'cave-moss-den-level-1',3,newReceipt(),null),{code:'42501'});
  let correct=false,checks=0,expectedTurn=null;
  const rpc=async(name,args)=>{
   try{
    const data=name==='ops_speaking_coin_grant'?await f.grant(operator,args.target_user,args.amount,args.grant_request)
     :await f.status(operator,args.p_mission);
    return {data,error:null};
   }catch(error){return{data:null,error};}
  };
  const fixture=mockRoute({db,rpc,judge:async({question,pcm})=>{
   assert.equal(question.id,expectedTurn.id);assert.equal(question.goal,expectedTurn.goal);
   assert.equal(pcm.length,18000);checks++;return correct;
  }});
  const missions=['palace-cultivation-cloud-fox-water-level-4','island-water-level-4','cave-moss-den-level-6','guided-guided-snack-level-1'];
  const balance=async id=>fixture.game(id).then(r=>r.json()).then(x=>x.balance);
  assert.deepEqual(await (await fixture.post('amount=4&requestId='+nonce)).json(),{ok:true,balance:4});
  assert.equal((await mockRoute({actor:learner,db,rpc}).game(missions[0])).status,404);
  assert.equal((await fixture.game('cave-not-a-cave-level-1')).status,400);
  const pcm=Buffer.alloc(18000);for(let i=0;i<pcm.length;i+=2)pcm.writeInt16LE(350,i); // synthetic, never from a microphone
  const request=(action,headers={},body)=>({method:'POST',body,headers:{'x-coin-action':action,'x-coin-request':newReceipt(),...headers}});
  assert.equal((await (await fixture.game(missions[0])).json()).consented,false);
  assert.equal((await fixture.game(missions[0],request('start'))).status,403);
  assert.equal((await fixture.game(missions[0],request('answer',{'content-type':'application/octet-stream'},pcm))).status,403);
  assert.equal(checks,0);
  assert.equal((await fixture.consent(missions[0],{Origin:'https://other.example'})).status,404);
  const permission=await fixture.consent(missions[0]);
  assert.equal(permission.status,200);
  const consentHeader=permission.headers.get('set-cookie');
  assert.match(consentHeader,/HttpOnly/i);
  assert.match(consentHeader,/Secure/i);
  assert.match(consentHeader,/SameSite=strict/i);
  assert.match(consentHeader,/Path=\/api\/speaking-coins/i);
  const badCookie=consentHeader.split(';')[0].replace(/[a-f0-9]$/,ch=>ch==='a'?'b':'a');
  assert.equal((await fixture.game(missions[0],request('start',{Cookie:badCookie}))).status,403);
  assert.equal(await balance(missions[0]),4,'agreeing does not debit the wallet');
  let remaining=4;
  for(const mission of missions){
   assert.equal((await (await fixture.game(mission)).json()).consented,true,'one consent covers later missions');
   const current=realCoinMission(mission);
   const start=(request=newReceipt())=>fixture.game(mission,{method:'POST',headers:{'x-coin-action':'start','x-coin-request':request}}).then(r=>r.json());
   const closed=mockRoute({db,rpc,voice:'0'});
   assert.equal((await closed.game(mission,{method:'POST',headers:{'x-coin-action':'start','x-coin-request':newReceipt()}})).status,503);
   assert.equal(await balance(mission),remaining);
   const [opened,other]=await Promise.all([start(),start()]);
   remaining--;
   assert.equal(opened.id,other.id);
   assert.deepEqual(new Set([opened.state,other.state]),new Set(['opened','resumed']));
   assert.equal(opened.balance,remaining);
   const headers={'x-coin-action':'answer','x-coin-run':opened.id,'content-type':'application/octet-stream'};
   const answer=(turn,request=newReceipt())=>fixture.game(mission,{method:'POST',headers:{...headers,'x-coin-turn':String(turn),'x-coin-request':request},body:pcm}).then(r=>r.json());
   correct=false;expectedTurn=current.turns[0];
   const rejected=newReceipt(),before=checks;
   assert.equal((await answer(0,rejected)).state,'retry');
   assert.equal((await answer(0,rejected)).state,'retry');
   assert.equal(checks,before+1,'repeated receipt must not send another audio evaluation');
   const reloaded=mockRoute({db,rpc});
   assert.deepEqual((await (await reloaded.game(mission)).json()).run,{id:opened.id,nextTurn:0,turnCount:current.turns.length});
   assert.equal((await start()).balance,remaining);
   correct=true;
   for(let turn=0;turn<current.turns.length;turn++){
    expectedTurn=current.turns[turn];
    // Simulate losing the reply: recovery comes from stored server progress.
    const attempt=newReceipt();
    const outcome=await answer(turn,attempt);
    assert.equal(outcome.state,turn===current.turns.length-1?'completed':'next');
    const status=await (await reloaded.game(mission)).json();
    assert.equal(status.balance,remaining);
    assert.equal(turn===current.turns.length-1?status.lastCompleted:status.run.nextTurn,turn===current.turns.length-1?opened.id:turn+1);
   }
  }
  assert.equal((await f.db.query("select count(*)::int as n from private.speaking_coin_event where kind='unlock'")).rows[0].n,4);
 }finally{await f.db.close();}
});

test('island balance reads only the current wallet and works with voice disabled',async()=>{
 const url=origin+'/api/speaking-coins?view=balance';
 for(const [options,status,body] of [
  [{voice:'0',rpc:()=>({data:{balance:0,run:'private'},error:null})},200,{balance:0}],
  [{actor:learner},404,{error:'not_found'}],
  [{rpc:()=>({data:null,error:{code:'unavailable'}})},503,{error:'unavailable'}],
 ]){
  const f=mockRoute(options),r=await f.load('src/app/api/speaking-coins/route.ts').GET(new NextRequest(url));
  assert.equal(r.status,status);assert.deepEqual(await r.json(),body);
  assert.match(r.headers.get('cache-control'),/no-store/);
  assert.deepEqual(f.calls.map(call=>call.name),status===404?[]:['speaking_coin_status']);
 }
});
