import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';

// Real in-memory PostgreSQL, synthetic users only. No Auth service, network,
// .env, browser profile, microphone, application saves, or paid API.
const root=process.env.USERNAME_DATABASE_TEST_ROOT||resolve(new URL('..',import.meta.url).pathname);
const require=createRequire(resolve(root,'package.json')),{PGlite}=require('@electric-sql/pglite');
const directory=resolve(root,'supabase/migrations');
const migrations=fs.readdirSync(directory).filter(name=>name.endsWith('.sql')).map(name=>fs.readFileSync(resolve(directory,name),'utf8'));
const original=migrations.find(sql=>sql.includes('-- Cloud Island Parent Access - schema v1'));
const candidates=process.env.USERNAME_DATABASE_TEST_SQL?[fs.readFileSync(process.env.USERNAME_DATABASE_TEST_SQL,'utf8')]:migrations.filter(sql=>sql.includes('-- Skysprig Player Usernames - schema v1'));
assert.equal(candidates.length,1);assert.ok(original);
const migration=candidates[0],policy='player-account-v1-20261101';
let db,sequence=0;
const id=()=>`10000000-0000-4000-8000-${String(++sequence).padStart(12,'0')}`;
const hash=value=>createHash('sha256').update(value).digest('hex');
async function setup(database){
 await database.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth;
  create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,
   is_anonymous boolean not null default false,raw_user_meta_data jsonb not null default '{}'::jsonb);
  create function auth.uid() returns uuid language sql stable as
   $$select nullif(pg_catalog.current_setting('request.jwt.claim.sub',true),'')::uuid$$;
  grant usage on schema auth to anon,authenticated;
  grant execute on function auth.uid() to anon,authenticated;
 `);
 await database.transaction(tx=>tx.exec(original));
 await database.transaction(tx=>tx.exec(migration));
}
before(async()=>{db=new PGlite();await setup(db);});
after(async()=>{await db?.close();});
async function user({confirmed=true,anonymous=false,email}={}){
 const userId=id();await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous)
  values($1,$2,case when $3 then pg_catalog.clock_timestamp() else null end,$4)`,[userId,email??`synthetic${sequence}@example.invalid`,confirmed,anonymous]);return userId;
}
async function role(roleName,userId,callback){
 assert.ok(['anon','authenticated','skysprig_login'].includes(roleName));
 return db.transaction(async tx=>{await tx.exec('set local role '+roleName);await tx.query("select pg_catalog.set_config('request.jwt.claim.sub',$1,true)",[userId||'']);return callback(tx);});
}
const claim=(userId,name,version=policy)=>role('authenticated',userId,async tx=>(await tx.query('select public.claim_player_username($1,$2) as result',[name,version])).rows[0].result);
const own=userId=>role('authenticated',userId,async tx=>(await tx.query('select public.get_player_username() as result')).rows[0].result);
const lookup=(name,bucket=hash('synthetic-client'))=>role('skysprig_login',null,async tx=>(await tx.query('select private.resolve_player_login($1,$2) as result',[name,bucket])).rows[0].result);
const reset=()=>db.exec("delete from private.player_login_buckets;update private.player_login_global set attempts=0,window_started_at=pg_catalog.clock_timestamp();");

test('username schema is private, RLS protected, unique per Auth user and contains no email, password or game data',async()=>{
 const rows=(await db.query("select c.relname,c.relrowsecurity from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='private' and c.relname in ('player_usernames','username_claim_attempts','player_login_global','player_login_buckets') order by 1")).rows;
 assert.equal(rows.length,4);for(const row of rows)assert.equal(row.relrowsecurity,true);
 const columns=(await db.query("select column_name from information_schema.columns where table_schema='private' and table_name='player_usernames' order by 1")).rows.map(row=>row.column_name);
 assert.deepEqual(columns,['consented_at','created_at','policy_version','user_id','username']);
 assert.doesNotMatch(migration,/\b(?:create|alter|drop)\s+(?:schema|table|function|index|trigger)\s+auth\./i);
 assert.doesNotMatch(migration,/\b(?:truncate|drop\s+table)\b/i);
});

test('dedicated resolver role has no login or elevated attributes, memberships or application table privileges',async()=>{
 const details=(await db.query("select rolcanlogin,rolsuper,rolcreatedb,rolcreaterole,rolinherit,rolreplication,rolbypassrls from pg_catalog.pg_roles where rolname='skysprig_login'")).rows[0];
 assert.deepEqual(details,{rolcanlogin:false,rolsuper:false,rolcreatedb:false,rolcreaterole:false,rolinherit:false,rolreplication:false,rolbypassrls:false});
 assert.equal((await db.query("select count(*)::integer as n from pg_catalog.pg_auth_members m join pg_catalog.pg_roles r on r.oid=m.member where r.rolname='skysprig_login'")).rows[0].n,0);
 for(const table of ['private.player_usernames','private.username_claim_attempts','private.player_login_global','private.player_login_buckets','public.parent_access','auth.users'])for(const as of ['anon','authenticated','skysprig_login']){
  if(table==='public.parent_access'&&as==='authenticated')continue;
  await assert.rejects(role(as,null,tx=>tx.query('select * from '+table)),error=>error.code==='42501');
 }
});

test('only authenticated verified parents can claim/read own handle; server-only resolver is not callable by API roles',async()=>{
 for(const as of ['anon','authenticated'])await assert.rejects(role(as,null,tx=>tx.query("select private.resolve_player_login('synthetic_user',$1)",[hash('x')])),error=>error.code==='42501');
 for(const fn of ["public.get_player_username()","public.claim_player_username('synthetic_user','"+policy+"')"]){
  await assert.rejects(role('anon',null,tx=>tx.query('select '+fn)),error=>error.code==='42501');
  await assert.rejects(role('skysprig_login',null,tx=>tx.query('select '+fn)),error=>error.code==='42501');
 }
 assert.deepEqual(await claim(null,'valid_user'),{ok:false,reason:'unauthenticated'});
 for(const uid of [await user({confirmed:false}),await user({anonymous:true}),id()]){
  assert.deepEqual(await claim(uid,'valid_user'),{ok:false,reason:'email_unconfirmed'});assert.deepEqual(await own(uid),{username:null});
 }
});

test('verified username claim is normalized, one per user, idempotent and grants no game or GM privileges',async()=>{
 const uid=await user(),other=await user();assert.deepEqual(await own(uid),{username:null});
 assert.deepEqual(await claim(uid,'  Valid_Player  '),{ok:true,username:'valid_player'});
 for(let n=0;n<10;n++)assert.deepEqual(await claim(uid,'VALID_PLAYER'),{ok:true,username:'valid_player'});
 assert.deepEqual(await own(uid),{username:'valid_player'});assert.deepEqual(await own(other),{username:null});
 assert.deepEqual(await claim(uid,'new_name'),{ok:false,reason:'already_set'});
 assert.deepEqual(await claim(other,'VALID_PLAYER'),{ok:false,reason:'taken'});
 assert.equal((await db.query('select count(*)::integer as n from public.parent_access')).rows[0].n,0);
 const row=(await db.query('select policy_version,consented_at is not null as consent from private.player_usernames where user_id=$1',[uid])).rows[0];assert.deepEqual(row,{policy_version:policy,consent:true});
});

test('format, reserved identifiers and exact consent version are enforced in PostgreSQL, not metadata',async()=>{
 for(const name of ['a','1abc','name-dash','中文名字','a'.repeat(25),'admin','ADMIN','administrator','root','system','support','staff','moderator','gm'])assert.deepEqual(await claim(await user(),name),{ok:false,reason:'invalid_username'});
 const uid=await user();await db.query("update auth.users set raw_user_meta_data='{"+'"username":"admin","role":"gm","consent":true'+"}' where id=$1",[uid]);
 assert.deepEqual(await claim(uid,'valid_name','older-policy'),{ok:false,reason:'consent_required'});
 assert.deepEqual(await claim(uid,'valid_name',null),{ok:false,reason:'consent_required'});
 assert.deepEqual(await own(uid),{username:null});
 assert.deepEqual(await claim(uid,'ab'),{ok:true,username:'ab'});
 assert.deepEqual(await claim(await user(),'z'.repeat(24)),{ok:true,username:'z'.repeat(24)});
});

test('failed claim counters commit, stop at five and reset only after the server window',async()=>{
 const uid=await user();for(let n=0;n<5;n++)assert.deepEqual(await claim(uid,'bad-name'),{ok:false,reason:'invalid_username'});
 assert.deepEqual(await claim(uid,'available_name'),{ok:false,reason:'rate_limited'});
 assert.equal((await db.query('select attempts from private.username_claim_attempts where user_id=$1',[uid])).rows[0].attempts,5);
 await db.query("update private.username_claim_attempts set window_started_at=pg_catalog.clock_timestamp()-interval '11 minutes' where user_id=$1",[uid]);
 assert.deepEqual(await claim(uid,'available_name'),{ok:true,username:'available_name'});
});

test('private resolver reads current confirmed Auth email and never authenticates, checks passwords, or returns metadata',async()=>{
 await reset();const uid=await user({email:'first@example.invalid'});await claim(uid,'resolver_player');
 assert.deepEqual(await lookup(' RESOLVER_PLAYER '),{ok:true,user_id:uid,email:'first@example.invalid'});
 await db.query("update auth.users set email='changed@example.invalid' where id=$1",[uid]);
 assert.deepEqual(await lookup('resolver_player'),{ok:true,user_id:uid,email:'changed@example.invalid'});
 await db.query('update auth.users set email_confirmed_at=null where id=$1',[uid]);assert.deepEqual(await lookup('resolver_player'),{ok:false,reason:'invalid_credentials'});
 await db.query('update auth.users set email_confirmed_at=pg_catalog.clock_timestamp(),is_anonymous=true where id=$1',[uid]);assert.deepEqual(await lookup('resolver_player'),{ok:false,reason:'invalid_credentials'});
});

test('unknown usernames and wrong-password lookup retries consume the same eight-attempt username budget',async()=>{
 await reset();for(let n=0;n<8;n++)assert.deepEqual(await lookup('unknown_player',hash('client'+n)),{ok:false,reason:'invalid_credentials'});
 assert.deepEqual(await lookup('UNKNOWN_PLAYER',hash('newclient')),{ok:false,reason:'rate_limited'});
 const bucket=(await db.query("select attempts from private.player_login_buckets where bucket_type='username' and bucket_hash=$1",[hash('unknown_player')])).rows[0];assert.equal(bucket.attempts,8);
 await db.exec("update private.player_login_buckets set window_started_at=pg_catalog.clock_timestamp()-interval '11 minutes';update private.player_login_global set window_started_at=pg_catalog.clock_timestamp()-interval '11 minutes';");
 assert.deepEqual(await lookup('unknown_player'),{ok:false,reason:'invalid_credentials'});
 const uid=await user();await claim(uid,'budget_player');await reset();
 for(let n=0;n<8;n++)assert.equal((await lookup('budget_player',hash('knownclient'+n))).ok,true);
 assert.deepEqual(await lookup('budget_player',hash('lastclient')),{ok:false,reason:'rate_limited'});
});

test('client budget covers rotated unknown names and global budget survives rotated client buckets',async()=>{
 await reset();for(let n=0;n<20;n++)assert.deepEqual(await lookup('unknown_'+n),{ok:false,reason:'invalid_credentials'});
 assert.deepEqual(await lookup('unknown_extra'),{ok:false,reason:'rate_limited'});
 await reset();for(let n=0;n<180;n++)assert.deepEqual(await lookup('unknown_'+n,hash('rotated'+n)),{ok:false,reason:'invalid_credentials'});
 assert.deepEqual(await lookup('fresh_name',hash('freshclient')),{ok:false,reason:'rate_limited'});
 assert.equal((await db.query('select attempts from private.player_login_global')).rows[0].attempts,180);
});

test('malformed resolver inputs fail closed while consuming global budget and storing no raw IP or unknown names',async()=>{
 await reset();for(const [name,bucket]of [[null,hash('a')],['a',hash('a')],['bad-name',hash('a')],['valid_name',null],['valid_name','ip-address']])assert.deepEqual(await lookup(name,bucket),{ok:false,reason:'invalid_credentials'});
 assert.equal((await db.query('select attempts from private.player_login_global')).rows[0].attempts,5);
 assert.equal((await db.query('select count(*)::integer as n from private.player_login_buckets')).rows[0].n,0);
 assert.deepEqual(await lookup('unknown_clean'),{ok:false,reason:'invalid_credentials'});
 for(const row of (await db.query('select * from private.player_login_buckets')).rows)assert.match(row.bucket_hash,/^[a-f0-9]{64}$/);
});

test('a missing operator-owned global limiter row fails closed instead of allowing unlimited resolution',async()=>{
 await reset();await db.exec('delete from private.player_login_global;');
 try{assert.deepEqual(await lookup('unknown_player'),{ok:false,reason:'unavailable'});}
 finally{await db.exec('insert into private.player_login_global(singleton,window_started_at,attempts) values(true,pg_catalog.clock_timestamp(),0);');}
});

test('bucket TTL and hard capacity bound abandoned identities and unknown-name storage',async()=>{
 await reset();await lookup('stale_name');await db.exec("update private.player_login_buckets set window_started_at=pg_catalog.clock_timestamp()-interval '21 minutes';");
 await lookup('fresh_name',hash('other'));assert.equal((await db.query('select count(*)::integer as n from private.player_login_buckets')).rows[0].n,2);
 await reset();await db.exec(`insert into private.player_login_buckets(bucket_type,bucket_hash,window_started_at,attempts)
  select 'client',pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to('synthetic-'||n::text,'UTF8')),'hex'),pg_catalog.clock_timestamp(),0 from pg_catalog.generate_series(1,4096) n;`);
 assert.deepEqual(await lookup('capacity_name',hash('capacity-client')),{ok:false,reason:'rate_limited'});
 assert.equal((await db.query('select count(*)::integer as n from private.player_login_buckets')).rows[0].n,4096);
 await reset();
});

test('deleting Auth owner cascades only account mapping and claim counter; no other user is reassigned',async()=>{
 const uid=await user(),other=await user();await claim(uid,'delete_player');await claim(other,'keep_player');await db.query('delete from auth.users where id=$1',[uid]);
 assert.equal((await db.query('select count(*)::integer as n from private.player_usernames where user_id=$1',[uid])).rows[0].n,0);
 assert.equal((await db.query('select count(*)::integer as n from private.username_claim_attempts where user_id=$1',[uid])).rows[0].n,0);
 assert.deepEqual(await own(other),{username:'keep_player'});
});

test('repeat migration preserves mappings, budgets and an explicitly operator-enabled login state',async()=>{
 const uid=await user();await claim(uid,'repeat_player');await db.exec('alter role skysprig_login login;');
 await db.transaction(tx=>tx.exec(migration));assert.deepEqual(await own(uid),{username:'repeat_player'});
 assert.equal((await db.query("select rolcanlogin from pg_catalog.pg_roles where rolname='skysprig_login'")).rows[0].rolcanlogin,true);
 await db.exec('alter role skysprig_login nologin;');
 const fn=(await db.query("select n.nspname,p.proname,p.prosecdef,p.proconfig from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where p.proname in ('claim_player_username','get_player_username','claim_player_username_impl','get_player_username_impl','resolve_player_login') order by p.proname")).rows;
 assert.equal(fn.length,5);for(const row of fn){assert.equal(row.prosecdef,row.nspname==='private');assert.ok(row.proconfig.includes('search_path=""'));}
});

test('an existing login role cannot gain or delegate roles, own objects or have an unexpected connection limit',async()=>{
 await db.exec('create role synthetic_username_member nologin;');
 for(const [grant,revoke]of [
  ['grant synthetic_username_member to skysprig_login','revoke synthetic_username_member from skysprig_login'],
  ['grant skysprig_login to synthetic_username_member','revoke skysprig_login from synthetic_username_member'],
 ]){
  await db.exec(grant);
  try{await assert.rejects(db.transaction(tx=>tx.exec(migration)),error=>error.code==='P0001'&&/manual privilege review/.test(error.message));}
  finally{await db.exec(revoke);}
 }
 await db.exec('alter role skysprig_login connection limit 3;');
 try{await assert.rejects(db.transaction(tx=>tx.exec(migration)),error=>error.code==='P0001');}
 finally{await db.exec('alter role skysprig_login connection limit 2;');}
 await db.exec('create table public.synthetic_username_owned_object(id integer);alter table public.synthetic_username_owned_object owner to skysprig_login;');
 try{await assert.rejects(db.transaction(tx=>tx.exec(migration)),error=>error.code==='P0001');}
 finally{await db.exec('drop table public.synthetic_username_owned_object;');}
 await db.transaction(tx=>tx.exec(migration));
});

test('migration remains atomic: a failed transaction leaves no new mapping tables, functions, or login role',async()=>{
 const isolated=new PGlite();try{
  await isolated.exec(`create role anon nologin;create role authenticated nologin;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,is_anonymous boolean);create function auth.uid() returns uuid language sql as $$select null::uuid$$;`);
  await assert.rejects(isolated.transaction(async tx=>{await tx.exec(migration);await tx.exec('select from ;');}),error=>error.code==='42601');
  assert.equal((await isolated.query("select pg_catalog.to_regclass('private.player_usernames') as mapping")).rows[0].mapping,null);
  assert.equal((await isolated.query("select count(*)::integer as n from pg_catalog.pg_roles where rolname='skysprig_login'")).rows[0].n,0);
 }finally{await isolated.close();}
});
