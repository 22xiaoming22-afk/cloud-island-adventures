import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {PGlite} from '@electric-sql/pglite';
import {createOpsReporter,validOpsMetric} from '../outputs/sky-island-preview/rig/opsMetrics.mjs';

const moderator='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const player='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const session='11111111-1111-4111-8111-111111111111';
const playerSession='22222222-2222-4222-8222-222222222222';
const require=createRequire(import.meta.url);
const source=name=>readFile(new URL('../'+name,import.meta.url),'utf8');

test('database aggregates duplicate events without exposing accounts or touching speaking transactions',async()=>{
 const db=new PGlite();
 const claims=async(id,sid,role='authenticated')=>{
  await db.exec('reset role');
  await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:id,session_id:sid})]);
  await db.exec('set role '+role);
 };
 const record=(event,subject,device='none')=>db.query('select public.ops_record_insight($1,$2,$3)',[event,subject,device]);
 const report=async()=> (await db.query('select public.ops_read_insights() as report')).rows[0].report;
 try{
  await db.exec(`
   create role anon nologin; create role authenticated nologin; create role service_role nologin;
   create schema auth; create schema private; grant usage on schema private,auth to authenticated;
   create table auth.users(id uuid primary key,email text,created_at timestamptz not null default now(),email_confirmed_at timestamptz,deleted_at timestamptz,is_anonymous boolean);
   create table auth.sessions(id uuid primary key,user_id uuid references auth.users,not_after timestamptz);
   create table public.parent_access(user_id uuid primary key references auth.users,state text);
   create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
   create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;
   insert into auth.users values
    ('${moderator}','owner@example.test',now()-interval '10 days',now(),null,false),
    ('${player}','player@example.test',now(),now(),null,false);
   insert into auth.sessions values ('${session}','${moderator}',null),('${playerSession}','${player}',null);
   insert into public.parent_access values ('${moderator}','active'),('${player}','active');
  `);
  for(const file of ['20261116154005_operator_readiness','20261119034035_speaking_coin_wallet','20261119133813_speaking_coin_management','20261124075322_ops_game_insights']){
   await db.exec(await source('supabase/migrations/'+file+'.sql'));
  }
  await db.query('insert into private.ops_admin values($1,false)',[moderator]);
  await claims(player,playerSession);
  await assert.rejects(()=>record('trail_start','1'),{code:'42501'});
  await db.exec('reset role');
  await db.query('insert into private.ops_insight_policy values(true,true)');
  await db.query('insert into private.speaking_coin_wallet(user_id,balance) values($1,3)',[player]);
  const receipt='88888888-8888-4888-8888-888888888888';
  await db.query("insert into private.speaking_coin_event(actor_id,request_id,user_id,kind,delta) values($1,$3,$2,'grant',5),($2,$3,$2,'unlock',-1),($2,gen_random_uuid(),$2,'unlock',-1)",[moderator,player,receipt]);
  await db.query("insert into private.speaking_coin_event(actor_id,request_id,user_id,kind,delta,recorded_at) values($1,gen_random_uuid(),$2,'grant',99,now()-interval '9 days')",[moderator,player]);
  await db.query("insert into private.speaking_coin_run(user_id,mission_key,turn_count,next_turn,completed_at) values($1,'sample-a',3,3,now()),($1,'sample-b',3,1,null)",[player]);
  await db.query("insert into private.ops_insight_daily values($1,((now() at time zone 'Asia/Taipei')::date-35),'trail_start','40','none')",[player]);
  await claims(player,playerSession);
  await assert.rejects(report,{code:'42501'});
  await assert.rejects(()=>db.query('select user_id from private.ops_insight_daily'),{code:'42501'});
  await assert.rejects(()=>record('trail_start','email@example.test'),{code:'22023'});
  await assert.rejects(()=>record('trail_start','41'),{code:'23514'});
  for(const event of ['trail_start','trail_done','trail_retry','trail_retry'])await record(event,'1');
  await record('trail_start','2');await record('journey_lobby','first');await record('journey_island','first');
  await record('load_slow','cave','large-touch');await record('load_slow','cave','keyboard');
  await record('save_failed','room','large-touch');
  await claims(moderator,'no-session');await assert.rejects(report,{code:'42501'});
  await claims(moderator,session,'anon');await assert.rejects(()=>record('trail_start','1'),{code:'42501'});
  await claims(moderator,session);
  await record('trail_start','1');
  const summary=await report();
  assert.deepEqual(summary.trail,[{level:1,started:2,completed:1,retried:1},{level:2,started:1,completed:0,retried:0}]);
  assert.deepEqual(summary.journey,{lobby:1,island:1,task:0});
  assert.deepEqual(summary.coins,{granted:5,spent:2,unlocked:2,completed:1});
  assert.equal(summary.top.length,3);assert.ok(summary.top.every(row=>row.affected===1));
  assert.equal(summary.health.length,3);
  assert.doesNotMatch(JSON.stringify(summary),/@|bbbbbbbb|aaaaaaaa|sample-a/);
  await db.exec('reset role');
  assert.equal((await db.query('select balance from private.speaking_coin_wallet')).rows[0].balance,3);
  assert.equal((await db.query("select count(*)::int as n from private.ops_insight_daily where subject='40'")).rows[0].n,0);
  // Apply the new catalog to a database with live-format, old display-number events.
  await db.exec('create table private.online_questions(question_id text primary key,answer_id text,choices jsonb,previous_id text)');
  await claims(player,playerSession);
  await record('trail_start','7');
  await record('trail_retry','7');
  await db.exec('reset role');
  await db.exec(await source('supabase/migrations/20261124122135_lantern_trail_fifty.sql'));
  await claims(player,playerSession);
  await record('trail_start','story-trail-4');
  await record('trail_done','story-trail-4');
  for(const id of [41,42,43,44,45,46,47,48,49,50])await record('trail_start','story-trail-'+id);
  await assert.rejects(()=>record('trail_start','story-trail-51'),{code:'23514'});
  await claims(moderator,session);
  const revised=(await report()).trail;
  assert.deepEqual(revised.find(row=>row.level===9),{level:9,started:1,completed:1,retried:1});
  assert.deepEqual(revised.filter(row=>![1,2,9].includes(row.level)).map(row=>row.level),[7,8,11,14,17,22,25,31,36,43]);
  await db.exec('reset role');
  await db.query('update private.ops_insight_policy set collection_enabled=false');
  await claims(player,playerSession);await assert.rejects(()=>record('trail_start','3'),{code:'42501'});
  const ts=require('typescript'),React=require('react');
  const compiled=ts.transpileModule(await source('src/app/parents/operations/InsightsPanel.tsx'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS}}).outputText;
  const panel={exports:{}};
  new Function('require','module','exports',compiled)(name=>name.endsWith('.css')?{default:{}}:require(name),panel,panel.exports);
  const html=require('react-dom/server').renderToStaticMarkup(React.createElement(panel.exports.default,{data:summary}));
  assert.match(html,/最近 7 天/);assert.match(html,/第 1 關/);assert.match(html,/已扣除：2 枚/);assert.match(html,/大螢幕觸控/);
  assert.equal((html.match(/<details>/g)||[]).length,4);
 }finally{await db.close();}
});

test('browser reporter sends only a validated, bodyless signal and stops when the account changes',async()=>{
 let generation='a';
 const sent=[],win={screen:{width:1180,height:820},matchMedia:()=>({matches:true})};
 const reporter=createOpsReporter(win,true,async(url,init)=>{sent.push({url,init});return {ok:true};},()=>({getItem:()=>generation}));
 reporter.capture('trail_start','7');reporter.capture('trail_start','7');
 reporter.capture('trail_retry','email@example.test');
 reporter.issue('disconnect','cave');
 generation='b';reporter.capture('journey_task','first');
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(sent.length,2);
 assert.deepEqual(sent.map(s=>s.init.headers['x-skysprig-event']),['trail_start:7:none','disconnect:cave:large-touch']);
 assert.ok(sent.every(s=>s.url==='/api/operations/insights'&&!('body' in s.init)&&s.init.credentials==='same-origin'));
 assert.equal(validOpsMetric('save_failed','room','small-touch'),true);
 assert.equal(validOpsMetric('trail_done','41','none'),false);
});

for(const [routeName,flag,header,value,rpc,payloadFields] of [
 ['insights','SKYSPRIG_OPERATIONS_INSIGHTS_ENABLED','x-skysprig-event','journey_lobby:first:none','ops_record_insight',{event_kind:'journey_lobby',subject:'first',device_class:'none'}],
 ['activity','SKYSPRIG_ACTIVITY_ENABLED','x-skysprig-area','cave','ops_record_presence',{place:'cave'}],
]){
 test(routeName+' accepts production-style empty streams and rejects unexpected data',async()=>{
  const ts=require('typescript'),calls=[];
  const compile=text=>ts.transpileModule(text,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
  const bodyModule={exports:{}};
  new Function('require','module','exports',compile(await source('src/modules/Operations/emptyBody.ts')))(require,bodyModule,bodyModule.exports);
  const code=compile(await source('src/app/api/operations/'+routeName+'/route.ts'));
  const api={exports:{}};
  const base='https://ops.example.test',env={SKYSPRIG_OPERATOR_ENABLED:'1',[flag]:'1'};
  let allowed=false;
  new Function('require','module','exports','process',code)(name=>{
   if(name==='@/modules/ParentAccess/requests')return {
    privateParentResponse:r=>r,parentRequestContext:async()=>({
     config:{configured:true,siteUrl:base},finish:r=>r,
     client:{rpc:async(...args)=>{calls.push(args);return allowed?{data:true,status:200,error:null}:{data:null,status:401,error:{code:'42501'}};}},
    }),
   };
   if(name==='@/modules/Operations/emptyBody')return bodyModule.exports;
   if(name.endsWith('/opsMetrics.mjs'))return {validOpsMetric};
   return require(name);
  },api,api.exports,{env});
  const payload={method:'POST',headers:{origin:base,[header]:value,'content-length':'0'}};
  const invoke=init=>api.exports.POST(new Request(base+'/api/operations/'+routeName,init));
  const empty=()=>new ReadableStream({start(controller){controller.close();}});
  const bytes=()=>new ReadableStream({start(controller){controller.enqueue(new Uint8Array([1]));controller.close();}});
  assert.equal((await invoke({...payload,body:empty(),duplex:'half'})).status,403);
  allowed=true;
  assert.equal((await invoke({...payload,body:empty(),duplex:'half'})).status,200);
  const {headers,...rest}=payload,{['content-length']:_length,...streamHeaders}=headers;
  assert.equal((await invoke({...rest,headers:streamHeaders,body:bytes(),duplex:'half'})).status,400);
  assert.equal((await invoke({...payload,headers:{...headers,'content-length':'1'},body:'x'})).status,400);
  assert.equal((await invoke({...payload,headers:{...headers,origin:'https://other.example.test'}})).status,403);
  assert.deepEqual(calls,[[rpc,payloadFields],[rpc,payloadFields]]);
 });
}
