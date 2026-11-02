import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import * as audio from '../src/modules/AdultTrial/trial.mjs';
const require=createRequire(import.meta.url),ts=require('typescript'),{NextResponse}=require('next/server');
const compiled=ts.transpileModule(readFileSync(new URL('../src/app/api/adult-speaking/route.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const site='https://adult.example';
function fixture(opt={}){
 let upstream=0,reserves=0;const ids=new Set(),module={exports:{}};
 const finish=r=>{r.headers.set('Cache-Control','private, no-store');return r;};
 const client={rpc:async(_,args)=>{
  if(opt.deny||args.ticket!=='A'.repeat(32))return{data:{state:'hidden'}};
  if(args.op==='reserve'){
   if(ids.has(args.attempt))return{data:{state:'rejected'}};
   ids.add(args.attempt);reserves++;return{data:{state:'reserved',turn:0,used:1,endsAt:new Date(Date.now()+10000).toISOString()}};
  }
  return{data:{state:args.op==='stop'?'closed':'active'}};
 }};
 vm.runInNewContext(compiled,{module,exports:module.exports,URL,process:{env:{OPENAI_API_KEY:opt.missingKey?'':'synthetic-not-a-real-key'}},require(name){
  if(name==='next/server')return{NextResponse};
  if(name.endsWith('/requests'))return{privateParentResponse:finish,parentRequestContext:async()=>({client,finish,config:{configured:true,siteUrl:site}})};
  if(name.endsWith('/server'))return{getParentAccess:async()=>({active:!opt.unauth})};
  if(name.endsWith('trial.mjs'))return audio;
  if(name.endsWith('judge.mjs'))return{judge:async()=>{upstream++;if(opt.fails)throw Error('secret details');return true;}};
  if(name.endsWith('/usageMeter'))return{REALTIME_MODEL:'synthetic'};throw Error(name);
 }});
 async function post(h={},body=Buffer.alloc(12000,9)){
  const headers={origin:site,'content-type':'application/octet-stream','x-trial-action':'answer','x-trial-ticket':'A'.repeat(32),'x-trial-attempt':randomUUID(),'x-trial-turn':'0',...h};
  const r=await module.exports.POST(new Request(site+'/api/adult-speaking',{method:'POST',headers,body}));
  assert.match(r.headers.get('Cache-Control'),/no-store/);return{status:r.status,data:await r.json()};
 }
 return{post,counts:()=>[reserves,upstream]};
}
test('only authenticated same-origin reserved audio may contact the judge',async()=>{
 for(const [opt,headers,body,status] of [
  [{unauth:true},{},undefined,403],[{missingKey:true},{},undefined,503],[{deny:true},{},undefined,403],
  [{},{origin:'https://elsewhere.example'},undefined,403],[{},{'x-trial-ticket':'wrong'},undefined,403],
  [{},{'content-type':'text/plain'},undefined,400],[{},{'x-trial-turn':'3'},undefined,400],
  [{},{},Buffer.alloc(12000),422],[{},{},Buffer.alloc(audio.maxBytes+1),413],
  [{},{'x-trial-action':'start'},Buffer.from('invalid'),400],
 ]){
  const f=fixture(opt);assert.equal((await f.post(headers,body)).status,status);assert.deepEqual(f.counts(),[0,0]);
 }
 const f=fixture();for(const body of [null,Buffer.alloc(0)])assert.equal((await f.post({'x-trial-action':'start'},body)).status,200);
 assert.deepEqual(f.counts(),[0,0]);
 const h={'x-trial-attempt':randomUUID()};
 assert.deepEqual((await f.post(h)).data,{correct:true,used:1});assert.equal((await f.post(h)).status,409);assert.deepEqual(f.counts(),[1,1]);
 const failing=fixture({fails:true});assert.deepEqual((await failing.post(h)).data,{error:'evaluation_failed',used:1});assert.equal((await failing.post(h)).status,409);assert.deepEqual(failing.counts(),[1,1]);
});
