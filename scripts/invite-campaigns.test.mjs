import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {PGlite} from '@electric-sql/pglite';
import {normalizeInviteCode} from '../src/modules/ParentAccess/policy.mjs';
const base=fs.readFileSync(new URL('../supabase/migrations/20261031135733_parent_access.sql',import.meta.url),'utf8');
const migration=fs.readFileSync(new URL('../supabase/migrations/20261101234821_reusable_test_invites.sql',import.meta.url),'utf8');
const hash=code=>createHash('sha256').update(code).digest();
let db,seq=0;
const id=()=>`00000000-0000-4000-8000-${String(++seq).padStart(12,'0')}`;
const code=()=>`syntheticinvite${++seq}`;
before(async()=>{
 db=new PGlite();await db.exec(`create role anon nologin; create role authenticated nologin; create schema auth;
 create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean default false,raw_user_meta_data jsonb default '{}'::jsonb);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to anon,authenticated; grant execute on function auth.uid() to anon,authenticated;`);
 await db.transaction(tx=>tx.exec(base));await db.transaction(tx=>tx.exec(migration));
});
after(async()=>db?.close());
async function user({verified=true,anonymous=false}={}){const uid=id();await db.query('insert into auth.users(id,email_confirmed_at,is_anonymous) values($1,case when $2 then now() else null end,$3)',[uid,verified,anonymous]);return uid;}
async function issue({expired=false,revoked=false}={}){const value=code();await db.query(`insert into private.invite_campaigns(code_hash,created_at,expires_at,revoked_at) values($1,now()-interval '2 days',now()+case when $2 then interval '-1 day' else interval '7 days' end,case when $3 then now() else null end)`,[hash(value),expired,revoked]);return value;}
async function redeem(uid,value,{consent=true,policy='parent-access-v1-20261031',role='authenticated'}={}){return db.transaction(async tx=>{await tx.exec('set local role '+role);await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[uid||'']);return(await tx.query('select public.redeem_parent_invite($1,$2,$3) as result',[value,policy,consent])).rows[0].result;});}
const uses=async value=>(await db.query('select uses from private.invite_campaigns where code_hash=$1',[hash(value)])).rows[0].uses;
test('readable spelling is case-insensitive, exact, bounded and legacy-compatible',()=>{
 assert.equal(normalizeInviteCode(' SyntheticInvite1 '),'syntheticinvite1');
 assert.equal(normalizeInviteCode('ABCD-'.repeat(7)+'ABCD'),'abcd'.repeat(8));
 for(const invalid of ['short','synthetic-invite1','synthetic invite1','syntheticinvite1\n','syntheticinvite1?x=1','a'.repeat(25),'1syntheticinvite',{},null])assert.equal(normalizeInviteCode(invalid),null);
});
test('multiple verified accounts can use a campaign; repeats do not double count',async()=>{
 const first=await user(),second=await user(),value=await issue();
 assert.deepEqual(await redeem(first,value),{ok:true,reason:'ok'});
 assert.deepEqual(await redeem(second,value),{ok:true,reason:'ok'});
 assert.deepEqual(await redeem(first,value),{ok:true,reason:'ok'});assert.equal(Number(await uses(value)),2);
});
test('old random codes remain single-use, even when a campaign hash is present',async()=>{
 const value=hash(code()).toString('hex').slice(0,32);
 await db.query("insert into private.invite_codes(code_hash,expires_at) values($1,now()+interval '7 days')",[hash(value)]);
 await db.query("insert into private.invite_campaigns(code_hash,expires_at) values($1,now()+interval '7 days')",[hash(value)]);
 assert.deepEqual(await redeem(await user(),value),{ok:true,reason:'ok'});
 assert.deepEqual(await redeem(await user(),value),{ok:false,reason:'invalid_code'});
});
test('unknown, expired and revoked campaigns fail identically without granting access',async()=>{
 for(const value of [code(),await issue({expired:true}),await issue({revoked:true})])assert.deepEqual(await redeem(await user(),value),{ok:false,reason:'invalid_code'});
});
test('verified identity, parent consent and revoked account protection survive',async()=>{
 const value=await issue();
 for(const options of [{verified:false},{anonymous:true}])assert.deepEqual(await redeem(await user(options),value),{ok:false,reason:'email_unconfirmed'});
 const owner=await user();assert.deepEqual(await redeem(owner,value,{consent:false}),{ok:false,reason:'consent_required'});
 assert.deepEqual(await redeem(owner,value,{policy:'wrong'}),{ok:false,reason:'consent_required'});
 await db.query("insert into public.parent_access(user_id,state,policy_version,consented_at) values($1,'revoked','test',now())",[owner]);
 assert.deepEqual(await redeem(owner,value),{ok:false,reason:'access_revoked'});assert.equal(Number(await uses(value)),0);
});
test('five failed attempts still throttle even a valid campaign',async()=>{
 const owner=await user(),value=await issue();for(let i=0;i<5;i++)assert.deepEqual(await redeem(owner,code()),{ok:false,reason:'invalid_code'});
 assert.equal((await redeem(owner,value)).reason,'rate_limited');assert.equal(Number(await uses(value)),0);
});
test('migration is repeatable and private campaign data is inaccessible to client roles',async()=>{
 const value=await issue();await db.transaction(tx=>tx.exec(migration));
 await assert.rejects(redeem(null,value,{role:'anon'}),/permission denied/);
 for(const role of ['anon','authenticated']){
  const row=(await db.query(`select c.relrowsecurity as rls,has_table_privilege($1,'private.invite_campaigns','select') as can_read,has_table_privilege($1,'private.invite_campaigns','update') as can_write,has_table_privilege($1,'private.invite_campaigns','insert') as can_insert from pg_class c where c.oid='private.invite_campaigns'::regclass`,[role])).rows[0];assert.deepEqual(row,{rls:true,can_read:false,can_write:false,can_insert:false});
 }
 assert.equal((await db.query("select prosecdef from pg_proc where oid='public.redeem_parent_invite(text,text,boolean)'::regprocedure")).rows[0].prosecdef,false);
});
