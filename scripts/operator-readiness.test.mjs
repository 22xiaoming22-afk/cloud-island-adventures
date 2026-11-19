import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
const db=new PGlite();
const owner='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',viewer='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',other='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const ownerSid='11111111-1111-4111-8111-111111111111',viewerSid='22222222-2222-4222-8222-222222222222';
const actor=async(id,session,role='authenticated')=>{
 await db.exec('reset role');
 await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:id,session_id:session})]);
 await db.exec('set role '+role);
};
try{
 await db.exec(`
 create role anon nologin; create role authenticated nologin;
 create schema auth; create schema private;
 grant usage on schema auth,private to authenticated;
 create table auth.users(id uuid primary key,email text,created_at timestamptz not null default now(),email_confirmed_at timestamptz,deleted_at timestamptz,is_anonymous boolean);
 create table auth.sessions(id uuid primary key,user_id uuid references auth.users,not_after timestamptz);
 create table public.parent_access(user_id uuid primary key references auth.users,state text);
 create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
 create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;
 insert into auth.users values
 ('${owner}','owner@example.test',now()-interval '10 days',now(),null,false),
 ('${viewer}','viewer@example.test',now(),now(),null,false),
 ('${other}','anonymous@example.test',now(),now(),null,true);
 insert into auth.sessions values ('${ownerSid}','${owner}',null),('${viewerSid}','${viewer}',null);
 insert into public.parent_access values ('${owner}','active'),('${viewer}','active'),('${other}','active');
 `);
 const migration=await readFile(new URL('../supabase/migrations/20261116154005_operator_readiness.sql',import.meta.url),'utf8');
 await db.exec(migration);
 const overview=async(value=[])=> (await db.query('select public.ops_read_overview($1::uuid[]) as v',[value])).rows[0].v;
 await actor(owner,ownerSid);
 await assert.rejects(()=>overview(),{code:'42501'});
 await assert.rejects(()=>db.query("select public.ops_record_presence('island')"),{code:'42501'});
 await db.exec('reset role');
 await db.query('insert into private.ops_admin(user_id) values($1)',[owner]);
 await actor(owner,ownerSid);
 assert.equal((await overview()).totals.registered,2);
 await assert.rejects(()=>db.query("select public.ops_record_presence('island')"),{code:'42501'});
 await db.exec('reset role');
 await db.query('update private.ops_admin set activity_enabled=true where user_id=$1',[owner]);
 await actor(owner,'not-a-session');
 await assert.rejects(()=>overview(),{code:'42501'});
 await actor(viewer,viewerSid);
 await assert.rejects(()=>overview([owner]),{code:'42501'});
 await assert.rejects(()=>db.query('select * from private.ops_admin'),{code:'42501'});
 await assert.rejects(()=>db.query('select * from private.ops_presence'),{code:'42501'});
 await assert.rejects(()=>db.query("select public.ops_record_presence('untrusted text')"),{code:'22023'});
 await actor(owner,ownerSid);
 let out=await overview([owner,other]);
 assert.deepEqual(out.totals,{registered:2,registeredToday:1,activeToday:null,returningToday:null,online:null});
 assert.equal(out.backup,null);assert.equal(out.speechSecondsToday,null);
 assert.deepEqual(out.speakers,['owner@example.test']);
 assert.equal((await db.query("select public.ops_record_presence('story') as ok")).rows[0].ok,true);
 // This second ping may not replace the current area before the rate limit.
 await db.query("select public.ops_record_presence('cave')");
 await actor(viewer,viewerSid);
 await db.query("select public.ops_record_presence('room')");
 await actor(owner,ownerSid);
 out=await overview();
 assert.equal(out.totals.online,2);assert.equal(out.totals.returningToday,1);assert.equal(out.totals.activeToday,2);
 assert.equal(out.visits.find(v=>v.email==='owner@example.test').area,'story');
 await db.exec('reset role');
 await db.query("insert into private.ops_speech_daily values ((now() at time zone 'Asia/Taipei')::date,$1,506)",[owner]);
 await assert.rejects(()=>db.query("insert into private.ops_backup_result values(now(),'verified',null)"),{code:'23514'});
 await db.query("insert into private.ops_backup_result values(now(),'verified',now()-interval '1 minute')");
 await actor(owner,ownerSid);
 out=await overview();
 assert.equal(out.speechSecondsToday,506);assert.equal(out.backup.state,'verified');
 await actor(owner,ownerSid,'anon');
 await assert.rejects(()=>overview(),{code:'42501'});
 await db.exec('reset role');
 await db.query('update auth.sessions set not_after=now() where id=$1',[ownerSid]);
 await actor(owner,ownerSid);
 await assert.rejects(()=>overview(),{code:'42501'});
 console.log('Offline Postgres: verified owner and live session only; viewer denial; own presence with throttling; Taipei day, return/online counts; missing data is null; verified backup requires receipt.');
}finally{await db.close();}
