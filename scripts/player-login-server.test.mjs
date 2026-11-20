import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import net from 'node:net';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const adjacent=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const root=fs.existsSync(path.join(adjacent,'src/modules/ParentAccess/server.ts'))?adjacent:process.cwd();
const require=createRequire(path.join(root,'package.json')),ts=require('typescript');
const policySource=fs.readFileSync(path.join(root,'src/modules/ParentAccess/username-policy.mjs'),'utf8');
const source=fs.readFileSync(path.join(root,'src/modules/ParentAccess/player-login.ts'),'utf8');
const caSource=fs.readFileSync(path.join(root,'src/modules/Speaking/coinSupabaseCA.ts'),'utf8');
function compiled(text,filename){return ts.transpileModule(text,{fileName:filename,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;}
const policyModule={exports:{}};
vm.runInNewContext(compiled(policySource,'username-policy.ts'),{module:policyModule,exports:policyModule.exports,Set});
const caModule={exports:{}};
vm.runInNewContext(compiled(caSource,'coinSupabaseCA.ts'),{module:caModule,exports:caModule.exports});
const policy=policyModule.exports,project='a'.repeat(20),UID='11111111-2222-4333-8444-555555555555';
const password='Synthetic-only-fixture-password-123456';
// Built from synthetic pieces so no credential-shaped connection URI is stored.
const connection=({role='skysprig_login.'+project,host='aws-0-ap-northeast-1.pooler.supabase.com',port=6543,scheme='postgresql:',secret=password,pathname='/postgres',search=''}={})=>{
 const url=new URL(scheme+'//'+host+':'+port+pathname);url.username=role;url.password=secret;url.search=search;return url.href;
};
const environment=(value=connection())=>({SUPABASE_URL:'https://'+project+'.supabase.co',PLAYER_LOGIN_DATABASE_URL:value});
const request=(forwarded)=>new Request('https://parents.example/parents/actions',{headers:forwarded===undefined?{}:{'x-forwarded-for':forwarded}});
function fixture({result={ok:true,user_id:UID,email:'synthetic-parent@example.test'},rows,fail=false,driverFail=false}={}){
 const calls=[],module={exports:{}};
 const driver=options=>{
  calls.push(['driver',options]);if(driverFail)throw Error('Synthetic secret error must not escape');
  const sql=async(strings,...parameters)=>{calls.push(['query',[...strings],parameters]);if(fail)throw Error('Synthetic query error must not escape');return rows??[{result}];};
  sql.end=async options=>calls.push(['end',options]);return sql;
 };
 vm.runInNewContext(compiled(source,'player-login.ts'),{module,exports:module.exports,process:{env:{}},URL,Request,console:{log(){throw Error('No secret logging');},error(){throw Error('No secret logging');}},require:name=>{
  if(name==='server-only')return{};
  if(name==='node:crypto')return crypto;
  if(name==='node:net')return net;
  if(name==='./username-policy.mjs')return policy;
  if(name==='../Speaking/coinSupabaseCA')return caModule.exports;
  if(name==='postgres')return{__esModule:true,default:driver};
  throw Error('Unexpected server dependency '+name);
 }},{filename:'player-login.ts'});
 return{api:module.exports,calls};
}
test('username normalization is ASCII, case-insensitive, bounded and separate from reserved claim names',()=>{
 assert.equal(policy.PLAYER_USERNAME_POLICY_VERSION,'player-account-v1-20261101');
 for(const [input,expected]of [[' Player_12 ','player_12'],['AA','aa'],['a'.repeat(24),'a'.repeat(24)],[' GM ','gm']])assert.equal(policy.normalizePlayerUsername(input),expected);
 for(const input of [null,{},1,'a','1start','a'.repeat(25),'你好','ab-cd','a.b','a@b','ab\0cd','a b','a'.repeat(65)])assert.equal(policy.normalizePlayerUsername(input),null,String(input));
 for(const input of ['admin','administrator','root','system','support','staff','moderator','gm'])assert.equal(policy.playerUsernameReserved(input.toUpperCase()),true);
 for(const input of ['player_12','game_master','adventure',null])assert.equal(policy.playerUsernameReserved(input),false);
});
test('valid connection settings use only the dedicated role and the configured project',()=>{
 const {api,calls}=fixture();
 assert.equal(api.playerLoginConfigured(environment()),true);
 assert.equal(api.playerLoginConfigured(environment(connection({port:5432}))),true);
 assert.equal(api.playerLoginConfigured(environment(connection({host:'db.'+project+'.supabase.co',port:5432,role:'skysprig_login'}))),true);
 assert.equal(api.playerLoginConfigured(environment(connection({search:'?sslmode=verify-full'}))),true);
 assert.deepEqual(calls,[],'configuration must not instantiate driver or connect');
});
test('unsafe, mismatched or privileged connection settings fail closed without opening a driver',async()=>{
 const {api,calls}=fixture(),bad=[undefined,'',connection({role:'postgres.'+project}),connection({role:'service_role'}),connection({role:'skysprig_login.'+'b'.repeat(20)}),connection({role:'skysprig_login'}),connection({host:'localhost'}),connection({host:'aws-0-ap-northeast-1.pooler.supabase.com.evil.example'}),connection({host:'db.'+'b'.repeat(20)+'.supabase.co',role:'skysprig_login',port:5432}),connection({port:1234}),connection({secret:'short'}),connection({secret:'x'.repeat(1025)}),connection({secret:'x'.repeat(30)+'\n'}),connection({pathname:'/other'}),connection({scheme:'https:'}),connection({search:'?sslmode=require'}),connection({search:'?sslmode=verify-full&sslmode=verify-full'}),connection({search:'?host=evil.example'}),connection()+'#fragment',' '+connection(),connection()+' '];
 for(const value of bad){
  const env={SUPABASE_URL:'https://'+project+'.supabase.co',PLAYER_LOGIN_DATABASE_URL:value};
  assert.equal(api.playerLoginConfigured(env),false,'bad fixture index '+bad.indexOf(value));
  assert.equal(await api.lookupPlayerLogin('player12',request(),env),null);
 }
 for(const supabase of ['http://'+project+'.supabase.co','https://evil.example','https://'+project+'.supabase.co/other','https://'+project+'.supabase.co?x=1'])assert.equal(api.playerLoginConfigured({...environment(),SUPABASE_URL:supabase}),false);
 assert.deepEqual(calls,[]);
});
test('lookup uses parameter binding and strict TLS, bounded resources and no broad credential client',async()=>{
 const f=fixture(),result=await f.api.lookupPlayerLogin(' PLAYER12 ',request('198.51.100.20'),environment());
 assert.deepEqual(JSON.parse(JSON.stringify(result)),{userId:UID,email:'synthetic-parent@example.test'});
 const config=f.calls.find(call=>call[0]==='driver')[1];
 assert.equal(config.username,'skysprig_login.'+project);assert.equal(config.password,password);
 assert.equal(config.ssl.ca,caModule.exports.speakingCoinSupabaseCA);
 assert.match(config.ssl.ca,/^-----BEGIN CERTIFICATE-----/);
 assert.equal(config.ssl.rejectUnauthorized,true);assert.equal(config.prepare,false);assert.equal(config.max,1);assert.equal(config.connect_timeout,5);assert.equal(config.queue_timeout,2);assert.equal(config.connection.statement_timeout,3000);assert.equal(config.connection.lock_timeout,1500);assert.equal(config.debug,false);assert.equal(config.fetch_types,false);
 const query=f.calls.find(call=>call[0]==='query');assert.match(query[1].join(''),/^select private\.resolve_player_login\(::text,::text\) as result$/);
 assert.equal(query[2][0],'player12');assert.match(query[2][1],/^[a-f0-9]{64}$/);assert.ok(!JSON.stringify(query).includes('198.51.100.20'));
 assert.ok(!source.includes('console.'));assert.ok(!source.includes('service_role'));
});
test('unknown and malformed results or provider failures return only a generic null',async()=>{
 for(const options of [{result:{ok:false,reason:'invalid_credentials'}},{result:{ok:false,reason:'rate_limited'}},{result:null},{result:{ok:true,user_id:'not-a-uuid',email:'safe@example.test'}},{result:{ok:true,user_id:UID,email:' malformed@example.test'}},{result:{ok:true,user_id:UID,email:'not-an-email'}},{result:{ok:true,user_id:UID,email:'a'.repeat(255)}},{rows:[]},{rows:[{},{}]},{fail:true},{driverFail:true}]){
  const f=fixture(options);assert.equal(await f.api.lookupPlayerLogin('player12',request(),environment()),null);
 }
});
test('invalid username has no lookup side effects and reserved login handles remain usable if manually assigned',async()=>{
 const f=fixture();for(const input of ['a','1ab','a'.repeat(25),'unsafe\' or true--'])assert.equal(await f.api.lookupPlayerLogin(input,request(),environment()),null);
 assert.deepEqual(f.calls,[]);assert.notEqual(await f.api.lookupPlayerLogin('gm',request(),environment()),null);
});
test('connection reuse is bounded and a changed credential closes the prior pool without logging',async()=>{
 const f=fixture();await f.api.lookupPlayerLogin('player12',request(),environment());await f.api.lookupPlayerLogin('another',request(),environment());assert.equal(f.calls.filter(call=>call[0]==='driver').length,1);
 await f.api.lookupPlayerLogin('player12',request(),environment(connection({secret:password+'changed'})));await Promise.resolve();assert.equal(f.calls.filter(call=>call[0]==='driver').length,2);assert.equal(f.calls.filter(call=>call[0]==='end').length,1);
});
test('client hints are HMACed, bounded, share unknown fallback, and are never used as authentication',async()=>{
 const f=fixture(),bucket=async value=>{await f.api.lookupPlayerLogin('player12',request(value),environment());return f.calls.filter(call=>call[0]==='query').at(-1)[2][1];};
 const normal=await bucket('198.51.100.20'),proxied=await bucket('203.0.113.4, 198.51.100.20');assert.equal(normal,proxied);
 const missing=await bucket();assert.equal(missing,await bucket('not-an-ip'));assert.equal(missing,await bucket('x'.repeat(513)));assert.equal(missing,await bucket(Array(11).fill('198.51.100.20').join(',')));
 assert.notEqual(normal,missing);assert.notEqual(normal,await bucket('198.51.100.21'));assert.equal(await bucket('2001:DB8::1'),await bucket('2001:db8::1'));
});
