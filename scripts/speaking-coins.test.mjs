import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID as id} from 'node:crypto';
import {createCoinFixture,demoCoinAccounts} from './speaking-coin-fixture.mjs';
const {operator,learner,learnerB}=demoCoinAccounts, mission='cloud-fox-level-4';

test('single-owner pilot denies other active accounts and does not alter prior balances or game data',async()=>{
 const f=await createCoinFixture({allowed:[]});
 try{
  await assert.rejects(()=>f.status(operator,mission),{code:'42501'});
  await assert.rejects(()=>f.grant(operator,operator.id,1,id()),{code:'42501'});
  await f.db.query('insert into private.speaking_coin_access(user_id,can_grant) values($1,true)',[operator.id]);
  assert.deepEqual((await f.accounts(operator,'example.test')).map(account=>account.id),[operator.id]);
  assert.equal((await f.grant(operator,operator.id,2,id())).balance,2);
  assert.equal((await f.open(operator,mission,4,id())).balance,1);
  await f.db.query('insert into private.ops_admin(user_id) values($1)',[learner.id]);
  await assert.rejects(()=>f.accounts(learner),{code:'42501'});
  await assert.rejects(()=>f.status(learner,mission),{code:'42501'});
  await assert.rejects(()=>f.grant(operator,learner.id,1,id()),{code:'22023'});
  await assert.rejects(()=>f.open(learner,mission,4,id()),{code:'42501'});
  await assert.rejects(()=>f.execute(learner,'select * from private.speaking_coin_access'),{code:'42501'});
  await f.db.query('delete from private.speaking_coin_access where user_id=$1',[operator.id]);
  await assert.rejects(()=>f.open(operator,mission,4,id()),{code:'42501'});
  await assert.rejects(()=>f.status(operator,mission),{code:'42501'});
  assert.equal((await f.db.query('select balance from private.speaking_coin_wallet where user_id=$1',[operator.id])).rows[0].balance,1);
  assert.deepEqual((await f.db.query('select distinct state from public.parent_access')).rows,[{state:'active'}]);
 }finally{await f.db.close();}
});

test('virtual coins: authorized grants, one charge per full mission, safe replay and reconnect',async()=>{
 const f=await createCoinFixture();
 try{
  assert.deepEqual(await f.status(learner,mission),{balance:0,run:null,lastCompleted:null});
  assert.equal((await f.open(learner,mission,4,id())).state,'insufficient');
  await assert.rejects(()=>f.accounts(learner),{code:'42501'});
  await assert.rejects(()=>f.grant(learner,learner.id,9,id()),{code:'42501'});
  await assert.rejects(()=>f.grant(operator,learner.id,0,id()),{code:'22023'});
  await assert.rejects(()=>f.execute(operator,'select public.ops_speaking_coin_accounts($1) as value',[''],'authenticated',id()),{code:'42501'});
  await assert.rejects(()=>f.execute(undefined,'select public.speaking_coin_status($1) as value',[mission],'anon'),{code:'42501'});
  await assert.rejects(()=>f.execute(learner,'select private.speaking_coin_open_for($1,$2,4,$3,null) as value',[learner.id,mission,id()]),{code:'42501'});
  await assert.rejects(()=>f.execute(learner,'select private.speaking_coin_open_for($1,$2,4,$3,null) as value',[learner.id,mission,id()],'service_role'),{code:'42501'});
  await assert.rejects(()=>f.execute(learner,'select balance from private.speaking_coin_wallet',[],'service_role'),{code:'42501'});
  await assert.rejects(()=>f.execute(learner,'update private.speaking_coin_wallet set balance=999 returning balance as value'),{code:'42501'});
  assert.equal((await f.accounts(operator,'cloud-learner')).at(0).id,learner.id);
  assert.deepEqual(await f.accounts(operator,'moon-learner'),[{id:learnerB.id,email:learnerB.email,balance:0}]);

  const receipt=id();
  assert.equal((await f.grant(operator,learner.id,2,receipt)).balance,2);
  assert.equal((await f.grant(operator,learner.id,2,receipt)).balance,2);
  await assert.rejects(()=>f.grant(operator,learnerB.id,2,receipt),{code:'22023'});
  assert.equal((await f.status(learnerB,mission)).balance,0);
  const firstRequest=id(), resumeRequest=id();
  const starts=await Promise.all([f.open(learner,mission,4,firstRequest),f.open(learner,mission,4,resumeRequest)]);
  assert.equal(starts.filter(r=>r.state==='opened').length,1);
  assert.ok(starts.every(r=>r.id===starts[0].id&&r.balance===1&&r.turnCount===4));
  const run=starts[0].id;
  await assert.rejects(()=>f.answer(learnerB,run,0,true),{code:'42501'});
  await assert.rejects(()=>f.execute(learner,'select private.speaking_coin_answer_for($1,$2,0,true) as value',[learner.id,run]),{code:'42501'});
  await assert.rejects(()=>f.answer(learner,run,2,true),{code:'22023'});
  assert.equal((await f.answer(learner,run,0,false)).state,'retry');
  assert.equal((await f.answer(learner,run,0,true)).nextTurn,1);
  assert.equal((await f.answer(learner,run,0,true)).nextTurn,1);
  const reopened=await f.open(learner,mission,4,id());
  assert.equal(reopened.id,run);assert.equal(reopened.nextTurn,1);assert.equal(reopened.balance,1);
  for(const n of [1,2,3])assert.equal((await f.answer(learner,run,n,true)).nextTurn,n+1);
  assert.deepEqual(await f.status(learner,mission),{balance:1,run:null,lastCompleted:run});
  assert.equal((await f.open(learner,mission,4,resumeRequest)).state,'completed');
  assert.equal((await f.status(learner,mission)).balance,1);
  assert.equal((await f.open(learner,mission,4,id())).state,'stale');
  const replay=await f.open(learner,mission,4,id(),run);
  assert.notEqual(replay.id,run);assert.equal(replay.balance,0);
  assert.equal((await f.open(learner,'another-mission',3,id())).state,'insufficient');
  assert.equal((await f.open(learner,mission,4,id())).id,replay.id);
  const {rows}=await f.db.query("select kind,sum(delta)::int as sum from private.speaking_coin_event group by kind order by kind");
  assert.deepEqual(rows,[{kind:'grant',sum:2},{kind:'unlock',sum:-2}]);
 }finally{await f.db.close();}
});
