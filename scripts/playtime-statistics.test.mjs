import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';

test('playtime default, session and area totals, purchase milestone, cross-device opt-out and operator gate',async()=>{
  const db=new PGlite();
  const parent='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',operator='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const scalar=async(sql,params=[])=>(await db.query(sql,params)).rows[0].value;
  const login=id=>db.query("select set_config('test.actor',$1,false)",[id]);
  const tick=(area,seconds)=>scalar('select public.playtime_tick($1,$2) as value',[area,seconds]);
  const setting=choice=>scalar('select public.playtime_setting($1) as value',[choice]);
  const report=()=>scalar('select public.playtime_report(7) as value');
  try{
    await db.exec(`create schema private; create schema auth; create role authenticated; create role anon; create role service_role;
      create table auth.users(id uuid primary key,created_at timestamptz);
      create table private.ops_admin(user_id uuid);
      create function private.ops_verified_parent() returns uuid language sql as $$select nullif(current_setting('test.actor',true),'')::uuid$$;
      create table private.online_slots(user_id uuid,slot integer,source_revision int);
      create table private.online_commands(user_id uuid,slot integer,revision int,command jsonb,result jsonb,created_at timestamptz default now());
      grant usage on schema private to authenticated;`);
    const migration=await readFile(new URL('../supabase/migrations/20261205114128_playtime_statistics.sql',import.meta.url),'utf8');
    const [schema,cron]=migration.split('create extension if not exists pg_cron;');
    assert.match(cron,/cron.schedule/);
    await db.exec(schema);
    await db.query('insert into private.ops_admin values($1)',[operator]);
    await db.query('insert into auth.users values($1,now()),($2,now())',[parent,operator]);
    await db.query('insert into private.online_slots values($1,1,null)',[parent]);
    await login(parent);
    assert.equal(await setting(null),true);
    assert.equal(await tick('story',0),false);
    await db.exec("insert into private.playtime_release values(true,now()-interval '1 day')");
    assert.equal(await tick('story',0),true);
    await db.exec("update private.playtime_visit set last_seen=now()-interval '15 seconds'");
    await tick('story',10);
    await tick('room',10);
    await db.exec("update private.playtime_visit set last_seen=now()-interval '31 minutes'");
    await tick('room',0);
    await db.query("insert into private.online_commands values($1,1,2,'{\"type\":\"purchase\"}','{\"purchased\":\"bed\",\"charged\":3}',now())",[parent]);
    await db.exec('set role authenticated');
    await assert.rejects(report,{code:'42501'});
    await login(operator);
    const totals=await report();
    assert.equal(totals.daily[0].story,10);
    assert.equal(totals.daily[0].room,0);
    assert.equal(totals.daily[0].short,2);
    assert.equal(totals.purchases[0].average,2);
    assert.doesNotMatch(JSON.stringify(totals),/aaaaaaa|bbbbbbb/);
    await login(parent);
    assert.equal(await setting(false),false);
    assert.equal(await tick('room',15),false);
    await login(operator);
    assert.deepEqual(await report(),{daily:[],purchases:[]});
    await login(parent);
    assert.equal(await setting(true),true);
    await tick('island',0);
    await assert.rejects(()=>tick('raw-click',1),{code:'22023'});
    await db.exec('reset role; set role anon');
    await assert.rejects(()=>setting(null),{code:'42501'});
  }finally{await db.close();}
});

import {createPlaytimeReporter} from '../outputs/sky-island-preview/rig/playtimeReporter.mjs';
test('browser timing excludes hidden, paused, idle and opted-out time',async()=>{
  const win=new EventTarget(),doc=new EventTarget(),ticks=[];
  let time=0,area='story',setting=true,interval;
  Object.assign(win,{document:doc,localStorage:{getItem:()=>'same'},performance:{now:()=>time},
    setInterval:fn=>{interval=fn;return 1;},clearInterval:()=>{},
    fetch:async(path,options)=>{
      assert.equal(path,'/api/playtime');
      if(options.method==='POST')ticks.push({area:options.headers['x-playtime-area'],seconds:Number(options.headers['x-playtime-seconds'])});
      return {ok:true,json:async()=>({enabled:setting})};
    }});
  Object.assign(doc,{visibilityState:'visible',documentElement:{dataset:{}}});
  const settle=()=>new Promise(resolve=>setImmediate(resolve));
  const advance=async n=>{for(let i=0;i<n;i++){time+=1000;interval();await settle();}};
  const total=()=>ticks.reduce((sum,v)=>sum+v.seconds,0);
  const reporter=createPlaytimeReporter(win,()=>area);
  await settle();await advance(13);
  assert.ok(total()>=10);
  area='room';await advance(3);doc.visibilityState='hidden';doc.dispatchEvent(new Event('visibilitychange'));await settle();
  const before=total();await advance(12);assert.equal(total(),before);
  doc.visibilityState='visible';doc.documentElement.dataset.parentSessionPaused='true';await advance(5);assert.equal(total(),before);
  doc.documentElement.dataset.parentSessionPaused='false';await advance(100);
  const idle=total();await advance(15);assert.equal(total(),idle);
  setting=false;win.dispatchEvent(new Event('playtimechange'));await settle();
  const count=ticks.length;await advance(65);assert.equal(ticks.length,count);
  reporter.destroy();
});
