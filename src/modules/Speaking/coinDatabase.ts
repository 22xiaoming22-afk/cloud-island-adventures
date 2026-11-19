import 'server-only';
import type {Sql} from 'postgres';
import type {ParentEnvironment} from '@/modules/ParentAccess/server';
import {speakingCoinSupabaseCA} from '@/modules/Speaking/coinSupabaseCA';

function connection(env:ParentEnvironment){
 try{
  const raw=env.SKYSPRIG_SPEAKING_COIN_DATABASE_URL;
  const project=new URL(env.SUPABASE_URL??'');
  const ref=/^([a-z]{20})\.supabase\.co$/.exec(project.hostname)?.[1];
  if(!raw||raw.length>4096||raw!==raw.trim()||!ref||project.protocol!=='https:')return null;
  const url=new URL(raw),username=decodeURIComponent(url.username),password=decodeURIComponent(url.password),port=Number(url.port||5432);
  if(!['postgres:','postgresql:'].includes(url.protocol)||url.hash||url.pathname!=='/postgres'||password.length<24||
   password.length>1024||/[\u0000-\u001f\u007f]/.test(password)||[...url.searchParams].length>1||
   [...url.searchParams].some(([key,value])=>key!=='sslmode'||value!=='verify-full'))return null;
  const direct=url.hostname===`db.${ref}.supabase.co`&&port===5432&&username==='skysprig_coin';
  const pooled=/^aws-[a-z0-9-]+\.pooler\.supabase\.com$/.test(url.hostname)&&[5432,6543].includes(port)&&username===`skysprig_coin.${ref}`;
  return direct||pooled?{host:url.hostname,port,username,password,database:'postgres'}:null;
 }catch{return null;}
}
let active:{key:string;sql:Promise<Sql>}|null=null;
export function coinBackend(env:ParentEnvironment=process.env){
 const config=connection(env);
 if(!config)return null;
 async function driver(){
  const key=env.SKYSPRIG_SPEAKING_COIN_DATABASE_URL!;
  if(active?.key===key)return active.sql;
  const previous=active;
  const sql=import('postgres').then(({default:postgres})=>postgres({...config,ssl:{ca:speakingCoinSupabaseCA,rejectUnauthorized:true},prepare:false,max:2,
   connect_timeout:5,idle_timeout:20,max_lifetime:300,fetch_types:false,debug:false,onnotice:()=>{},
   connection:{application_name:'skysprig-coin',statement_timeout:4000,lock_timeout:2000},
  }));
  active={key,sql};
  if(previous)void previous.sql.then(client=>client.end({timeout:1})).catch(()=>{});
  return sql;
 }
 return {
  async ready(){
   try{
    const sql=await driver();
    const [row]=await sql<{ready:boolean}[]>`
     select (current_user='skysprig_coin'
      and has_schema_privilege(current_user,'private','USAGE')
      and coalesce(has_function_privilege(current_user,to_regprocedure('private.speaking_coin_start_backend(uuid,text,integer,uuid,uuid)'),'EXECUTE'),false)
      and coalesce(has_function_privilege(current_user,to_regprocedure('private.speaking_coin_reserve_backend(uuid,text,uuid,integer,uuid)'),'EXECUTE'),false)
      and coalesce(has_function_privilege(current_user,to_regprocedure('private.speaking_coin_finish_backend(uuid,uuid,boolean)'),'EXECUTE'),false))
      as ready`;
    return row?.ready===true;
   }catch{return false;}
  },
  async start(user:string,mission:string,turns:number,request:string,seen:string|null){
   const sql=await driver();
   const [row]=await sql`select private.speaking_coin_start_backend(${user}::uuid,${mission}::text,${turns}::integer,${request}::uuid,${seen}::uuid) as out`;
   return row?.out;
  },
  async reserve(user:string,mission:string,run:string,turn:number,request:string){
   const sql=await driver();
   const [row]=await sql`select private.speaking_coin_reserve_backend(${user}::uuid,${mission}::text,${run}::uuid,${turn}::integer,${request}::uuid) as out`;
   return row?.out;
  },
  async finish(user:string,request:string,accepted:boolean|null){
   const sql=await driver();
   const [row]=await sql`select private.speaking_coin_finish_backend(${user}::uuid,${request}::uuid,${accepted}::boolean) as out`;
   return row?.out;
  },
 };
}
