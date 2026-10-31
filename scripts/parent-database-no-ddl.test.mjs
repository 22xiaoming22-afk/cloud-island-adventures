import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve,sep} from 'node:path';

const require=createRequire(import.meta.url),{PGlite}=require('@electric-sql/pglite');
const directory=process.env.PARENT_DATABASE_TEST_MIGRATIONS_DIR
 ?pathToFileURL(resolve(process.env.PARENT_DATABASE_TEST_MIGRATIONS_DIR)+sep)
 :new URL('../supabase/migrations/',import.meta.url);
const candidates=fs.readdirSync(directory).filter(name=>name.endsWith('.sql')).map(name=>fs.readFileSync(new URL(name,directory),'utf8')).filter(sql=>sql.includes('-- Cloud Island Parent Access - schema v1'));
assert.equal(candidates.length,1);
const script=fs.readFileSync(new URL('../supabase/validation/parent-access.no-ddl.rollback.sql',import.meta.url),'utf8');
let database;
before(async()=>{
 database=new PGlite();
 await database.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth;
  create table auth.users(id uuid primary key,email_confirmed_at timestamptz,raw_user_meta_data jsonb not null default '{}'::jsonb);
  create function auth.uid() returns uuid language sql stable as
   $$ select nullif(pg_catalog.current_setting('request.jwt.claim.sub',true),'')::uuid $$;
  grant usage on schema auth to anon,authenticated;
  grant execute on function auth.uid() to anon,authenticated;
 `);
 await database.transaction(tx=>tx.exec(candidates[0]));
});
after(async()=>{await database?.close();});

async function snapshot(){
 const tables=['auth.users','public.parent_access','private.invite_codes','private.invite_attempts'];
 const counts=await Promise.all(tables.map(async table=>(await database.query('select count(*) as n from '+table)).rows[0].n));
 const session=(await database.query(`select current_user as owner,
  nullif(pg_catalog.current_setting('cloud_island.parent_validation',true),'') as validation,
  nullif(pg_catalog.current_setting('request.jwt.claim.sub',true),'') as claim,
  nullif(pg_catalog.current_setting('request.jwt.claims',true),'') as claims`)).rows[0];
 return {counts,session};
}
async function executeAndVerifyRollback(sql){
 const before=await snapshot();
 try{
  const results=await database.exec(sql);
  const payload=results.flatMap(result=>result.rows||[]).find(row=>Object.hasOwn(row,'validation'))?.validation;
  assert.ok(payload,'The SELECT before ROLLBACK must return the validation report.');
  // Check BEFORE any defensive cleanup; otherwise a missing script ROLLBACK
  // could be masked by the test harness.
  assert.deepEqual(await snapshot(),before);
  assert.equal(payload.ownerRestored,true);
  const serialized=JSON.stringify(payload);
  assert.doesNotMatch(serialized,/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/i);
  assert.doesNotMatch(serialized,/[a-f0-9]{32}/i);
  return payload;
 }finally{await database.exec('rollback;');}
}

test('no-DDL validation source has only transaction controls, DO and synthetic DML',()=>{
 const executable=script.replace(/--[^\n]*/g,'');
 const statements=executable.replace(/'(?:''|[^'])*'/g,"''");
 assert.doesNotMatch(statements,/\b(?:create|alter|drop|grant|revoke|truncate|raise)\b/i);
 for(const match of executable.matchAll(/\bexecute\s+([^;]+);/gi)){
  assert.match(match[1].trim(),/^(?:'set local role (?:anon|authenticated)'|pg_catalog\.format\('set local role %I',v_owner\))$/i);
 }
 assert.match(executable,/^begin;/m);assert.match(executable,/rollback;\s*$/);
 assert.doesNotMatch(executable,/\bcommit\s*;/i);
 assert.ok(script.includes("pg_catalog.set_config('cloud_island.parent_validation'"));
 assert.doesNotMatch(script,/sqlerrm/i);
});

test('no-DDL success returns all eleven checks and rolls back rows, role and local GUCs',async()=>{
 const result=await executeAndVerifyRollback(script);
 assert.equal(result.all_passed,true);assert.equal(result.checkCount,11);
 assert.equal(result.checks.length,11);assert.ok(result.checks.every(check=>check.passed===true));
});

test('no-DDL unexpected SQL failure returns a generic flag, restores owner and still executes ROLLBACK',async()=>{
 const marker='-- NO_DDL_FAILURE_INJECTION_POINT';
 assert.equal(script.split(marker).length,2);
 // Fail while SET ROLE authenticated is active, after synthetic inserts. No
 // RAISE or test-only DDL is added; division by zero reaches the DO handler.
 const failing=script.replace(marker,'perform 1/0;');
 const result=await executeAndVerifyRollback(failing);
 assert.equal(result.all_passed,false);
 assert.ok(result.checks.some(check=>check.check_name==='unexpected_validation_failure'&&check.passed===false&&check.detail==='SQLSTATE=22012'));
});
