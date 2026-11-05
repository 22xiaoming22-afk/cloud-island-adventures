import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {Duplex} from 'node:stream';
import postgres from 'postgres';
import {PGlite} from '@electric-sql/pglite';
import {executeWorld,packWorld,unpackWorld} from '../src/modules/ServerProgress/world-service.mjs';
import {freshServerWorld,applyWorldIntent} from '../src/modules/ServerProgress/world-engine.mjs';
import {worldDatabaseOptions,bindWorldIO} from '../src/modules/ServerProgress/world-worker.mjs';
import {openLiveWorld} from '../src/modules/ServerProgress/world-live.mjs';
import {CAVES} from '../outputs/sky-island-preview/cave/caveContent.mjs';
import {encounters} from '../outputs/sky-island-preview/cave/phraseRescue.mjs';

// Supply only an in-memory startup/auth handshake; the real game driver and
// PGlite handle all subsequent Parse/Describe/Bind, queries and rollback.
function fixtureWire(db){
 return postgres({database:'fixture',username:'fixture',password:'synthetic',max:1,keep_alive:0,
  ssl:false,fetch_types:false,prepare:false,connect_timeout:2,socket:()=>{
   let startup=true;
   return new Duplex({read(){},write(bytes,_,cb){
    if(startup){startup=false;this.push(Buffer.from('5200000008000000005a0000000549','hex'));cb();return;}
    if(bytes[0]===88){cb();this.push(null);return;}
    db.execProtocolRaw(bytes).then(out=>{if(out.length)this.push(Buffer.from(out));cb();},cb);
   }});
  }});
}

test('only the restricted project-specific pool can serve a game; admin and cleartext overrides are rejected',()=>{
 const ref='a'.repeat(20),base={SUPABASE_URL:'https://'+ref+'.supabase.co'},secret='z'.repeat(32);
 const url='postgres://skysprig_world.'+ref+':'+secret+'@aws-1-eu-west-1.pooler.supabase.com:6543/postgres';
 const opts=v=>worldDatabaseOptions({...base,SKYSPRIG_WORLD_DATABASE_URL:v});
 assert.equal(opts(url).ssl.rejectUnauthorized,true);for(const other of [url.replace('skysprig_world','postgres'),url.replace(ref,'b'.repeat(20)),url+'?sslmode=disable',url.replace('pooler.supabase.com','elsewhere.invalid')])assert.equal(opts(other),null);
});
test('serializing an active cave preserves actors, windup, locations, elapsed clock and dungeon layout',()=>{
 let r=freshServerWorld(0);r.state.hero={x:85,y:55};r=applyWorldIntent(r,{kind:'cave_enter',id:'stormhorn-vault'},1).next;
 r.cave.run.hero={x:36,y:6};r=applyWorldIntent(r,{kind:'cave_attack',target:'prismroot-vault-boss'},2).next;
 const serialize=w=>JSON.parse(JSON.stringify(packWorld(w))),packed=serialize(r);
 const loaded=unpackWorld(packed);assert.deepEqual(serialize(loaded),packed);assert.ok(loaded.cave.run.layout.floor instanceof Set);
 assert.equal(loaded.cave.run.strike.target,'prismroot-vault-boss');
});

test('private database boundary: gameplay action -> receipt -> reconnect, replay, stale session and protected imports',async()=>{
 const db=new PGlite(),uid=randomUUID(),session=randomUUID();let sid=session;
 const priv=(query,args=[])=>db.transaction(async tx=>{
  await tx.exec('set local role skysprig_world_worker');return (await tx.query(query,args)).rows[0].v;
 });
 const wire=fixtureWire(db);
 const viaWorker=fn=>wire.begin(async tx=>{await tx`set local role skysprig_world_worker`;return fn(bindWorldIO(tx,uid,sid));});
 const io={load:()=>viaWorker(store=>store.load()),commit:(...args)=>viaWorker(store=>store.commit(...args))};
 try{
  await db.exec(`create role anon;create role authenticated;create schema auth;
   create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,is_anonymous boolean default false,raw_user_meta_data jsonb default '{}');
   create table auth.sessions(id uuid primary key,user_id uuid references auth.users,created_at timestamptz not null);
   create function auth.jwt() returns jsonb language sql stable as $$select current_setting('request.jwt.claims',true)::jsonb$$;
   create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;grant usage on schema auth to authenticated,anon;`);
  for(const name of ['20261031135733_parent_access','20261101150347_account_cloud_saves','20261102014711_server_progress_authority','20261102062324_single_account_adventure','20261102142045_server_world_checkpoints','20261103024104_cave_phrase_companions']){
   await db.exec(readFileSync(new URL('../supabase/migrations/'+name+'.sql',import.meta.url),'utf8'));
  }
  // Simulate a pre-release account and verify migration, rollout and world commands never touch its save.
  const protectedId=randomUUID(),oldSid=randomUUID(),oldSave={sentinel:'synthetic-unchanged'};
  await db.query("insert into auth.users(id,email,email_confirmed_at) values($1,'legacy@example.invalid',now())",[protectedId]);
  await db.query("insert into auth.sessions values($1,$2,now())",[oldSid,protectedId]);
  await db.query("insert into public.parent_access(user_id,state,policy_version,consented_at) values($1,'active','fixture',now())",[protectedId]);
  await db.query('insert into private.cloud_save_heads values($1,1,1,$2,now(),current_date,1)',[protectedId,randomUUID()]);
  await db.query('insert into private.cloud_save_versions values($1,1,1,now(),$2)',[protectedId,JSON.stringify(oldSave)]);
  await db.exec(readFileSync(new URL('../supabase/migrations/20261103031344_preserve_existing_adventures.sql',import.meta.url),'utf8'));
  await assert.rejects(db.query('insert into private.online_rollout(user_id,enabled) values($1,true)',[protectedId]),{code:'23514'});
  await db.query('insert into private.online_rollout(user_id) values($1)',[protectedId]);
  await assert.rejects(db.query('update private.online_rollout set enabled=true where user_id=$1',[protectedId]),{code:'23514'});
  assert.equal((await priv('select private.world_load($1,$2) v',[protectedId,oldSid])).error,'access_required');
  assert.deepEqual((await db.query('select revision,payload from private.cloud_save_versions where user_id=$1',[protectedId])).rows,[{revision:1,payload:oldSave}]);
  await db.query("insert into auth.users(id,email,email_confirmed_at) values($1,'s@example.invalid',now())",[uid]);
  await db.query("insert into auth.sessions values($1,$2,now())",[sid,uid]);
  await db.query("insert into public.parent_access(user_id,state,policy_version,consented_at) values($1,'active','fixture',now())",[uid]);
  assert.equal((await io.load()).error,'access_required');
  await db.query('insert into private.online_rollout(user_id,enabled) values($1,true)',[uid]);
  await db.query("insert into private.online_slots(user_id,slot,state,policy) values($1,1,'{\"room\":{}}','server-progress-v1')",[uid]);
  const op=(rev,command)=>({requestId:randomUUID(),revision:rev,command});
  assert.equal((await executeWorld(io,op(0,{kind:'enter_world',materials:99999}))).error,'not_initialized');
  assert.equal((await executeWorld(io,op(0,{kind:'enter_world'}))).revision,1);
  const action=op(1,{kind:'build',x:3,y:6,piece:'floor',turn:0});
  const rollback=Error('rollback fixture');
  await assert.rejects(viaWorker(async store=>{
   assert.equal((await executeWorld(store,action)).revision,2);
   assert.equal((await executeWorld(store,action)).replayed,true);
   assert.equal(unpackWorld((await store.load()).snapshot).state.materials.wood,22);
   throw rollback;
  }),e=>e===rollback);
  assert.equal((await io.load()).revision,1);
  assert.equal(unpackWorld((await io.load()).snapshot).state.materials.wood,24);
  assert.equal((await executeWorld(io,action)).revision,2);assert.equal((await executeWorld(io,action)).replayed,true);
  assert.equal((await executeWorld(io,{...action,command:{kind:'step',x:1,y:0}})).error,'request_reused');
  assert.equal((await executeWorld(io,op(1,action.command))).error,'conflict');
  assert.equal(unpackWorld((await io.load()).snapshot).state.materials.wood,22);
  const newer=randomUUID();await db.query("insert into auth.sessions values($1,$2,now()+interval '1 second')",[newer,uid]);
  assert.equal((await executeWorld(io,op(2,{kind:'remove',x:3,y:6,piece:'floor'}))).error,'access_required');
  sid=newer;assert.equal((await io.load()).revision,2);assert.equal((await executeWorld(io,op(2,{kind:'remove',x:3,y:6,piece:'floor'}))).revision,3);
  assert.equal(unpackWorld((await io.load()).snapshot).state.materials.wood,24);
  assert.equal((await db.query("select has_function_privilege('authenticated','private.world_commit(uuid,uuid,uuid,bigint,bigint,jsonb,jsonb)','execute') as allowed")).rows[0].allowed,false);
  // Synthetic cave arrival. Verify the same transaction spans both worlds, including rollback.
  const initial=await io.load(),seed=unpackWorld(initial.snapshot);seed.state.hero={x:21,y:12};
  const stage=applyWorldIntent(seed,{kind:'cave_enter',id:'glow-grotto'},seed.last).next;
  Object.assign(stage.cave.run.hero,stage.cave.run.layout.friend);
  await db.query('update private.world_checkpoint set snapshot=$2 where user_id=$1',[uid,JSON.stringify(packWorld(stage))]);
  const grant=op(3,{kind:'cave_phrase_rescue',question:'tail-light',answer:'guide'});
  const room=async()=>(await db.query('select state,revision from private.online_slots where user_id=$1',[uid])).rows[0];
  const before=await room();
  await assert.rejects(viaWorker(async store=>{assert.equal((await executeWorld(store,grant)).revision,4);throw rollback;}),e=>e===rollback);
  assert.deepEqual(await room(),before);assert.equal((await io.load()).revision,3);
  assert.equal((await executeWorld(io,grant)).revision,4);assert.equal((await executeWorld(io,grant)).replayed,true);
  const after=await room();assert.deepEqual(after.state.caveFriends,['spirit:glowtail']);assert.equal(Number(after.revision),Number(before.revision)+1);
  assert.equal(after.state.cultivation,undefined);assert.deepEqual((await io.load()).snapshot.island.world.caveAdventure.rescued,['glow-grotto']);
  const wear=id=>db.transaction(async tx=>{await tx.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({sub:uid,session_id:sid})]);await tx.exec('set local role authenticated');return(await tx.query('select public.command_online_progress(1::smallint,$1,$2,$3) v',[after.revision,randomUUID(),JSON.stringify({type:'companion',itemId:id})])).rows[0].v;});
  assert.equal((await wear('spirit:cultivation-cave-crystal-pip-g1')).reason,'not_owned');
  assert.equal((await wear('spirit:glowtail')).ok,true);
  // Live checkpoints must retain the rescue receipt that triggers the room
  // companion grant; a generic background checkpoint alone cannot do that.
  const current=await io.load(),liveSeed=unpackWorld(current.snapshot),def=CAVES.find(c=>c.id==='crystal-hollow');
  liveSeed.cave=null;liveSeed.state.hero={x:def.x,y:def.y};
  const arrival=applyWorldIntent(liveSeed,{kind:'cave_enter',id:def.id},current.nowMs).next;
  Object.assign(arrival.cave.run.hero,arrival.cave.run.layout.friend);
  await db.query('update private.world_checkpoint set snapshot=$2 where user_id=$1',[uid,JSON.stringify(packWorld(arrival))]);
  let liveTime=Date.now(),loseReply=true;const liveIO={load:io.load,commit:async(...args)=>{const result=await io.commit(...args);if(args[3].kind==='cave_phrase_rescue'&&loseReply){loseReply=false;throw Error('synthetic lost confirmation');}return result;}};
  const live=await openLiveWorld({accountId:uid,sessionId:sid,io:liveIO,clock:()=>liveTime}),phrase=encounters[def.id];
  const accepted=live.accept({intent:1,requestId:randomUUID(),command:{kind:'cave_phrase_rescue',question:phrase.id,answer:phrase.answer}});assert.equal(accepted.ok,true);assert.equal(accepted.durable,false);
  assert.throws(()=>live.accept({intent:2,requestId:randomUUID(),command:{kind:'cave_leave'}}),{code:'save_pending'});
  await live.flush();assert.equal(live.current().saved,false);
  liveTime+=600;await live.flush();assert.equal(live.current().saved,true);
  const collected=await room();assert.deepEqual(collected.state.caveFriends,['spirit:glowtail','spirit:cultivation-cave-crystal-pip-g1']);
  live.presence(true);assert.equal(live.accept({intent:2,requestId:randomUUID(),command:{kind:'cave_leave'}}).ok,true);
  assert.equal(await live.close(),true);assert.equal((await io.load()).snapshot.cave,null);
  assert.deepEqual((await room()).state.caveFriends,collected.state.caveFriends);
  await assert.rejects(priv('select snapshot v from private.world_checkpoint'),{code:'42501'});
 }finally{await wire.end({timeout:1});await db.close();}
});
