import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {PGlite} from '@electric-sql/pglite';
import {createParentSessionLifecycle} from '../src/modules/ParentAccess/parentSession.mjs';
const sql=name=>readFileSync(new URL('../supabase/migrations/'+name+'.sql',import.meta.url),'utf8');

test('only the newest authenticated session can play a single adventure; archives remain untouched',async()=>{
 const db=new PGlite(),uid=randomUUID(),other=randomUUID(),a=randomUUID(),b=randomUUID(),c=randomUUID();
 try{
  await db.exec(`create role anon;create role authenticated;create schema auth;
   create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,is_anonymous boolean default false,raw_user_meta_data jsonb default '{}');
   create table auth.sessions(id uuid primary key,user_id uuid references auth.users,created_at timestamptz not null);
   create function auth.jwt() returns jsonb language sql stable as $$select current_setting('request.jwt.claims',true)::jsonb$$;
   create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;
   grant usage on schema auth to authenticated,anon;`);
  for(const name of ['20261031135733_parent_access','20261101150347_account_cloud_saves','20261102014711_server_progress_authority'])await db.exec(sql(name));
  for(const id of [uid,other]){
   await db.query("insert into auth.users(id,email,email_confirmed_at) values($1,'test@example.invalid',now())",[id]);
   await db.query("insert into public.parent_access(user_id,state,policy_version,consented_at) values($1,'active','fixture',now())",[id]);
   await db.query('insert into private.online_rollout(user_id,enabled) values($1,true)',[id]);
  }
  for(const s of [2,3])await db.query('insert into private.cloud_save_heads values($1,$2,1,$3,now(),current_date,1)',[uid,s,randomUUID()]);
  await db.exec(sql('20261102062324_single_account_adventure'));
  const login=(id,sid,when)=>db.query('insert into auth.sessions values($1,$2,$3)',[sid,id,when]);
  const as=(id,sid,query,args=[])=>db.transaction(async tx=>{
   await tx.exec('set local role authenticated');await tx.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({sub:id,session_id:sid})]);
   return (await tx.query('select '+query+' as value',args)).rows[0].value;
  });
  const session=(id,sid)=>as(id,sid,'public.current_game_session()');
  const read=(sid,s=1)=>as(uid,sid,'public.read_online_progress($1::smallint)',[s]);
  const cmd=(sid,s,rev,intent)=>as(uid,sid,'public.command_online_progress($1::smallint,$2::bigint,$3::uuid,$4::jsonb)',[s,rev,randomUUID(),JSON.stringify(intent)]);
  await login(uid,a,'2026-01-01');await login(other,c,'2026-01-02');
  assert.equal(await session(uid,a),true);assert.equal(await session(other,c),true);
  assert.equal(await session(uid,undefined),false);assert.equal(await session(uid,c),false);
  assert.equal((await cmd(a,1,0,{type:'initialize',policy:'server-progress-v1'})).ok,true);
  assert.deepEqual(await as(uid,a,'public.read_cloud_save(null,null)'),{slots:[]});
  for(const s of [2,3]){
   await assert.rejects(()=>read(a,s),{code:'22023'});
   await assert.rejects(()=>cmd(a,s,0,{type:'initialize',policy:'server-progress-v1'}),{code:'22023'});
   for(const expr of [`public.read_cloud_save(${s}::smallint,null)`,`public.delete_cloud_save(${s}::smallint,1)`,`public.write_cloud_save(${s}::smallint,0,null,null,null)`])await assert.rejects(()=>as(uid,a,expr),{code:'22023'});
  }
  await login(uid,b,'2026-01-03');
  // Even before A's next browser heartbeat, its database commands are denied.
  assert.equal(await session(uid,a),false);await assert.rejects(()=>read(a),{code:'42501'});
  await assert.rejects(()=>cmd(a,1,1,{type:'profile',name:'Old',gender:'boy'}),{code:'42501'});
  await assert.rejects(()=>as(uid,a,'public.read_cloud_save(null,null)'),{code:'42501'});
  await assert.rejects(()=>as(uid,a,'private.single_online_read_impl_core(1::smallint)'),{code:'42501'});
  assert.equal(await session(uid,b),true);
  assert.equal((await cmd(b,1,1,{type:'profile',name:'Cloud',gender:'girl'})).revision,2);
  assert.equal((await read(b)).state.player.name,'Cloud');
  await db.query('delete from auth.sessions where id=$1',[b]);
  assert.equal(await session(uid,b),false);assert.equal(await session(uid,a),false);
  assert.equal(await session(other,c),true);
  assert.deepEqual((await db.query('select slot,revision::int from private.cloud_save_heads where user_id=$1 order by slot',[uid])).rows,[{slot:2,revision:1},{slot:3,revision:1}]);
 }finally{await db.close();}
});

test('foreground heartbeat locks an already open game, never flickers on unchanged ownership, and is cleaned up',async()=>{
 const win=new EventTarget(),doc=new EventTarget(),uid=randomUUID(),states=[];let tick,clear=false,replaced=false;
 win.setInterval=(fn,ms)=>{assert.equal(ms,15000);tick=fn;return 7;};win.clearInterval=id=>{clear=id===7;};doc.hidden=false;
 const life=createParentSessionLifecycle({window:win,document:doc,userId:uid,channelFactory:()=>null,initiallyVerified:true,onState:s=>states.push(s),fetcher:async()=>({ok:true,json:async()=>replaced?{status:'replaced'}:{configured:true,authenticated:true,active:true,userId:uid}})});
 tick();await new Promise(setImmediate);assert.deepEqual(states,['allowed']);
 replaced=true;tick();await new Promise(setImmediate);assert.deepEqual(states,['allowed','replaced']);
 replaced=false;win.dispatchEvent(new Event('focus'));tick();await new Promise(setImmediate);assert.equal(states.at(-1),'replaced');
 life.destroy();assert.equal(clear,true);
});
