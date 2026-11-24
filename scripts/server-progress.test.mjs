import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {authorityCatalog,authorityCatalogSQL} from './server-progress-catalog.mjs';
import {cloudBundle} from '../public/cloud-sync/payload.mjs';
import {createProgressClient,ProgressError} from '../src/modules/ServerProgress/client.mjs';
import {progressTestModules} from './server-progress-test-loader.mjs';
const sql=fs.readFileSync(new URL('../supabase/migrations/20261102014711_server_progress_authority.sql',import.meta.url),'utf8');
const base=fs.readFileSync(new URL('../supabase/migrations/20261031135733_parent_access.sql',import.meta.url),'utf8');
const cloud=fs.readFileSync(new URL('../supabase/migrations/20261101150347_account_cloud_saves.sql',import.meta.url),'utf8');
let db,serial=0;
const uuid=()=>`70000000-0000-4000-8000-${String(++serial).padStart(12,'0')}`;
before(async()=>{
 db=new PGlite();await db.exec(`create role anon nologin;create role authenticated nologin;create schema auth;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,is_anonymous boolean default false,raw_user_meta_data jsonb default '{}');
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;`);
 await db.exec(base);await db.exec(cloud);await db.exec(sql);
});
after(()=>db?.close());
async function as(uid,query,args=[],role='authenticated'){return db.transaction(async tx=>{await tx.exec('set local role '+role);await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[uid||'']);return(await tx.query(query,args)).rows;});}
const read=(uid,slot=1)=>as(uid,'select public.read_online_progress($1::smallint) as result',[slot]).then(r=>r[0].result);
const command=(uid,intent,revision=1,request=uuid(),slot=1)=>as(uid,'select public.command_online_progress($1::smallint,$2::bigint,$3::uuid,$4::jsonb) as result',[slot,revision,request,JSON.stringify(intent)]).then(r=>r[0].result);
async function user({enabled=true,active=true,verified=true,balance=20}={}){
 const id=uuid();await db.query("insert into auth.users(id,email,email_confirmed_at) values($1,'synthetic@example.invalid',case when $2 then now() else null end)",[id,verified]);
 await db.query("insert into public.parent_access(user_id,state,policy_version,consented_at) values($1,$2,'synthetic',now())",[id,active?'active':'revoked']);
 if(enabled)await db.query('insert into private.online_rollout(user_id,enabled,approved_revisions) values($1,true,$2::jsonb)',[id,JSON.stringify(balance===null?{}:{1:1})]);
 if(balance!==null){const payload=cloudBundle({format:'local-adventure-slot',version:1,slot:1,savedAt:'2026-01-01T00:00:00Z',save:{captures:[],settings:{},missions:{inventory:{'Poké Coin':balance}},room:{avatarId:'forest-explorer'}}},null,1);
  await db.query("insert into private.cloud_save_heads values($1,1,1,$2,now()-interval '1 minute',current_date,1)",[id,uuid()]);
  await db.query('insert into private.cloud_save_versions values($1,1,1,now(),$2::jsonb)',[id,JSON.stringify(payload)]);
 }return id;
}
const initialize=uid=>command(uid,{type:'initialize',policy:'server-progress-v1'},0);
const buy={type:'purchase',kind:'avatar',itemId:'cloud-robes'};
test('server catalog matches every authored item and question, rare armor is not a free purchase',()=>{
 const data=authorityCatalog();assert.equal(data.items.length,384);assert.equal(data.questions.length,30);
 assert.ok(sql.endsWith(authorityCatalogSQL()));assert.equal(data.items.find(r=>r.id==='waterfall-jade-armor').purchasable,false);
 assert.equal(new Set(data.items.map(r=>r.kind+':'+r.id)).size,data.items.length);
});
test('online mode is off unless explicitly allowed, reads do not create saves',async()=>{
 const uid=await user({enabled:false});assert.deepEqual(await read(uid),{enabled:false});assert.equal((await initialize(uid)).reason,'not_enabled');
 const enabled=await user();assert.equal((await read(enabled)).initialized,false);assert.equal((await db.query('select count(*)::int as n from private.online_slots')).rows[0].n,0);
});
test('initialization reads only the account server backup; forged seed is rejected',async()=>{
 const uid=await user();assert.equal((await command(uid,{type:'initialize',policy:'server-progress-v1',state:{coins:99999}},0)).reason,'invalid_command');
 const value=await initialize(uid);assert.equal(value.ok,true);assert.equal(value.state.missions.inventory['Poké Coin'],20);assert.equal(value.revision,1);
 const fresh=await user({balance:null});assert.equal((await initialize(fresh)).ok,true);assert.equal((await read(fresh)).state.room.avatarId,'forest-explorer');
});
test('purchases use server prices, deduct and grant atomically, and reject fabricated costs',async()=>{
 const uid=await user();await initialize(uid);
 assert.equal((await command(uid,{...buy,cost:0})).reason,'invalid_command');assert.equal((await command(uid,{...buy,balance:9999})).reason,'invalid_command');
 const result=await command(uid,buy);assert.equal(result.ok,true);assert.equal(result.state.missions.inventory['Poké Coin'],17);assert.equal(result.state.room.avatarId,'cloud-robes');assert.equal(result.result.charged,3);
 assert.equal((await command(uid,buy,2)).reason,'already_owned');assert.equal((await read(uid)).state.missions.inventory['Poké Coin'],17);
});
test('profile, settings and companion commands persist without changing inventory or granting rescues',async()=>{
 const uid=await user();await initialize(uid);
 let result=await command(uid,{type:'profile',name:'小雲',gender:'girl'});assert.equal(result.ok,true);assert.equal(result.state.player.name,'小雲');
 assert.equal((await command(uid,{type:'profile',name:'<script>',gender:'girl'},2)).reason,'invalid_command');
 assert.equal((await command(uid,{type:'preferences',music:true,soundEffects:false,balance:999},2)).reason,'invalid_command');
 result=await command(uid,{type:'preferences',music:false,soundEffects:true},2);assert.equal(result.state.settings.music,false);
 assert.equal((await command(uid,{type:'companion',itemId:'spirit:glowtail'},3)).reason,'not_owned');
 result=await command(uid,{type:'companion',itemId:'guest:cloud-fox'},3);assert.equal(result.state.room.companionId,'guest:cloud-fox');
 result=await command(uid,{type:'clear_accessories'},4);assert.equal(result.state.room.accessories.head,null);assert.equal(result.state.missions.inventory['Poké Coin'],20);
 assert.equal(result.state.cultivation,undefined);assert.ok(result.state.room.unlockedAccessoryIds.includes('leaf-headband'));
});
test('real client and room callbacks round-trip against SQL; another device cannot restore spent coins',async()=>{
 const uid=await user();await initialize(uid);const {projection:{projectProgress},room:{roomCommand}}=progressTestModules();
 function device(){let pending=null,lost=false;const io={accountId:uid,slot:1,guard(){},lock:async work=>work(),uuid,
  readPending:()=>pending,writePending:row=>{pending=row;},clearPending:()=>{pending=null;},
  read:async()=>({accountId:uid,data:await read(uid)}),send:async row=>{const data=await command(uid,row.command,row.revision,row.requestId,row.slot);if(!data.ok)throw new ProgressError(data.reason);if(lost){lost=false;throw new ProgressError('connection');}return{accountId:uid,data};}};
  return{client:createProgressClient(io),lose(){lost=true;},get pending(){return pending;}};
 }
 const a=device(),b=device();await a.client.load();await b.client.load();a.lose();await assert.rejects(()=>a.client.submit(buy));assert.ok(a.pending);
 await a.client.load();assert.equal(projectProgress(a.client.snapshot()).coins,17);assert.equal(a.pending,null);
 await assert.rejects(()=>b.client.submit({...buy,itemId:'phoenix-robes'}),e=>e.code==='conflict');assert.equal(projectProgress(b.client.snapshot()).coins,17);
 const current=projectProgress(a.client.snapshot()).room;await a.client.submit(roomCommand(current,{...current,avatarId:'forest-explorer'}));
 await b.client.load();assert.equal(projectProgress(b.client.snapshot()).room.avatarId,'forest-explorer');assert.equal(projectProgress(b.client.snapshot()).coins,17);
 await a.client.submit({type:'phrase_answer',questionId:'cave-dark-listen',answerId:'1'});await b.client.load();assert.equal(projectProgress(b.client.snapshot()).phraseAdventure.questions['cave-dark-listen'].correct,true);
});
test('conversion pins an administrator-reviewed revision and freezes old uploads before initialization',async()=>{
 const uid=await user();
 await assert.rejects(()=>as(uid,'select public.delete_cloud_save(1::smallint,1::bigint)'),e=>e.code==='42501');
 await db.query("update private.online_rollout set approved_revisions='{}' where user_id=$1",[uid]);
 assert.equal((await initialize(uid)).reason,'migration_review');
 await db.query("update private.online_rollout set approved_revisions='{\"1\":8}' where user_id=$1",[uid]);
 assert.equal((await initialize(uid)).reason,'deleted_source');
 await db.query("update private.online_rollout set approved_revisions='{\"1\":1}' where user_id=$1",[uid]);
 assert.equal((await initialize(uid)).state.missions.inventory['Poké Coin'],20);
});
test('damaged legacy inventory stops conversion without creating a new online slot',async()=>{
 for(const patch of [{missions:{inventory:null}},{room:{decorations:'damaged'}},{room:{accessories:null}},{phraseAdventure:{questions:null}},{missions:{inventory:{'Poké Coin':-1}}}]){
  const uid=await user();await db.query("update private.cloud_save_versions set payload=jsonb_set(payload,'{main,save}',(payload#>'{main,save}')||$2::jsonb) where user_id=$1",[uid,JSON.stringify(patch)]);
  assert.equal((await initialize(uid)).reason,'migration_review');assert.equal((await read(uid)).initialized,false);
 }
});
test('lost replies replay the same operation without spending twice or returning stale state',async()=>{
 const uid=await user();await initialize(uid);const request=uuid();await command(uid,buy,1,request);
 await command(uid,{type:'purchase',kind:'avatar',itemId:'phoenix-robes'},2);
 const replay=await command(uid,buy,1,request);assert.equal(replay.replayed,true);assert.equal(replay.revision,3);assert.equal(replay.state.missions.inventory['Poké Coin'],14);
 assert.equal((await command(uid,{type:'purchase',kind:'avatar',itemId:'star-ranger'},3,request)).reason,'request_reused');
});
test('two stale devices cannot both spend the same balance',async()=>{
 const uid=await user({balance:3});await initialize(uid);
 const results=await Promise.all([command(uid,buy),command(uid,{...buy,itemId:'phoenix-robes'})]);
 assert.equal(results.filter(r=>r.ok).length,1);assert.equal(results.find(r=>!r.ok).reason,'conflict');
 assert.equal((await read(uid)).state.missions.inventory['Poké Coin'],0);
 assert.equal((await command(uid,{type:'purchase',kind:'avatar',itemId:'star-ranger'},2)).reason,'not_enough_coins');
});
test('rare rewards, unknown items, unsupported outcomes and invalid placement fail closed',async()=>{
 const uid=await user();await initialize(uid);
 for(const intent of [{...buy,itemId:'waterfall-jade-armor'},{...buy,itemId:'not-real'}])assert.equal((await command(uid,intent)).reason,'unknown_item');
 for(const type of ['grant_coins','boss_killed','mission_complete','replace_snapshot'])assert.equal((await command(uid,{type})).reason,'unsupported_command');
 assert.equal((await command(uid,{type:'purchase',kind:'decoration',itemId:'rug',placement:13})).reason,'invalid_placement');
 const result=await command(uid,{type:'purchase',kind:'decoration',itemId:'wooden-train',placement:11});assert.equal(result.ok,true);assert.equal(result.state.room.decorations[11],'wooden-train');
});
test('phrase answers are checked on the server, sequence enforced, no client score accepted',async()=>{
 const uid=await user();await initialize(uid);const rows=authorityCatalog().questions;
 for(const answerId of [undefined,null,1,{}])assert.equal((await command(uid,{type:'phrase_answer',questionId:rows[0].id,answerId})).reason,'invalid_command');
 assert.equal((await command(uid,{type:'phrase_answer',questionId:rows[1].id,answerId:rows[1].answer})).reason,'previous_question');
 assert.equal((await command(uid,{type:'phrase_answer',questionId:rows[0].id,answerId:rows[0].answer,correct:true})).reason,'invalid_command');
 const wrong=rows[0].choices.find(id=>id!==rows[0].answer);
 let result=await command(uid,{type:'phrase_answer',questionId:rows[0].id,answerId:wrong});assert.equal(result.result.correct,false);
 result=await command(uid,{type:'phrase_answer',questionId:rows[0].id,answerId:rows[0].answer},2);assert.equal(result.result.correct,true);
 assert.equal(result.state.phraseAdventure.questions[rows[0].id].attempts,2);assert.equal(result.state.missions.inventory['Poké Coin'],20);
});
test('auth, ownership, Parent Test and private table privileges cannot be bypassed',async()=>{
 const a=await user(),b=await user();await initialize(a);assert.equal((await read(b)).initialized,false);
 for(const uid of [await user({active:false}),await user({verified:false})])await assert.rejects(()=>read(uid),e=>e.code==='42501');
 await assert.rejects(()=>read(a,4));await assert.rejects(()=>command(a,buy,1,uuid(),0));
 for(const table of ['online_slots','online_commands','online_catalog','online_questions','online_rollout','online_reward_events'])await assert.rejects(()=>as(a,'select * from private.'+table),e=>e.code==='42501');
 await assert.rejects(()=>as(a,'select public.read_online_progress(1::smallint)',[],'anon'),e=>e.code==='42501');
});
test('equipping and room placement validate server ownership without accepting an inventory snapshot',async()=>{
 const uid=await user();await initialize(uid);
 assert.equal((await command(uid,{type:'equip',kind:'avatar',itemId:'cloud-robes'})).reason,'not_owned');
 assert.equal((await command(uid,{type:'equip',kind:'accessory',itemId:'leaf-headband',attachment:'hand'})).reason,'invalid_command');
 let result=await command(uid,{type:'equip',kind:'accessory',itemId:'leaf-headband'});assert.equal(result.state.room.accessories.head,'leaf-headband');
 result=await command(uid,{type:'equip',kind:'accessory',itemId:null,attachment:'head'},2);assert.equal(result.state.room.accessories.head,null);
 assert.equal((await command(uid,{type:'place',itemId:'wooden-train',placement:11},3)).reason,'not_owned');
 result=await command(uid,{type:'purchase',kind:'decoration',itemId:'wooden-train',placement:11},3);assert.equal(result.ok,true);
 result=await command(uid,{type:'place',itemId:'wooden-train',placement:12},4);assert.equal(result.state.room.decorations[11],'none');assert.equal(result.state.room.decorations[12],'wooden-train');
 result=await command(uid,{type:'place',itemId:'none',placement:12},5);assert.equal(result.state.room.decorations[12],'none');assert.ok(result.state.room.unlockedDecorationIds.includes('wooden-train'));
 assert.equal((await command(uid,{type:'equip',kind:'avatar',itemId:'forest-explorer',unlockedAvatarIds:['cloud-robes']},6)).reason,'invalid_command');
});
test('rewards must be issued by a trusted server; changing the request id cannot claim twice',async()=>{
 const uid=await user(),stranger=await user(),eventId=uuid();await initialize(uid);await initialize(stranger);
 const claim={type:'claim_reward',eventId};assert.equal((await command(uid,claim)).reason,'reward_not_issued');
 await assert.rejects(()=>as(uid,"insert into private.online_reward_events(user_id,slot,event_id,source,source_key,coins) values($1,1,$2,'combat','forged-kill',100)",[uid,eventId]),e=>e.code==='42501');
 await db.query("insert into private.online_reward_events(user_id,slot,event_id,source,source_key,coins,item_kind,item_id) values($1,1,$2,'quest','synthetic-verified-event',8,'avatar','waterfall-jade-armor')",[uid,eventId]);
 assert.equal((await command(stranger,claim)).reason,'reward_not_issued');assert.equal((await command(uid,{...claim,coins:1000})).reason,'invalid_command');
 const requestId=uuid(),result=await command(uid,claim,1,requestId);assert.equal(result.state.missions.inventory['Poké Coin'],28);assert.ok(result.state.room.unlockedAvatarIds.includes('waterfall-jade-armor'));
 assert.equal((await command(uid,claim,1,requestId)).replayed,true);assert.equal((await command(uid,claim,2)).reason,'reward_already_claimed');
 assert.equal((await read(uid)).state.missions.inventory['Poké Coin'],28);
 await assert.rejects(()=>db.query("insert into private.online_reward_events(user_id,slot,event_id,source,source_key,coins) values($1,1,$2,'quest','synthetic-verified-event',8)",[uid,uuid()]),e=>e.code==='23505');
});
test('rejected reward claims leave both ledger and reward unconsumed',async()=>{
 const uid=await user(),eventId=uuid();await initialize(uid);
 await db.query("insert into private.online_reward_events(user_id,slot,event_id,source,source_key,coins) values($1,1,$2,'combat','synthetic-event',2)",[uid,eventId]);
 await db.query("update private.online_slots set command_minute=date_trunc('minute',now()),commands_minute=60 where user_id=$1",[uid]);
 assert.equal((await command(uid,{type:'claim_reward',eventId})).reason,'rate_limited');
 assert.equal((await db.query('select claimed_revision from private.online_reward_events where event_id=$1',[eventId])).rows[0].claimed_revision,null);
 assert.equal((await read(uid)).state.missions.inventory['Poké Coin'],20);
});
test('legacy snapshot upload or delete cannot overwrite an initialized authoritative slot',async()=>{
 const uid=await user();await initialize(uid);
 await assert.rejects(()=>as(uid,'select public.delete_cloud_save(1::smallint,1::bigint)'),e=>e.code==='42501');
 assert.equal((await db.query('select count(*)::int as n from private.cloud_save_versions where user_id=$1',[uid])).rows[0].n,1);
 assert.equal((await read(uid)).state.missions.inventory['Poké Coin'],20);
});
test('rate limits reject new actions but never block idempotent recovery',async()=>{
 const uid=await user();await initialize(uid);const request=uuid();await command(uid,buy,1,request);
 await db.query("update private.online_slots set command_minute=date_trunc('minute',now()),commands_minute=60 where user_id=$1",[uid]);
 assert.equal((await command(uid,{...buy,itemId:'phoenix-robes'},2)).reason,'rate_limited');
 assert.equal((await command(uid,buy,1,request)).replayed,true);assert.equal((await read(uid)).state.missions.inventory['Poké Coin'],17);
});

test('an existing account resumes the same Lantern story after 50-level catalog migration',async()=>{
 const {storyById}=await import('../src/modules/PhraseAdventure/storyTrail.mjs');
 const migration=name=>fs.readFileSync(new URL('../supabase/migrations/'+name,import.meta.url),'utf8');
 await db.exec(migration('20261112042905_story_trail_questions.sql'));
 await db.exec(migration('20261112080232_story_trail_bridge_levels.sql'));
 const uid=await user();
 let state=await initialize(uid);
 const oldStory=storyById.get('story-trail-4');
 const newStory=storyById.get('story-trail-41');
 const answer=(question,answerId=question.answer)=>command(uid,{type:'phrase_answer',questionId:question.id,answerId},state.revision);
 state=await answer(oldStory.questions[0],oldStory.questions[0].choices.find(c=>c.id!==oldStory.questions[0].answer).id);
 assert.equal(state.result.correct,false);
 for(const q of oldStory.questions.slice(0,12)){
  state=await answer(q);
  assert.equal(state.result.correct,true);
 }
 const previous=(await read(uid)).state.phraseAdventure.questions;
 assert.equal(previous[oldStory.questions[0].id].attempts,2);
 assert.equal(Object.keys(previous).length,12);
 const upgrade=migration('20261124122135_lantern_trail_fifty.sql');
 await db.exec(upgrade.split('-- Old clients send')[0]);
 assert.deepEqual((await read(uid)).state.phraseAdventure.questions,previous);
 assert.equal(newStory.questions.filter(q=>previous[q.id]?.correct).length,0);
 assert.equal(oldStory.level,9);
 state=await answer(oldStory.questions[12]);
 assert.equal(state.result.correct,true);
 assert.equal((await answer(newStory.questions[1])).reason,'previous_question');
 state=await answer(newStory.questions[0]);
 assert.equal(state.result.correct,true);
 assert.equal(state.state.phraseAdventure.questions[oldStory.questions[0].id].attempts,2);
});
