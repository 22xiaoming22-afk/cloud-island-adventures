import test,{after,before} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve,sep} from 'node:path';
import {createParentInvite,parentInviteSQL,parseInviteArgs,runInviteCLI} from './create-parent-invite.mjs';

// No disk database, network connection, real account, .env, or child save.
// This dependency must be installed; missing PostgreSQL cannot turn tests green.
const require=createRequire(import.meta.url);
const {PGlite}=require('@electric-sql/pglite');
// Optional read-only staging override; normal repository checks use their own
// CLI-generated migration. No machine-specific fallback path is embedded here.
const migrationsDirectory=process.env.PARENT_DATABASE_TEST_MIGRATIONS_DIR
 ?pathToFileURL(resolve(process.env.PARENT_DATABASE_TEST_MIGRATIONS_DIR)+sep)
 :new URL('../supabase/migrations/',import.meta.url);
const schemaCandidates=fs.readdirSync(migrationsDirectory).filter(name=>name.endsWith('.sql')).map(name=>fs.readFileSync(new URL(name,migrationsDirectory),'utf8')).filter(sql=>sql.includes('-- Cloud Island Parent Access - schema v1'));
assert.equal(schemaCandidates.length,1,'Keep exactly one reviewed parent-access schema (use the CLI-generated migration filename when finalized).');
const migration=schemaCandidates[0];
const rollbackValidation=fs.readFileSync(new URL('../supabase/validation/parent-access.rollback.sql',import.meta.url),'utf8');
const catalogValidation=fs.readFileSync(new URL('../supabase/validation/parent-access.catalog.sql',import.meta.url),'utf8');
const policy='parent-access-v1-20261031';
let db,sequence=0;
const nextId=()=>`00000000-0000-4000-8000-${String(++sequence).padStart(12,'0')}`;
const nextCode=()=>createHash('sha256').update('synthetic-parent-invite-'+(++sequence)).digest('hex').slice(0,32);
const hash=code=>createHash('sha256').update(code,'utf8').digest();

async function createAuthFixture(database){
 await database.exec(`
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (
   id uuid primary key,
   email_confirmed_at timestamptz,
   raw_user_meta_data jsonb not null default '{}'::jsonb
  );
  create function auth.uid() returns uuid language sql stable as
   $$ select nullif(pg_catalog.current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
 `);
}
before(async()=>{
 db=new PGlite();
 await createAuthFixture(db);
 await db.transaction(tx=>tx.exec(migration));
});
after(async()=>{await db?.close();});

async function parent({confirmed=true}={}){
 const id=nextId();await db.query('insert into auth.users(id,email_confirmed_at) values ($1,case when $2 then pg_catalog.clock_timestamp() else null end)',[id,confirmed]);return id;
}
async function invite({expired=false}={}){
 const code=nextCode();
 await db.query(`insert into private.invite_codes(code_hash,created_at,expires_at)
  values ($1,pg_catalog.clock_timestamp()-interval '2 days',
   pg_catalog.clock_timestamp()+case when $2 then interval '-1 day' else interval '7 days' end)`,[hash(code),expired]);
 return code;
}
async function asRole(role,user,callback){
 assert.ok(['anon','authenticated'].includes(role));
 return db.transaction(async tx=>{
  await tx.exec('set local role '+role);
  await tx.query("select pg_catalog.set_config('request.jwt.claim.sub',$1,true)",[user||'']);
  return callback(tx);
 });
}
const redeem=(user,code,version=policy,consent=true)=>asRole('authenticated',user,async tx=>(await tx.query('select public.redeem_parent_invite($1,$2,$3) as result',[code,version,consent])).rows[0].result);
const used=async code=>(await db.query('select redeemed_at is not null as used from private.invite_codes where code_hash=$1',[hash(code)])).rows[0].used;
const attempts=async user=>(await db.query('select attempts from private.invite_attempts where user_id=$1',[user])).rows[0]?.attempts;

test('migration is atomic and repeatable without deleting existing access or invites',async()=>{
 assert.doesNotMatch(migration,/\b(?:truncate|delete\s+from|drop\s+table)\b/i);
 const isolated=new PGlite();
 try{
  await createAuthFixture(isolated);
  await isolated.exec("create table public.atomic_existing_fixture(id integer primary key,value text not null); insert into public.atomic_existing_fixture values (1,'original');");
  const defaultsBefore=(await isolated.query('select defaclrole,defaclnamespace,defaclobjtype,defaclacl::text as acl from pg_catalog.pg_default_acl order by 1,2,3')).rows;
  for(const failure of [
   {sql:'select from ;',code:'42601'},
   {sql:"do $failure$ begin raise exception 'synthetic atomicity failure' using errcode='P0001'; end; $failure$;",code:'P0001'},
  ]){
   await assert.rejects(isolated.transaction(async tx=>{
    await tx.exec("create schema atomic_new_fixture; create table atomic_new_fixture.new_table(id integer); update public.atomic_existing_fixture set value='changed' where id=1;");
    await tx.exec(migration);
    // Separate query: PostgreSQL must have executed the migration before this
    // deliberate failure. An accidental inner COMMIT would leak these writes.
    await tx.exec(failure.sql);
   }),error=>error.code===failure.code);
   const objects=(await isolated.query(`select
    pg_catalog.to_regnamespace('atomic_new_fixture') as new_schema,
    pg_catalog.to_regclass('atomic_new_fixture.new_table') as new_table,
    pg_catalog.to_regnamespace('private') as private_schema,
    pg_catalog.to_regclass('public.parent_access') as access_table,
    pg_catalog.to_regprocedure('public.redeem_parent_invite(text,text,boolean)') as wrapper,
    pg_catalog.to_regprocedure('private.redeem_parent_invite_impl(text,text,boolean)') as implementation`)).rows[0];
   assert.deepEqual(objects,{new_schema:null,new_table:null,private_schema:null,access_table:null,wrapper:null,implementation:null});
   assert.deepEqual((await isolated.query('select * from public.atomic_existing_fixture')).rows,[{id:1,value:'original'}]);
   assert.deepEqual((await isolated.query('select defaclrole,defaclnamespace,defaclobjtype,defaclacl::text as acl from pg_catalog.pg_default_acl order by 1,2,3')).rows,defaultsBefore);
  }
  await isolated.transaction(tx=>tx.exec(migration));
  assert.equal((await isolated.query("select pg_catalog.to_regclass('public.parent_access') is not null as installed")).rows[0].installed,true);
 }finally{await isolated.close();}
 const user=await parent(),code=await invite();assert.deepEqual(await redeem(user,code),{ok:true,reason:'ok'});
 await db.transaction(tx=>tx.exec(migration));
 assert.equal((await db.query('select state from public.parent_access where user_id=$1',[user])).rows[0].state,'active');assert.equal(await used(code),true);
});

test('owner-only RLS event handler is conditionally secured without removing or disabling its trigger',async t=>{
 const isolated=new PGlite();
 try{
  await createAuthFixture(isolated);
  await isolated.transaction(tx=>tx.exec(migration));
  assert.equal((await isolated.query("select pg_catalog.to_regprocedure('public.rls_auto_enable()') as handler")).rows[0].handler,null);
  try{
   await isolated.transaction(async tx=>tx.exec(`
    create table public.event_trigger_fixture_calls(n integer not null);
    insert into public.event_trigger_fixture_calls values (0);
    create function public.rls_auto_enable() returns event_trigger
    language plpgsql security definer set search_path='' as $handler$
    begin update public.event_trigger_fixture_calls set n=n+1; end;
    $handler$;
    grant execute on function public.rls_auto_enable() to public,anon,authenticated;
    create event trigger parent_access_rls_fixture on ddl_command_end
      execute function public.rls_auto_enable();
   `));
  }catch(error){
   if(error.code!=='0A000')throw error;
   t.diagnostic('This PGlite build does not support event triggers; the conditional-absent migration path was verified.');
   assert.equal((await isolated.query("select pg_catalog.to_regprocedure('public.rls_auto_enable()') as handler")).rows[0].handler,null);
   await isolated.transaction(tx=>tx.exec(migration));return;
  }
  const triggerBefore=(await isolated.query("select oid,evtowner,evtfoid,evtenabled from pg_catalog.pg_event_trigger where evtname='parent_access_rls_fixture'")).rows[0];
  assert.ok(triggerBefore);
  assert.equal((await isolated.query("select pg_catalog.has_function_privilege('anon','public.rls_auto_enable()','execute') as allowed")).rows[0].allowed,true);
  await isolated.transaction(tx=>tx.exec(migration));
  assert.deepEqual((await isolated.query("select oid,evtowner,evtfoid,evtenabled from pg_catalog.pg_event_trigger where evtname='parent_access_rls_fixture'")).rows[0],triggerBefore);
  const permissions=(await isolated.query(`select
   pg_catalog.has_function_privilege('anon',p.oid,'execute') as anon_execute,
   pg_catalog.has_function_privilege('authenticated',p.oid,'execute') as authenticated_execute,
   pg_catalog.has_function_privilege(p.proowner,p.oid,'execute') as owner_execute,
   exists(select 1 from pg_catalog.aclexplode(coalesce(p.proacl,pg_catalog.acldefault('f',p.proowner))) a where a.grantee=0 and a.privilege_type='EXECUTE') as public_execute
   from pg_catalog.pg_proc p where p.oid='public.rls_auto_enable()'::regprocedure`)).rows[0];
  assert.deepEqual(permissions,{anon_execute:false,authenticated_execute:false,owner_execute:true,public_execute:false});
  const callsBefore=(await isolated.query('select n from public.event_trigger_fixture_calls')).rows[0].n;
  await isolated.exec('create table public.after_migration_trigger_fixture(id integer);');
  assert.ok((await isolated.query('select n from public.event_trigger_fixture_calls')).rows[0].n>callsBefore);
 }finally{await isolated.close();}
});

test('PUBLIC and anon cannot execute either function; authenticated reads own access without table writes',async()=>{
 const privileges=(await db.query(`select
  pg_catalog.has_function_privilege('anon','public.redeem_parent_invite(text,text,boolean)','execute') as anon_execute,
  pg_catalog.has_function_privilege('authenticated','public.redeem_parent_invite(text,text,boolean)','execute') as auth_execute,
  pg_catalog.has_table_privilege('anon','public.parent_access','select') as anon_read,
  pg_catalog.has_table_privilege('authenticated','public.parent_access','select') as auth_read,
  pg_catalog.has_table_privilege('authenticated','public.parent_access','insert,update,delete,truncate,references,trigger') as auth_write,
  pg_catalog.has_schema_privilege('authenticated','private','usage') as private_usage,
  pg_catalog.has_schema_privilege('anon','private','usage') as private_anon_usage,
  pg_catalog.has_schema_privilege('authenticated','private','create') as private_create,
  pg_catalog.has_function_privilege('anon','private.redeem_parent_invite_impl(text,text,boolean)','execute') as anon_impl_execute,
  pg_catalog.has_function_privilege('authenticated','private.redeem_parent_invite_impl(text,text,boolean)','execute') as auth_impl_execute,
  exists(select 1 from pg_catalog.pg_proc p,
   lateral pg_catalog.aclexplode(coalesce(p.proacl,pg_catalog.acldefault('f',p.proowner))) a
   where p.oid='public.redeem_parent_invite(text,text,boolean)'::regprocedure
    and a.grantee=0 and a.privilege_type='EXECUTE') as public_execute
 `)).rows[0];
 assert.deepEqual(privileges,{anon_execute:false,auth_execute:true,anon_read:false,auth_read:true,auth_write:false,private_usage:true,private_anon_usage:false,private_create:false,anon_impl_execute:false,auth_impl_execute:true,public_execute:false});
 await assert.rejects(asRole('anon',null,tx=>tx.query('select public.redeem_parent_invite($1,$2,true)',[nextCode(),policy])),/permission denied/i);
 await assert.rejects(asRole('anon',null,tx=>tx.query('select private.redeem_parent_invite_impl($1,$2,true)',[nextCode(),policy])),/permission denied/i);
 assert.deepEqual(await redeem(null,nextCode()),{ok:false,reason:'unauthenticated'});
 const user=await parent();
 for(const sql of ["insert into public.parent_access(user_id,state,policy_version,consented_at) values ($1,'active','x',now())","update public.parent_access set state='active' where user_id=$1","delete from public.parent_access where user_id=$1"]){await assert.rejects(asRole('authenticated',user,tx=>tx.query(sql,[user])),/permission denied/i);}
});

test('private tables stay inaccessible, public wrapper is invoker, and privileged code exists only in private',async()=>{
 const user=await parent();
 for(const role of ['anon','authenticated'])for(const table of ['invite_codes','invite_attempts']){
  await assert.rejects(asRole(role,user,tx=>tx.query('select * from private.'+table)),/permission denied/i);
  const access=(await db.query('select pg_catalog.has_table_privilege($1,$2,$3) as allowed',[role,'private.'+table,'select,insert,update,delete,truncate,references,trigger'])).rows[0].allowed;assert.equal(access,false);
 }
 await db.exec('create table private.synthetic_permissions_probe(id integer); create function private.synthetic_permissions_probe() returns integer language sql as $$ select 1 $$;');
 for(const role of ['anon','authenticated']){
  assert.equal((await db.query('select pg_catalog.has_table_privilege($1,$2,$3) as allowed',[role,'private.synthetic_permissions_probe','select,insert,update,delete'])).rows[0].allowed,false);
  assert.equal((await db.query('select pg_catalog.has_function_privilege($1,$2,$3) as allowed',[role,'private.synthetic_permissions_probe()','execute'])).rows[0].allowed,false);
 }
 const rpc=(await db.query("select prosecdef,proconfig,pg_catalog.pg_get_functiondef(oid) as definition from pg_catalog.pg_proc where oid='public.redeem_parent_invite(text,text,boolean)'::regprocedure")).rows[0];assert.equal(rpc.prosecdef,false);assert.ok(rpc.proconfig.some(v=>v==='search_path=""'));assert.match(rpc.definition,/private\.redeem_parent_invite_impl/);assert.doesNotMatch(rpc.definition,/insert into|update private\./i);
 const impl=(await db.query("select prosecdef,proconfig,pg_catalog.pg_get_userbyid(proowner) as owner from pg_catalog.pg_proc where oid='private.redeem_parent_invite_impl(text,text,boolean)'::regprocedure")).rows[0];assert.equal(impl.prosecdef,true);assert.ok(impl.proconfig.some(v=>v==='search_path=""'));assert.ok(!['anon','authenticated'].includes(impl.owner));
 assert.deepEqual((await db.query("select p.proname from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prosecdef")).rows,[]);
 assert.equal((await db.query("select exists(select 1 from pg_catalog.pg_proc p, lateral pg_catalog.aclexplode(coalesce(p.proacl,pg_catalog.acldefault('f',p.proowner))) a where p.oid='private.redeem_parent_invite_impl(text,text,boolean)'::regprocedure and a.grantee=0 and a.privilege_type='EXECUTE') as public_execute")).rows[0].public_execute,false);
 assert.equal((await db.query("select exists(select 1 from pg_catalog.pg_indexes where schemaname='private' and tablename='invite_codes' and indexname='invite_codes_redeemed_by_idx') as indexed")).rows[0].indexed,true);
 assert.match(migration,/from private\.invite_codes as codes[\s\S]*?for update;/i);
 assert.match(migration,/from private\.invite_attempts as attempts[\s\S]*?for update;/i);
});

test('verified parents can redeem once, with SHA256 matching Node and no plaintext table column',async()=>{
 const user=await parent(),code=await invite();
 assert.equal((await db.query("select pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to($1,'UTF8')),'hex') as hash",[code])).rows[0].hash,hash(code).toString('hex'));
 assert.deepEqual(await redeem(user,code),{ok:true,reason:'ok'});assert.equal(await used(code),true);
 const row=(await asRole('authenticated',user,tx=>tx.query('select * from public.parent_access'))).rows;assert.equal(row.length,1);assert.equal(row[0].user_id,user);assert.equal(row[0].policy_version,policy);assert.ok(row[0].consented_at);
 const columns=(await db.query("select column_name from information_schema.columns where table_schema='private' and table_name='invite_codes'")).rows.map(r=>r.column_name);
 assert.deepEqual(columns.sort(),['code_hash','created_at','expires_at','redeemed_at','redeemed_by'].sort());
});

test('unconfirmed and unknown auth users cannot redeem or consume an invitation',async()=>{
 const user=await parent({confirmed:false}),code=await invite();
 assert.deepEqual(await redeem(user,code),{ok:false,reason:'email_unconfirmed'});assert.equal(await used(code),false);assert.equal(await attempts(user),undefined);
 assert.deepEqual(await redeem(nextId(),code),{ok:false,reason:'email_unconfirmed'});
 await db.query('update auth.users set email_confirmed_at=pg_catalog.clock_timestamp() where id=$1',[user]);assert.deepEqual(await redeem(user,code),{ok:true,reason:'ok'});
});

test('consent and exact policy version are enforced by PostgreSQL, not app metadata',async()=>{
 const user=await parent(),code=await invite();
 for(const [version,consent]of [[policy,false],[policy,null],['different-policy',true]])assert.deepEqual(await redeem(user,code,version,consent),{ok:false,reason:'consent_required'});
 assert.equal(await used(code),false);assert.equal(await attempts(user),3);
 await db.query("update auth.users set raw_user_meta_data=$2::jsonb where id=$1",[user,JSON.stringify({state:'active',policy_version:policy,consent:true})]);
 assert.equal((await asRole('authenticated',user,tx=>tx.query('select * from public.parent_access'))).rows.length,0);
 assert.deepEqual(await redeem(user,code),{ok:true,reason:'ok'});
});

test('expired, unknown, malformed and already-redeemed codes share one generic failure',async()=>{
 const user=await parent(),expired=await invite({expired:true}),winner=await parent(),spent=await invite();assert.deepEqual(await redeem(winner,spent),{ok:true,reason:'ok'});
 for(const code of [expired,nextCode(),'not-a-code',spent])assert.deepEqual(await redeem(user,code),{ok:false,reason:'invalid_code'});
 assert.equal(await used(expired),false);assert.equal(await attempts(user),4);
});

test('already-active parents do not consume a second code or attempt',async()=>{
 const user=await parent(),first=await invite(),extra=await invite();assert.deepEqual(await redeem(user,first),{ok:true,reason:'ok'});
 const before=await attempts(user);assert.deepEqual(await redeem(user,extra),{ok:true,reason:'ok'});assert.equal(await used(extra),false);assert.equal(await attempts(user),before);
});

test('revoked access cannot be restarted with metadata, a new code or replay',async()=>{
 const user=await parent(),first=await invite(),extra=await invite();await redeem(user,first);await db.query("update public.parent_access set state='revoked' where user_id=$1",[user]);
 await db.query('update auth.users set raw_user_meta_data=$2::jsonb where id=$1',[user,JSON.stringify({state:'active',role:'parent'})]);
 for(const code of [first,extra])assert.deepEqual(await redeem(user,code),{ok:false,reason:'access_revoked'});assert.equal(await used(extra),false);
});

test('failure counters survive normal failed RPC responses, throttle at five, and reset after the window',async()=>{
 const user=await parent(),code=await invite();
 for(let n=1;n<=5;n++){const result=n%2?await redeem(user,'bad-'+n):await asRole('authenticated',user,async tx=>(await tx.query('select private.redeem_parent_invite_impl($1,$2,true) as result',['bad-'+n,policy])).rows[0].result);assert.deepEqual(result,{ok:false,reason:'invalid_code'});assert.equal(await attempts(user),n);}
 const limited=await redeem(user,code);assert.equal(limited.ok,false);assert.equal(limited.reason,'rate_limited');assert.ok(limited.retryAfterSeconds>=1&&limited.retryAfterSeconds<=600);assert.equal(await attempts(user),5);assert.equal(await used(code),false);
 const other=await parent(),otherCode=await invite();assert.deepEqual(await redeem(other,otherCode),{ok:true,reason:'ok'});
 await db.query("update private.invite_attempts set window_started_at=pg_catalog.clock_timestamp()-interval '11 minutes' where user_id=$1",[user]);
 assert.deepEqual(await redeem(user,code),{ok:true,reason:'ok'});assert.equal(await attempts(user),1);
});

test('RLS isolates different parents and RPC accepts no caller-selected user ID',async()=>{
 const a=await parent(),b=await parent(),stranger=await parent();await redeem(a,await invite());await redeem(b,await invite());
 for(const user of [a,b]){const rows=(await asRole('authenticated',user,tx=>tx.query('select user_id from public.parent_access'))).rows;assert.deepEqual(rows,[{user_id:user}]);}
 assert.deepEqual((await asRole('authenticated',stranger,tx=>tx.query('select user_id from public.parent_access where user_id=$1',[a]))).rows,[]);
 await assert.rejects(asRole('authenticated',stranger,tx=>tx.query('select public.redeem_parent_invite($1,$2,true,$3)',[nextCode(),policy,a])),/does not exist/i);
});

test('one code grants exactly one parent across queued PostgreSQL transactions',async()=>{
 const a=await parent(),b=await parent(),code=await invite();const results=await Promise.all([redeem(a,code),redeem(b,code)]);
 assert.equal(results.filter(r=>r.ok).length,1);assert.equal(results.filter(r=>r.reason==='invalid_code').length,1);
 const rows=(await db.query('select user_id from public.parent_access where user_id in ($1,$2)',[a,b])).rows;assert.equal(rows.length,1);
});

test('a metadata-selected victim UUID cannot change the authenticated redemption owner',async()=>{
 const victim=await parent(),caller=await parent();await redeem(victim,await invite());
 await db.query('update auth.users set raw_user_meta_data=$2::jsonb where id=$1',[caller,JSON.stringify({user_id:victim,id:victim,role:'parent',state:'active'})]);
 const code=await invite();assert.deepEqual(await redeem(caller,code),{ok:true,reason:'ok'});
 const owner=(await db.query('select redeemed_by from private.invite_codes where code_hash=$1',[hash(code)])).rows[0].redeemed_by;assert.equal(owner,caller);assert.notEqual(owner,victim);
 assert.deepEqual((await asRole('authenticated',caller,tx=>tx.query('select user_id from public.parent_access'))).rows,[{user_id:caller}]);
});

test('deleting a parent cascades access and attempts but cannot make its used code reusable',async()=>{
 const user=await parent(),code=await invite();await redeem(user,code);await db.query('delete from auth.users where id=$1',[user]);
 assert.equal((await db.query('select * from public.parent_access where user_id=$1',[user])).rows.length,0);assert.equal(await attempts(user),undefined);assert.equal(await used(code),true);
 const row=(await db.query('select redeemed_by from private.invite_codes where code_hash=$1',[hash(code)])).rows[0];assert.equal(row.redeemed_by,null);assert.deepEqual(await redeem(await parent(),code),{ok:false,reason:'invalid_code'});
});

test('offline invite tool uses deterministic injected entropy, seven-day expiry and hash-only SQL',async()=>{
 let requested=0;const now=new Date(),invite=createParentInvite({now,randomBytes:n=>{requested=n;return Buffer.alloc(n,37);}});
 assert.equal(requested,16);assert.equal(invite.code,Buffer.alloc(16,37).toString('hex'));assert.equal(invite.displayCode.split('-').length,8);assert.equal(invite.hash,hash(invite.code).toString('hex'));assert.equal(Date.parse(invite.expiresAt)-now.getTime(),7*86400000);
 const sql=parentInviteSQL(invite);assert.ok(sql.includes(invite.hash));assert.equal(sql.includes(invite.code),false);assert.match(sql,/insert into private\.invite_codes/);assert.doesNotMatch(sql,/https?:|service_role|connect|password/i);
 await db.exec(sql);const user=await parent();assert.deepEqual(await redeem(user,invite.code),{ok:true,reason:'ok'});
});

test('--help never generates entropy, creates output files, or needs a database connection',()=>{
 let text='';runInviteCLI(['--help'],{write:value=>text+=value,randomBytes:()=>assert.fail('Help must not generate a code'),now:()=>assert.fail('Help must not need the clock')});assert.match(text,/Usage:/);assert.doesNotMatch(text,/Code:/);
 const cli=fileURLToPath(new URL('./create-parent-invite.mjs',import.meta.url)),help=execFileSync(process.execPath,[cli,'--help'],{encoding:'utf8'});assert.match(help,/Usage:/);assert.doesNotMatch(help,/Code:/);
 assert.deepEqual(parseInviteArgs([]),{help:false,days:7});assert.deepEqual(parseInviteArgs(['--days','2']),{help:false,days:2});for(const args of [['--days','0'],['--days','31'],['--days','1.5'],['--output','file'],['--help','--days','7']])assert.throws(()=>parseInviteArgs(args));
});

test('cloud acceptance draft rolls back all synthetic fixtures and never alters service-owned Auth structures',async()=>{
 assert.match(rollbackValidation,/^begin;/m);assert.match(rollbackValidation,/rollback;\s*$/);assert.doesNotMatch(rollbackValidation,/^\s*commit\s*;/mi);
 assert.doesNotMatch(rollbackValidation,/\b(?:create|alter|drop)\s+(?:schema|table|function|index|trigger)\s+auth\./i);
 assert.doesNotMatch(migration,/\b(?:create|alter|drop)\s+(?:schema|table|function|index|trigger)\s+auth\./i);
 const targets=['auth.users','public.parent_access','private.invite_codes','private.invite_attempts'];
 const snapshot=async()=>Promise.all(targets.map(async table=>(await db.query('select count(*) as n from '+table)).rows[0].n));
 const beforeRows=await snapshot(),beforeRole=(await db.query('select current_user as role')).rows[0].role;
 let results;try{results=await db.exec(rollbackValidation);}finally{await db.exec('rollback;');}
 const rows=results.flatMap(result=>result.rows||[]),summary=rows.find(row=>Object.hasOwn(row,'all_passed'));
 assert.deepEqual(rows.filter(row=>Object.hasOwn(row,'passed')&&!row.passed),[]);
 assert.ok(summary);assert.equal(summary.all_passed,true);assert.equal(Number(summary.checks),11);
 assert.deepEqual(await snapshot(),beforeRows);assert.equal((await db.query('select current_user as role')).rows[0].role,beforeRole);
 assert.equal((await db.query("select pg_catalog.to_regclass('pg_temp.parent_access_validation_results') as name")).rows[0].name,null);
});

test('catalog acceptance query runs read-only without selecting application or Auth row data',async()=>{
 assert.doesNotMatch(catalogValidation,/^\s*(?:insert|update|delete|alter|create|grant|revoke|do|begin|commit|rollback)\b/mi);
 assert.doesNotMatch(catalogValidation,/\bfrom\s+(?:public\.parent_access|private\.invite_codes|private\.invite_attempts|auth\.users)\b/i);
 const results=await db.exec(catalogValidation),objects=results.flatMap(result=>result.rows||[]).find(row=>Object.hasOwn(row,'wrapper_exists'));
 assert.deepEqual(objects,{access_exists:true,invites_exist:true,attempts_exist:true,wrapper_exists:true,implementation_exists:true});
});
