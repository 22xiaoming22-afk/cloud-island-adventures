import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {randomUUID,randomBytes,createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {audible,maxBytes,limitedBody,turns} from '../src/modules/AdultTrial/trial.mjs';
import {judge} from '../src/modules/AdultTrial/judge.mjs';

test('one operator ticket, one verified live session, three atomic non-replayable reservations',async()=>{
 const db=new PGlite(),uid=randomUUID(),other=randomUUID(),sid=randomUUID(),alternate=randomUUID(),otherSession=randomUUID();
 const code=randomBytes(24).toString('base64url'),hash=createHash('sha256').update(code).digest();
 try{
  await db.exec(`create role anon;create role authenticated;create schema private;grant usage on schema private to authenticated;
   create schema auth; create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean);
   create table auth.sessions(id uuid primary key,user_id uuid,not_after timestamptz);
   create table public.parent_access(user_id uuid,state text);
   create function auth.uid() returns uuid language sql as $$select current_setting('fixture.uid')::uuid$$;
   create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('session_id',current_setting('fixture.sid'))$$;`);
  await db.exec(readFileSync(new URL('../supabase/migrations/20261102110449_adult_speaking_trial.sql',import.meta.url),'utf8'));
  await db.query("insert into auth.users values ($1,now(),false),($2,now(),false)",[uid,other]);
  await db.query("insert into public.parent_access values ($1,'active'),($2,'active')",[uid,other]);
  await db.query("insert into auth.sessions values ($1,$2,null),($3,$2,null),($4,$5,null)",[sid,uid,alternate,otherSession,other]);
  await db.query("insert into private.adult_speaking_trials(user_id,ticket_hash,claim_before) values ($1,$2,now()+interval '1 hour')",[uid,hash]);
  async function role(user,session){await db.exec('reset role');await db.query("select set_config('fixture.uid',$1,false),set_config('fixture.sid',$2,false)",[user,session]);await db.exec('set role authenticated');}
  const rpc=async(op,proof=code,attempt=null,turn=null)=>(await db.query('select public.adult_speaking_trial($1,$2,$3,$4) as answer',[op,proof,attempt,turn])).rows[0].answer;
  await role(other,otherSession);assert.equal((await rpc('start')).state,'hidden');
  await role(uid,sid);await assert.rejects(db.query('select * from private.adult_speaking_trials'));
  assert.equal((await rpc('reserve',code,randomUUID(),0)).state,'hidden');
  assert.equal((await rpc('start','x'.repeat(32))).state,'hidden');
  assert.equal((await rpc('status','')).state,'ready');
  const start=await rpc('start');assert.equal(start.state,'active');
  assert.equal((await rpc('start')).endsAt,start.endsAt);
  assert.equal((await rpc('check','B'.repeat(32))).state,'hidden');assert.equal((await rpc('check')).state,'active');
  await role(uid,alternate);assert.equal((await rpc('start')).state,'closed');
  await role(uid,sid);const id=randomUUID();
  assert.equal((await rpc('reserve','x'.repeat(32),id,0)).state,'hidden');
  assert.equal((await rpc('reserve',code,id,1)).state,'rejected');
  assert.equal((await rpc('reserve',code,id,0)).used,1);
  assert.equal((await rpc('reserve',code,id,0)).state,'rejected');
  assert.equal((await rpc('reserve',code,randomUUID(),0)).state,'rejected');
  await db.exec("reset role;update private.adult_speaking_trials set ends_at=now()-interval '1 minute';set role authenticated");
  assert.equal((await rpc('reserve',code,randomUUID(),1)).state,'closed');
  await db.exec("reset role;update private.adult_speaking_trials set ends_at=now()+interval '1 minute';update public.parent_access set state='revoked';set role authenticated");
  assert.equal((await rpc('reserve',code,randomUUID(),1)).state,'hidden');
  await db.exec("reset role;update public.parent_access set state='active';set role authenticated");
  assert.equal((await rpc('reserve',code,randomUUID(),1)).used,2);
  assert.equal((await rpc('reserve',code,randomUUID(),2)).used,3);
  assert.equal((await rpc('start')).state,'closed');assert.equal((await rpc('reserve',code,randomUUID(),0)).state,'closed');
  await db.exec("reset role;update private.adult_speaking_trials set attempts='{}';set role authenticated");
  assert.equal((await rpc('stop')).state,'closed');assert.equal((await rpc('start')).state,'closed');
  await db.exec('reset role;delete from auth.sessions;set role authenticated');
  assert.equal((await rpc('status')).state,'hidden');
  await db.exec('reset role;set role anon');await assert.rejects(rpc('status'));
 }finally{await db.close();}
});
test('PCM is bounded by actual bytes; silence, short or malformed samples never qualify',async()=>{
 const request=bytes=>new Request('http://fixture.invalid',{method:'POST',body:bytes});
 assert.equal(audible(Buffer.alloc(12000)),false);assert.equal(audible(Buffer.alloc(12001,3)),false);
 assert.equal(audible(Buffer.alloc(8000,9)),false);assert.equal(audible(Buffer.alloc(12000,9)),true);
 await assert.rejects(limitedBody(request(Buffer.alloc(maxBytes+1)),maxBytes));assert.equal((await limitedBody(request(Buffer.alloc(12)),12)).length,12);
 const manifest=JSON.parse(readFileSync(new URL('../public/assets/cultivation/speech-mini-v1/manifest.json',import.meta.url),'utf8'));
 for(const q of turns)assert.ok(Object.values(manifest.entries).some(e=>e.text===q.prompt&&e.url.endsWith('/'+q.clip+'.wav')));
});
test('bounded socket sends one evaluation, parses only a completed named function and always disconnects',async()=>{
 for(const scenario of ['correct','incorrect','bogus','error','abort','closed']){
  const s=new EventEmitter(),sent=[];let terminated=0;s.send=x=>sent.push(JSON.parse(x));s.terminate=()=>{terminated++;};
  const controller=new AbortController();
  const promise=judge({key:'synthetic',model:'fixture',pcm:Buffer.alloc(12000,9),question:turns[0],signal:controller.signal,connect:()=>s});
  const emit=o=>s.emit('message',Buffer.from(JSON.stringify(o)));
  for(const type of ['session.created','session.updated','input_audio_buffer.committed','input_audio_buffer.committed'])emit({type});
  assert.deepEqual(sent.map(x=>x.type),['session.update','input_audio_buffer.append','input_audio_buffer.commit','response.create']);
  assert.deepEqual(sent[0].session.output_modalities,['text']);assert.equal(sent[0].session.audio.input.turn_detection,null);
  if(scenario==='abort')controller.abort();else if(scenario==='closed')s.emit('close');else if(scenario==='error')emit({type:'error'});else emit({type:'response.done',response:{status:'completed',output:[{type:'function_call',name:scenario==='bogus'?'other':'report_answer',arguments:JSON.stringify({correct:scenario==='correct'})}]}});
  if(scenario==='correct'||scenario==='incorrect')assert.equal(await promise,scenario==='correct');else await assert.rejects(promise);
  assert.equal(terminated,1);
 }
});
