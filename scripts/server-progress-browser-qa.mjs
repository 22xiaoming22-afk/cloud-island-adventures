import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {randomUUID} from 'node:crypto';
// Local QA only. Both servers bind loopback. All SQL data disappears on exit.
if(process.env.NODE_ENV==='production')throw Error('Only run this harness in development.');
const root=fileURLToPath(new URL('../',import.meta.url));
const require=createRequire(import.meta.url);
const {PGlite}=require('@electric-sql/pglite');
const db=new PGlite(),firstSession=randomUUID();
const uid='10000000-0000-4000-8000-000000000001';
await db.exec(`create role anon nologin;create role authenticated nologin;create schema auth;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,is_anonymous boolean default false,raw_user_meta_data jsonb default '{}');
create table auth.sessions(id uuid primary key,user_id uuid,created_at timestamptz);
create function auth.jwt() returns jsonb language sql stable as $qa$select jsonb_build_object('session_id',current_setting('request.jwt.claim.sid',true))$qa$;
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;`);
for(const file of ['20261031135733_parent_access.sql','20261101150347_account_cloud_saves.sql','20261102014711_server_progress_authority.sql','20261102062324_single_account_adventure.sql','20261103065506_lantern_trail_levels.sql'])await db.exec(fs.readFileSync(root+'/supabase/migrations/'+file,'utf8'));
await db.query("insert into auth.users(id,email,email_confirmed_at) values($1,'synthetic@example.invalid',now())",[uid]);
await db.query("insert into public.parent_access(user_id,state,policy_version,consented_at) values($1,'active','synthetic',now())",[uid]);
await db.query('insert into private.online_rollout(user_id,enabled) values($1,true)',[uid]);
await db.query("insert into auth.sessions values($1,$2,now())",[firstSession,uid]);
async function as(query,args=[],sid=firstSession){return db.transaction(async tx=>{await tx.exec('set local role authenticated');await tx.query("select set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claim.sid',$2,true)",[uid,sid]);return(await tx.query(query,args)).rows[0].result;});}
const read=slot=>as('select public.read_online_progress($1::smallint) as result',[slot]);
const command=(slot,revision,id,intent)=>as('select public.command_online_progress($1::smallint,$2::bigint,$3::uuid,$4::jsonb) as result',[slot,revision,id,JSON.stringify(intent)]);
await command(1,0,randomUUID(),{type:'initialize',policy:'server-progress-v1'});
// Only synthetic fixture setup may seed a starting balance.
await db.query("update private.online_slots set state=jsonb_set(jsonb_set(state,'{missions,inventory}',jsonb_build_object('Poké Coin',20)),'{player}',jsonb_build_object('version',1,'name','Cloud Tester','gender','boy')) where user_id=$1 and slot=1",[uid]);
let lose=false;
const send=(res,status,value)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
const body=async req=>{let value='';for await(const chunk of req){value+=chunk;if(value.length>8192)throw Error('too large');}return JSON.parse(value);};
const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1:3174');
  if(req.headers.host!=='127.0.0.1:3174'||url.origin!=='http://127.0.0.1:3174'||!req.url.startsWith('/')||(req.method==='POST'&&req.headers.origin!==url.origin)){send(res,403,{error:'loopback_only'});return;}
  if(url.pathname==='/__synthetic-session'&&req.method==='GET'){const active=await as('select public.current_game_session() as result');send(res,200,{configured:true,authenticated:active,active,userId:active?uid:null,status:active?'active':'replaced'});return;}
  if(url.pathname==='/__synthetic-progress'){
   if(req.method==='GET'){send(res,200,{accountId:uid,data:await read(Number(url.searchParams.get('slot')))});return;}
   if(req.method!=='POST'){send(res,405,{error:'test-only'});return;}
   const row=await body(req);if(row.accountId!==uid){send(res,409,{error:'account_changed'});return;}
   const data=await command(row.slot,row.revision,row.requestId,row.command);
   if(!data.ok){send(res,data.reason==='conflict'?409:422,{error:data.reason});return;}
   if(lose){lose=false;send(res,503,{error:'unavailable'});return;}
   send(res,200,{accountId:uid,data});return;
  }
  if(url.pathname==='/__synthetic-scenario'&&req.method==='POST'){
   const row=await body(req);if(row.action==='lose-next-reply'){lose=true;send(res,200,{message:'The next successful command will commit, then its reply will be lost.'});return;}
   if(row.action==='other-device'){const sid=randomUUID();await db.query('insert into auth.sessions values($1,$2,clock_timestamp())',[sid,uid]);const ok=await as('select public.current_game_session() as result',[],sid);send(res,200,{message:ok?'Device B has signed in. Device A can no longer save.':'Sign-in was not confirmed.'});return;}
   send(res,400,{error:'unknown scenario'});return;
  }
  // Never forward browser cookies, authorization, or POST bodies to the dev app.
  if(req.method!=='GET'&&req.method!=='HEAD'){send(res,405,{error:'test-only'});return;}
  if(!(url.pathname==='/labs/transaction-check/integration'||/^\/(?:_next\/|assets\/|fonts\/|branding\/)/.test(url.pathname)||/^(?:\/[a-zA-Z0-9.-]+\.(?:css|ico|svg|png))$/.test(url.pathname))){send(res,404,{error:'fixture_only'});return;}
  const upstream=await fetch('http://127.0.0.1:3173'+url.pathname+url.search,{method:req.method,redirect:'error'});
  const headers={};for(const[k,v]of upstream.headers)if(!['content-encoding','transfer-encoding','content-length','set-cookie'].includes(k))headers[k]=v;
  res.writeHead(upstream.status,headers);res.end(Buffer.from(await upstream.arrayBuffer()));
 }catch{send(res,503,{error:'test_unavailable'});}
});
server.on('upgrade',(req,socket,head)=>{
 if(req.headers.host!=='127.0.0.1:3174'||req.headers.origin!=='http://127.0.0.1:3174'||!req.url?.startsWith('/_next/')){socket.destroy();return;}
 const upstream=net.connect(3173,'127.0.0.1',()=>{
  const headers=['GET '+req.url+' HTTP/1.1','Host: 127.0.0.1:3173','Origin: http://127.0.0.1:3173'];
  for(const name of ['upgrade','connection','sec-websocket-key','sec-websocket-version','sec-websocket-protocol'])if(req.headers[name])headers.push(name+': '+req.headers[name]);
  upstream.write(headers.join('\r\n')+'\r\n\r\n');if(head.length)upstream.write(head);socket.pipe(upstream).pipe(socket);
 });upstream.on('error',()=>socket.destroy());socket.on('error',()=>upstream.destroy());socket.on('close',()=>upstream.destroy());
});
server.listen(3174,'127.0.0.1',()=>console.log('Synthetic SQL harness ready on http://127.0.0.1:3174/labs/transaction-check/integration'));
process.on('SIGINT',()=>{server.close();void db.close().finally(()=>process.exit());});
