import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {earlierReviewStory,storyById} from '../src/modules/PhraseAdventure/storyTrail.mjs';

test('an account needs every Across the River answer before any of the 50 advanced review questions',async()=>{
 const db=new PGlite();
 try{
  await db.exec(`create role anon; create role authenticated; create schema auth;
   create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,is_anonymous boolean default false,raw_user_meta_data jsonb default '{}');
   create table auth.sessions(id uuid primary key,user_id uuid references auth.users,created_at timestamptz not null);
   create function auth.jwt() returns jsonb language sql stable as $$select current_setting('request.jwt.claims',true)::jsonb$$;
   create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;
   grant usage on schema auth to authenticated,anon;`);
  for(const migration of [
   '20261031135733_parent_access','20261101150347_account_cloud_saves','20261102014711_server_progress_authority',
   '20261102062324_single_account_adventure','20261102142045_server_world_checkpoints','20261103024104_cave_phrase_companions','20261103065506_lantern_trail_levels',
   '20261112042905_story_trail_questions','20261204220000_early_review_gate','20261204230000_shared_adventure_coins',
  ])await db.exec(readFileSync(new URL('../supabase/migrations/'+migration+'.sql',import.meta.url),'utf8'));
  const river=storyById.get(earlierReviewStory);
  assert.equal(river.level,27);
  const review=(await db.query("select question_id,answer_id from private.online_questions where question_id like 'lantern-%' order by question_id")).rows;
  assert.equal(review.length,50);
  const account=randomUUID(),session=randomUUID();
  await db.query("insert into auth.users(id,email,email_confirmed_at) values($1,'river@example.invalid',now())",[account]);
  await db.query('insert into auth.sessions values($1,$2,now())',[session,account]);
  await db.query("insert into public.parent_access(user_id,state,policy_version,consented_at) values($1,'active','fixture',now())",[account]);
  await db.query('insert into private.online_rollout(user_id,enabled) values($1,true)',[account]);
  const command=(rev,intent)=>db.transaction(async tx=>{
   await tx.exec('set local role authenticated');
   await tx.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({sub:account,session_id:session})]);
   return (await tx.query('select public.command_online_progress(1::smallint,$1::bigint,$2::uuid,$3::jsonb) as result',[rev,randomUUID(),JSON.stringify(intent)])).rows[0].result;
  });
  const answer=(row,revision)=>command(revision,{type:'phrase_answer',questionId:row.question_id,answerId:row.answer_id});
  const initial=await command(0,{type:'initialize',policy:'server-progress-v1'});assert.equal(initial.ok,true);
  const fresh=await answer(review[0],initial.revision);assert.equal(fresh.reason,'previous_question');
  // An older account can already have review history and even the last river answer.
  // Leave a middle answer wrong while all other river answers are correct.
  const missing=river.questions[7];
  const history=Object.fromEntries([...review.map(q=>[q.question_id,{correct:true,attempts:1}]),
   ...river.questions.map(q=>[q.id,{correct:q!==missing,attempts:1}])]);
  await db.query("update private.online_slots set state=jsonb_set(state,'{phraseAdventure,questions}',$2::jsonb) where user_id=$1",[account,JSON.stringify(history)]);
  for(const row of review)assert.equal((await answer(row,initial.revision)).reason,'previous_question',row.question_id);
  const finished=await command(initial.revision,{type:'phrase_answer',questionId:missing.id,answerId:missing.answer});
  assert.equal(finished.ok,true);
  const opened=await answer(review[0],finished.revision);
  assert.equal(opened.ok,true);
  assert.equal(opened.state.phraseAdventure.questions['lantern-1-2'].correct,true);
  const balance=state=>state.missions.inventory['Poké Coin']??0;
  const start=balance(initial.state);
  assert.equal(balance(finished.state),start+1);
  assert.equal(balance(opened.state),start+1);
  let revision=opened.revision;
  const repeat=await command(revision,{type:'phrase_answer',questionId:missing.id,answerId:missing.answer});
  assert.equal(balance(repeat.state),start+1);
  revision=repeat.revision;
  const day=new Date().toISOString().slice(0,10);
  const outdoorReceipt=id=>({id,slot:'1',amount:1,date:day});
  const checkpoint=(n,id,receipts)=>db.query('select private.world_commit($1,$2,$3,$4,$5,$6,$7) as r',[
   account,session,id,n,revision,JSON.stringify({kind:'live_checkpoint'}),JSON.stringify({version:1,island:{world:{earnings:{receipts}}}}),
  ]).then(result=>result.rows[0].r);
  const historyReceipt=outdoorReceipt('before-update'),hunt=outdoorReceipt('hunt'),night=outdoorReceipt('night');
  assert.equal((await checkpoint(0,randomUUID(),[historyReceipt])).coinRoomRevision,undefined);
  const request=randomUUID();
  const credited=await checkpoint(1,request,[historyReceipt,hunt,night]);
  assert.equal(credited.coinRoomRevision,revision+1);
  const retry=await checkpoint(1,request,[historyReceipt,hunt,night]);
  assert.equal(retry.replayed,true);assert.equal(retry.coinRoomRevision,credited.coinRoomRevision);
  revision=credited.coinRoomRevision;
  const chapter=storyById.get('story-trail-1'),last=chapter.questions.at(-1);
  const almostDone=Object.fromEntries(chapter.questions.slice(0,-1).map(q=>[q.id,{correct:true,attempts:1}]));
  await db.query("update private.online_slots set state=jsonb_set(state,'{phraseAdventure,questions}',(state#>'{phraseAdventure,questions}')||$2::jsonb) where user_id=$1",[account,JSON.stringify(almostDone)]);
  const play=()=>command(revision,{type:'phrase_answer',questionId:last.id,answerId:last.answer});
  const capped=await play();assert.equal(capped.ok,true);assert.equal(capped.result.adventureCoins,0);
  assert.equal(balance(capped.state),start+3);assert.equal(capped.state.phraseAdventure.questions[last.id].correct,true);
  revision=capped.revision;
  // Advance the available daily budget. Completing this same chapter still pays nothing.
  await db.query("update private.online_slots set state=state #- '{adventureWallet,days}' where user_id=$1",[account]);
  const tomorrow=await play();assert.equal(balance(tomorrow.state),start+3);

 }finally{await db.close();}
});
