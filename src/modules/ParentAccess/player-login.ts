import 'server-only';
import {createHmac} from 'node:crypto';
import {isIP} from 'node:net';
import type {Sql} from 'postgres';
import type {ParentEnvironment} from './server';
import {normalizePlayerUsername} from './username-policy.mjs';
import {speakingCoinSupabaseCA} from '../Speaking/coinSupabaseCA';

type LoginDatabase={host:string;port:number;username:string;password:string;database:'postgres'};
export type PlayerLoginIdentity={userId:string;email:string};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Accept only this project's constrained role, never postgres or a secret API key. */
function loginDatabase(env:ParentEnvironment):LoginDatabase|null{
 try{
  const raw=env.PLAYER_LOGIN_DATABASE_URL;
  if(!raw||raw.length>4096||raw!==raw.trim()||/[\u0000-\u0020\u007f]/.test(raw))return null;
  const project=new URL(env.SUPABASE_URL??'');
  if(project.protocol!=='https:'||project.username||project.password||project.port||project.search||project.hash||project.pathname!=='/')return null;
  const match=/^([a-z]{20})\.supabase\.co$/.exec(project.hostname);
  if(!match)return null;
  const url=new URL(raw),ref=match[1];
  if(!['postgres:','postgresql:'].includes(url.protocol)||url.hash||url.pathname!=='/postgres')return null;
  // Driver options are built below. No arbitrary URI options or SSL downgrades.
  const parameters=[...url.searchParams];
  if(parameters.length>1||parameters.some(([key,value])=>key!=='sslmode'||value!=='verify-full'))return null;
  const username=decodeURIComponent(url.username),password=decodeURIComponent(url.password);
  if(password.length<24||password.length>1024||/[\u0000-\u001f\u007f]/.test(password))return null;
  const port=Number(url.port||5432);
  const direct=url.hostname===`db.${ref}.supabase.co`&&port===5432&&username==='skysprig_login';
  const pooled=/^aws-[a-z0-9-]+\.pooler\.supabase\.com$/.test(url.hostname)&&[5432,6543].includes(port)&&username===`skysprig_login.${ref}`;
  if(!direct&&!pooled)return null;
  return{host:url.hostname,port,username,password,database:'postgres'};
 }catch{return null;}
}

export function playerLoginConfigured(env:ParentEnvironment=process.env):boolean{return loginDatabase(env)!==null;}

// A forwarding header is only a best-effort throttle hint, never an identity.
// The SQL function also enforces global and username limits, even if spoofed.
function clientBucket(request:Request,config:LoginDatabase):string{
 const forwarded=request.headers.get('x-forwarded-for')??'';
 const parts=forwarded.length<=512?forwarded.split(',').map(value=>value.trim()):[];
 const candidate=parts.length>0&&parts.length<=10?parts.at(-1)??'':'';
 const client=isIP(candidate)?candidate.toLowerCase():'unknown';
 return createHmac('sha256',config.password).update('skysprig-login-v1\0'+client).digest('hex');
}

let cached:{fingerprint:string;client:Promise<Sql>}|null=null;
async function loginClient(config:LoginDatabase):Promise<Sql>{
 const fingerprint=createHmac('sha256',config.password).update(config.host+'\0'+config.port+'\0'+config.username).digest('hex');
 if(cached?.fingerprint===fingerprint)return cached.client;
 const previous=cached;
 const client=import('postgres').then(({default:postgres})=>postgres({
  ...config,ssl:{ca:speakingCoinSupabaseCA,rejectUnauthorized:true},prepare:false,max:1,
  connect_timeout:5,queue_timeout:2,idle_timeout:20,max_lifetime:300,
  fetch_types:false,debug:false,onnotice:()=>{},
  connection:{application_name:'skysprig-login',statement_timeout:3000,lock_timeout:1500},
 }));
 cached={fingerprint,client};
 if(previous)void previous.client.then(sql=>sql.end({timeout:1})).catch(()=>{});
 try{return await client;}catch{if(cached?.client===client)cached=null;throw Error('Login unavailable');}
}

/** Server only. Returns no provider error or account existence reason. */
export async function lookupPlayerLogin(identifier:string,request:Request,env:ParentEnvironment=process.env):Promise<PlayerLoginIdentity|null>{
 const username=normalizePlayerUsername(identifier),config=loginDatabase(env);
 if(!username||!config)return null;
 try{
  const sql=await loginClient(config),bucket=clientBucket(request,config);
  const rows=await sql<{result:unknown}[]>`select private.resolve_player_login(${username}::text,${bucket}::text) as result`;
  if(rows.length!==1)return null;
  const result=rows[0]?.result;
  if(!result||typeof result!=='object'||!('ok' in result)||result.ok!==true||!('user_id' in result)||!('email' in result))return null;
  const {user_id,email}=result;
  if(typeof user_id!=='string'||!uuid.test(user_id)||typeof email!=='string'||email.length>254||email!==email.trim()||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return null;
  return{userId:user_id,email};
 }catch{return null;}
}
