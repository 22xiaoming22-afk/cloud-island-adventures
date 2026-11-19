// Synthetic local accounts. Never loads .env or connects to another database.
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';

const define=(suffix,name,email,operator=false)=>Object.freeze({
 id:'11000000-0000-4000-8000-00000000000'+suffix,sid:'22000000-0000-4000-8000-00000000000'+suffix,name,email,operator,
});
export const demoCoinAccounts=Object.freeze({
 operator:define('1','測試管理員','coin-admin@example.test',true),
 learner:define('2','測試玩家 A','cloud-learner@example.test'),
 learnerB:define('3','測試玩家 B','moon-learner@example.test'),
});
const identities=new Set(Object.values(demoCoinAccounts));
const load=name=>readFile(new URL('../supabase/migrations/'+name,import.meta.url),'utf8');
export async function createCoinFixture({allowed=Object.values(demoCoinAccounts)}={}){
 const db=new PGlite();
 try{
  await db.exec(`
   create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
   create schema auth; create schema private;
   create table auth.users(id uuid primary key,email text,created_at timestamptz not null default now(),
     email_confirmed_at timestamptz,deleted_at timestamptz,is_anonymous boolean);
   create table auth.sessions(id uuid primary key,user_id uuid references auth.users,not_after timestamptz);
   create table public.parent_access(user_id uuid primary key references auth.users,state text);
   create function auth.jwt() returns jsonb language sql stable as
     $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
   create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;
  `);
  await db.exec(await load('20261116154005_operator_readiness.sql'));
  await db.exec(await load('20261119034035_speaking_coin_wallet.sql'));
  for(const a of identities){
   await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values($1,$2,now(),false)',[a.id,a.email]);
   await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[a.sid,a.id]);
   await db.query("insert into public.parent_access values($1,'active')",[a.id]);
   if(a.operator)await db.query('insert into private.ops_admin(user_id) values($1)',[a.id]);
   if(allowed.includes(a))await db.query('insert into private.speaking_coin_access(user_id,can_grant) values($1,$2)',[a.id,a.operator]);
  }
 }catch(e){await db.close();throw e;}
 async function execute(a,fn,args=[],role='authenticated',sid=a?.sid){
  if(!identities.has(a)&&role!=='anon')throw Error('Use only synthetic fixture accounts');
  return db.transaction(async tx=>{
   if(role!=='service_role'&&role!=='skysprig_coin')await tx.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({sub:a?.id,session_id:sid})]);
   if(role==='authenticated')await tx.exec('set local role authenticated');
   else if(role==='anon')await tx.exec('set local role anon');
   else if(role==='service_role')await tx.exec('set local role service_role');
   else if(role==='skysprig_coin')await tx.exec('set local role skysprig_coin');
   else throw Error('Unknown fixture role');
   return (await tx.query(fn,args)).rows[0]?.value;
  });
 }
 return {
  db,execute,
  accounts:(actor,q='')=>execute(actor,'select public.ops_speaking_coin_accounts($1) as value',[q]),
  grant:(actor,target,amount,nonce)=>execute(actor,'select public.ops_speaking_coin_grant($1,$2,$3) as value',[target,amount,nonce]),
  status:(actor,mission)=>execute(actor,'select public.speaking_coin_status($1) as value',[mission]),
  open:(actor,mission,turns,nonce,seen=null)=>execute(actor,'select private.speaking_coin_start_backend($1,$2,$3,$4,$5) as value',[actor.id,mission,turns,nonce,seen],'skysprig_coin'),
  // Unit-only access to the internal progression primitive on a fresh,
  // embedded fixture. The application's route tests use reserve + finish.
  async answer(actor,run,turn,ok){
   if(!identities.has(actor))throw Error('Use only synthetic fixture accounts');
   return (await db.query('select private.speaking_coin_answer_for($1,$2,$3,$4) as value',[actor.id,run,turn,ok])).rows[0]?.value;
  },
 };
}
