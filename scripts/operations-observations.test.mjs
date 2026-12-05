import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';

test('observations report only anonymous daily aggregates from existing receipts',async()=>{
  const db=new PGlite();
  try{
    await db.exec(`
      create schema private; create schema auth; create role anon; create role authenticated; create role service_role;
      grant usage on schema private to authenticated;
      create table private.ops_admin(user_id uuid);
      create function private.ops_verified_parent() returns uuid language sql stable as
        $$select nullif(current_setting('test.actor',true),'')::uuid$$;
      create table private.online_commands(user_id uuid,slot int,revision int,created_at timestamptz,command jsonb,result jsonb);
      create table private.online_slots(user_id uuid,slot int,source_revision int);
      create table private.online_questions(question_id text);
      create table auth.users(id uuid,created_at timestamptz,deleted_at timestamptz,is_anonymous bool);
      create table private.speaking_coin_attempt(user_id uuid,started_at timestamptz,run_id uuid,turn_no int,result jsonb);
      create table private.speaking_coin_run(user_id uuid,id uuid,mission_key text);
      create table private.ops_insight_daily(user_id uuid,event_day date,kind text,subject text);
    `);
    const sql=await readFile(new URL('../supabase/migrations/20261205160000_ops_observations.sql',import.meta.url),'utf8');
    await db.exec(sql);
    const report=async days=>(await db.query('select public.ops_observations($1) as data',[days])).rows[0].data;
    await db.exec('set role anon');
    await assert.rejects(()=>report(7),{code:'42501'});
    await db.exec('reset role; set role authenticated');
    await assert.rejects(()=>report(7),{code:'42501'});
    await db.exec('reset role');
    const owner='88888888-8888-4888-8888-888888888888';
    const makeId=n=>'aaaaaaaa-aaaa-4aaa-8aaa-'+String(n).padStart(12,'0');
    await db.query('insert into private.ops_admin values($1)',[owner]);
    await db.query("select set_config('test.actor',$1,false)",[owner]);
    await assert.rejects(()=>report(8),{code:'22023'});
    assert.deepEqual((await report(7)).purchases,[]);
    const {today}=await report(7);
    const stamp=(offset,hour=12)=>new Date(Date.parse(today+'T00:00:00+08:00')+86400000*offset+hour*3600000).toISOString();
    const day=offset=>stamp(offset).slice(0,10);
    const cmd=(n,rev,offset,command,result)=>db.query('insert into private.online_commands values($1,1,$2,$3,$4,$5)',[makeId(n),rev,stamp(offset),command,result]);
    const buy={type:'purchase'},paid={purchased:'jade-bed',charged:3};
    for(const n of [1,2,3,4]){
      await db.query('insert into auth.users values($1,$2,null,false)',[makeId(n),stamp(-20)]);
      await db.query('insert into private.online_slots values($1,1,$2)',[makeId(n),n===4?12:null]);
      await cmd(n,1,-18,{type:'initialize'},{initialized:true});
      await cmd(n,2,-17,{type:'claim_reward'},{coins:6});
    }
    await cmd(1,3,-1,buy,paid); await cmd(1,4,0,buy,paid);
    await cmd(2,4,-1,buy,paid); // A world revision has no recoverable amount.
    await cmd(3,3,-11,buy,paid); await cmd(3,4,-1,buy,paid);
    await cmd(4,3,-1,buy,paid); // Legacy save already had a purchase history.
    const q='lantern-10-5',speech='island-sample-level-2a';
    await db.query('insert into private.online_questions values($1)',[q]);
    for(const [i,ok] of [false,true,true].entries())await cmd(1,5+i,-1,{type:'phrase_answer',questionId:q},{correct:ok});
    await db.query('insert into private.speaking_coin_run values($1,$2,$3)',[makeId(1),makeId(8),speech]);
    for(const state of ['retry','next','unavailable','changed'])await db.query('insert into private.speaking_coin_attempt values($1,$2,$3,0,$4)',[makeId(1),stamp(0,0.1),makeId(8),{state}]);
    const event=(n,offset,kind,subject)=>db.query('insert into private.ops_insight_daily values($1,$2,$3,$4)',[makeId(n),day(offset),kind,subject]);
    await event(1,-2,'trail_start','7'); await event(1,-2,'trail_start','story-trail-4');
    await event(1,-1,'trail_done','story-trail-4');await event(2,-2,'trail_start','story-trail-4');
    await event(3,-6,'trail_done','story-trail-4');await event(3,-5,'trail_start','story-trail-4');
    await db.exec('set role authenticated');
    const out=await report(7);
    assert.deepEqual(out.purchases,[{day:day(-1),avgDays:19,buyers:2,avgCoins:6,coinSamples:1}]);
    assert.equal((await report(30)).purchases.length,2);
    const hidden={attempts:null,correct:null};
    assert.deepEqual(out.questions,[
      {day:today,id:speech+'#1',...hidden},{day:day(-1),id:q,...hidden}
    ]);
    assert.deepEqual(out.groups,[{day:today,id:'口說 2A',...hidden},{day:day(-1),id:'早期回顧',...hidden}]);
    await db.exec('reset role');
    for(const n of [2,3,4])await cmd(n,10,-1,{type:'phrase_answer',questionId:q},{correct:true});
    assert.deepEqual((await report(7)).questions[1],{day:day(-1),id:q,...hidden});
    await cmd(5,10,-1,{type:'phrase_answer',questionId:q},{correct:false});
    const visible=await report(7);
    assert.deepEqual(visible.questions[1],{day:day(-1),id:q,attempts:7,correct:5});
    assert.deepEqual(visible.groups[1],{day:day(-1),id:'早期回顧',attempts:7,correct:5});
    await db.query('insert into private.online_questions values($1)',['lantern-1-1']);
    await cmd(1,20,-1,{type:'phrase_answer',questionId:'lantern-1-1'},{correct:true});
    assert.deepEqual((await report(7)).groups[1],{day:day(-1),id:'早期回顧',...hidden});
    assert.deepEqual(out.trail.find(r=>r.day===null),{day:null,id:'story-trail-4',started:3,completed:2,converted:1});
    assert.equal(out.trail.find(r=>r.day===day(-2)).converted,1);
    assert.equal(out.trail.find(r=>r.day===day(-5)).converted,0);
    assert.doesNotMatch(JSON.stringify(out),/aaaaaaaa-|88888888-|@/);
  }finally{await db.close();}
});
