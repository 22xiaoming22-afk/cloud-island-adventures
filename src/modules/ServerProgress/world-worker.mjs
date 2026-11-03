// Server-only database connection. Never accept a service_role key, administrator
// connection string, query parameters, arbitrary host or a certificate override.
import postgres from 'postgres';
import {supabaseCA} from './supabaseCA.mjs';
export function worldDatabaseOptions(env){
 try{
  const project=new URL(env.SUPABASE_URL),u=new URL(env.SKYSPRIG_WORLD_DATABASE_URL);
  const ref=/^([a-z]{20})\.supabase\.co$/.exec(project.hostname)?.[1];
  if(!ref||project.origin!==`https://${ref}.supabase.co`||project.href!==project.origin+'/'||
   !['postgres:','postgresql:'].includes(u.protocol)||u.pathname!=='/postgres'||u.search||u.hash)return null;
  const name=decodeURIComponent(u.username),password=decodeURIComponent(u.password),port=Number(u.port||5432);
  if(password.length<24||password.length>1024||/[\x00-\x1f\x7f]/.test(password))return null;
  const valid=u.hostname===`db.${ref}.supabase.co`&&port===5432&&name==='skysprig_world'||
   /^aws-[a-z0-9-]+\.pooler\.supabase\.com$/.test(u.hostname)&&[5432,6543].includes(port)&&name===`skysprig_world.${ref}`;
  if(!valid)return null;
  return {host:u.hostname,port,username:name,password,database:'postgres',ssl:{rejectUnauthorized:true,ca:supabaseCA},
   prepare:false,max:3,connect_timeout:4,idle_timeout:20,max_lifetime:300,fetch_types:false,debug:false,onnotice:()=>{},
   connection:{application_name:'skysprig-world',statement_timeout:4000,lock_timeout:1800}};
 }catch{return null;}
}
let pool=null;
export function worldIO(user,session){
 if(!pool){const config=worldDatabaseOptions(process.env);if(!config)throw Error('unavailable');pool=postgres(config);}
 return bindWorldIO(pool,user,session);
}
// Also usable on a transaction-bound driver. Give postgres.js a JSON value,
// not pre-serialized text; retries use SQL NULL when there is no snapshot.
export function bindWorldIO(sql,user,session){
 return {async load(){const [r]=await sql`select private.world_load(${user}::uuid,${session}::uuid) as result`;return r.result;},
  async commit(id,base,room,cmd,snapshot){const [r]=await sql`select private.world_commit(${user}::uuid,${session}::uuid,${id}::uuid,${base}::bigint,${room}::bigint,${sql.json(cmd)}::jsonb,${snapshot==null?null:sql.json(snapshot)}::jsonb) as result`;return r.result;}};
}
