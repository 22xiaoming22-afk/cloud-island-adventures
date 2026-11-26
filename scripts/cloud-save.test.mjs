import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {cloudBundle,validateCloudBundle,mainBackup,islandBackup} from '../src/modules/CloudSave/payload.mjs';
const migrations=fs.readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(file=>file.endsWith('.sql')).map(file=>fs.readFileSync(new URL('../supabase/migrations/'+file,import.meta.url),'utf8'));
const original=migrations.find(sql=>sql.includes('-- Cloud Island Parent Access - schema v1'));
const sql=migrations.find(sql=>sql.includes('-- Skysprig account cloud saves v1.'));
const policy='game-progress-cloud-v1-20261101';
const main=(slot=1)=>({format:'local-adventure-slot',version:1,slot,savedAt:'2026-01-01T00:00:00.000Z',save:{captures:[],settings:{music:true},missions:{inventory:{coin:12}},room:{avatarId:'forest-explorer'},learner:{recentUtterances:[{text:'synthetic private speech'}]},player:{name:'Example',gender:'boy'}}});
const bundle=(slot=1)=>cloudBundle(main(slot),null,slot,new Date('2026-01-01T00:00:00Z'));
let db,sequence=0;
const id=()=>`20000000-0000-4000-8000-${String(++sequence).padStart(12,'0')}`;
before(async()=>{
 db=new PGlite();await db.exec(`create role anon nologin;create role authenticated nologin;create schema auth;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,is_anonymous boolean not null default false,raw_user_meta_data jsonb default '{}'::jsonb);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;`);
 await db.exec(original);await db.exec(sql);
 await db.exec(migrations.find(sql=>sql.includes('Confirmed parent accounts may opt in')));
});
after(async()=>db?.close());
async function user({active=true,verified=true,anonymous=false}={}){const uid=id();await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values($1,$2,case when $3 then now() else null end,$4)',[uid,'synthetic@example.invalid',verified,anonymous]);if(active)await db.query("insert into public.parent_access(user_id,state,policy_version,consented_at) values($1,'active','synthetic',now())",[uid]);return uid;}
async function as(uid,query,args=[],role='authenticated'){return db.transaction(async tx=>{await tx.exec('set local role '+role);await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[uid||'']);return (await tx.query(query,args)).rows;});}
const read=(uid,slot=null,revision=null)=>as(uid,'select public.read_cloud_save($1::smallint,$2::bigint) as result',[slot,revision]).then(rows=>rows[0].result);
const write=(uid,payload,revision=0,request=id())=>as(uid,'select public.write_cloud_save($1::smallint,$2::bigint,$3::uuid,$4::jsonb,$5) as result',[payload.slot,revision,request,JSON.stringify(payload),policy]).then(rows=>rows[0].result);
const age=uid=>db.query("update private.cloud_save_heads set updated_at=now()-interval '11 seconds' where user_id=$1",[uid]);

test('client projection removes all learner transcripts, keeps game inventory and accepts JSONB key ordering',()=>{
 const value=bundle();assert.equal(value.main.save.learner,undefined);assert.equal(value.main.save.missions.inventory.coin,12);
 assert.doesNotMatch(JSON.stringify(value),/synthetic private speech|recentUtterances/);
 const reordered=Object.fromEntries(Object.entries(value).reverse());assert.deepEqual(validateCloudBundle(reordered),value);
 assert.throws(()=>validateCloudBundle({...value,unexpected:true}));
 assert.throws(()=>validateCloudBundle({...value,main:{...value.main,save:{...value.main.save,learner:{}}}}));
});
test('wrong slots, Parent Test, prototype keys, nonfinite values and oversized payloads fail closed',()=>{
 assert.throws(()=>mainBackup(main(2),1));assert.throws(()=>bundle('test'));assert.throws(()=>bundle(4));
 const raw=main();raw.save.room=JSON.parse('{"__proto__":{"x":1}}');assert.throws(()=>mainBackup(raw,1));
 const bad=main();bad.save.room.n=Infinity;assert.throws(()=>mainBackup(bad,1));
 const big=main();big.save.room.values=Array(1000).fill('x'.repeat(5000));assert.throws(()=>cloudBundle(big,null,1));
 assert.throws(()=>islandBackup({format:'cloudhaven-private-preview',version:1,slot:'2',savedAt:new Date().toISOString(),world:{backpack:{slot:'2'},tiles:[],objects:[],hero:{},materials:{}},defense:{}},1));
});
test('all storage tables are private RLS-deny tables, anonymous cannot execute RPCs',async()=>{
 for(const table of ['game_admissions','cloud_save_heads','cloud_save_versions']){
  assert.equal((await db.query("select relrowsecurity from pg_class where oid=$1::regclass",['private.'+table])).rows[0].relrowsecurity,true);
  for(const role of ['anon','authenticated'])await assert.rejects(as(null,'select * from private.'+table,[],role),e=>e.code==='42501');
 }
 await assert.rejects(as(null,'select public.read_cloud_save()',[],'anon'),e=>e.code==='42501');
 await assert.rejects(as(null,'select private.cloud_owner()'),e=>e.code==='42501');
});
test('cloud access requires actual confirmed, nonanonymous, active account; editable metadata grants nothing',async()=>{
 for(const uid of [null,await user({active:false}),await user({verified:false}),await user({anonymous:true})])await assert.rejects(read(uid),e=>e.code==='42501');
 const uid=await user({active:false});await db.query(`update auth.users set raw_user_meta_data='{"role":"admin","active":true}' where id=$1`,[uid]);await assert.rejects(read(uid),e=>e.code==='42501');
});
test('verified parents can activate without an invitation, with explicit consent and revocation preserved',async()=>{
 const uid=await user({active:false}),other=await user({active:false});
 const activate=(u,accept,p='game-access-v2-20261101')=>as(u,'select public.game_admission($1,$2) as result',[accept,p]).then(r=>r[0].result);
 assert.deepEqual(await activate(uid,false),{ok:true,active:false,eligible:true});
 assert.equal((await db.query('select count(*)::int as n from public.parent_access where user_id=$1',[uid])).rows[0].n,0);
 assert.equal((await activate(other,false)).eligible,true);
 assert.equal((await activate(await user({active:false,verified:false}),true)).reason,'unverified');
 assert.equal((await activate(await user({active:false,anonymous:true}),true)).reason,'unverified');
 assert.equal((await activate(null,true)).reason,'unverified');
 await assert.rejects(as(uid,'select public.redeem_parent_invite(null,null,false)'),e=>e.code==='42501');
 await db.query("insert into private.game_admissions(user_id,revoked_at) values($1,now())",[other]);
 assert.equal((await activate(other,true)).reason,'revoked');
 assert.equal((await activate(uid,true,'wrong')).reason,'consent_required');
 assert.equal((await activate(uid,true)).active,true);assert.equal((await activate(uid,true)).active,true);
 await db.query("update public.parent_access set state='revoked' where user_id=$1",[uid]);assert.equal((await activate(uid,true)).reason,'revoked');
});
test('accounts and slots cannot read each other; first write requires revision zero',async()=>{
 const a=await user(),b=await user();assert.equal((await write(a,bundle(),8)).reason,'conflict');
 assert.equal((await write(a,bundle())).revision,1);assert.equal((await read(a)).slots.length,1);
 assert.equal(await read(b,1),null);assert.equal((await read(b)).slots.length,0);assert.equal(await read(a,2),null);
 assert.equal((await read(a,1)).payload.main.save.missions.inventory.coin,12);
});
test('retries with the same operation are idempotent; reuse with different content is rejected',async()=>{
 const uid=await user(),operation=id(),payload=bundle();assert.equal((await write(uid,payload,0,operation)).revision,1);
 assert.equal((await write(uid,payload,0,operation)).revision,1);
 const changed=bundle();changed.main.save.missions.inventory.coin=13;assert.equal((await write(uid,changed,0,operation)).reason,'conflict');
 assert.equal((await write(uid,payload,0)).reason,'conflict');assert.equal((await read(uid,1)).revision,1);
});
test('rolling history preserves three revisions; stale writes do not replace a newer save',async()=>{
 const uid=await user();for(let i=0;i<5;i++){await age(uid);const payload=bundle();payload.main.save.missions.inventory.coin=i;assert.equal((await write(uid,payload,i)).revision,i+1);}
 const metadata=(await read(uid)).slots[0];assert.deepEqual(metadata.versions.map(v=>v.revision),[5,4,3]);assert.equal(await read(uid,1,1),null);
 assert.equal((await write(uid,bundle(),3)).reason,'conflict');assert.equal((await read(uid,1)).payload.main.save.missions.inventory.coin,4);
});
test('direct RPC bypass cannot store learner history, wrong-slot or extra top-level content',async()=>{
 const uid=await user();for(const bad of [
  {...bundle(),unexpected:true},
  {...bundle(),main:{...bundle().main,slot:2}},
  {...bundle(),main:{...bundle().main,save:{...bundle().main.save,learner:{}}}},
  {...bundle(),main:{...bundle().main,save:{...bundle().main.save,room:{transcript:'private'}}}},
 ])await assert.rejects(write(uid,bad),e=>e.code==='22023');
 assert.equal((await read(uid)).slots.length,0);
});
test('database rate and daily budgets survive rotated operation ids',async()=>{
 const uid=await user();await write(uid,bundle());assert.equal((await write(uid,bundle(),1)).reason,'rate_limited');await age(uid);
 await db.query('update private.cloud_save_heads set writes_today=100 where user_id=$1',[uid]);assert.equal((await write(uid,bundle(),1)).reason,'rate_limited');
 await db.query("update private.cloud_save_heads set write_day=(now() at time zone 'UTC')::date-1 where user_id=$1",[uid]);assert.equal((await write(uid,bundle(),1)).ok,true);
});
test('delete only removes own exact revision, retains generation marker, and does not affect other account or slots',async()=>{
 const a=await user(),b=await user();await write(a,bundle());await write(a,bundle(2));await write(b,bundle());
 const remove=(u,rev)=>as(u,'select public.delete_cloud_save(1::smallint,$1::bigint) as result',[rev]).then(r=>r[0].result);
 assert.equal((await remove(a,9)).reason,'conflict');assert.equal((await remove(a,1)).ok,true);assert.equal(await read(a,1),null);
 assert.equal((await read(a)).slots.find(s=>s.slot===1).empty,true);assert.equal((await read(a,2)).revision,1);assert.equal((await read(b,1)).revision,1);
 await age(a);assert.equal((await write(a,bundle(),1)).reason,'conflict');assert.equal((await write(a,bundle(),2)).revision,3);
});
test('revocation is honored on read/write/delete and repeated migrations preserve content',async()=>{
 const uid=await user();await write(uid,bundle());await db.exec(sql);assert.equal((await read(uid,1)).revision,1);
 await db.query("update public.parent_access set state='revoked' where user_id=$1",[uid]);
 await assert.rejects(read(uid),e=>e.code==='42501');await assert.rejects(write(uid,bundle(),1),e=>e.code==='42501');
 await assert.rejects(as(uid,'select public.delete_cloud_save(1::smallint,1::bigint)'),e=>e.code==='42501');
});
