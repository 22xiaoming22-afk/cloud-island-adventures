// Runs the real island HTML, renderer, input and world reducer in disposable browser
// profiles. Test-only HTTP transport, no production URLs, credentials or child data.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import http from 'node:http';
import pathUtil from 'node:path';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {createIslandRequestHandler} from '../outputs/sky-island-preview/server.mjs';
import {freshServerWorld,applyWorldIntent} from '../src/modules/ServerProgress/world-engine.mjs';
import {packWorld,executeWorld,unpackWorld,visibleWorldSnapshot} from '../src/modules/ServerProgress/world-service.mjs';
import {islandEntryImages} from './island-entry-images.mjs';
import {CAVES} from '../outputs/sky-island-preview/cave/caveContent.mjs';
import {REALMS} from '../outputs/sky-island-preview/rig/realmState.mjs';
import {realmPhrase} from '../outputs/sky-island-preview/rig/realmPhrases.mjs';
import {taskDefinition} from '../outputs/sky-island-preview/rig/islandTasks.mjs';
import {encounters} from '../outputs/sky-island-preview/cave/phraseRescue.mjs';
import {atFlightEdge} from '../src/modules/ServerProgress/world-flight.mjs';
import {blocked,routeToAny,WORLD_WIDTH,WORLD_HEIGHT} from '../outputs/sky-island-preview/world.mjs';
import {attachWorldSocket} from '../src/modules/ServerProgress/world-socket.mjs';
import {openLiveWorld} from '../src/modules/ServerProgress/world-live.mjs';
const {chromium,webkit,devices}=await import(process.env.SKYSPRIG_QA_BROWSER_MODULE||'playwright');
const phoneWebKit=process.argv.includes('--webkit');
// Repeatable per-image transfer delay; not an estimate of any player's network.
const slowImages=process.argv.includes('--slow-entry-images');
const recoveryQA=process.argv.includes('--entry-recovery');
const accountSwitchQA=process.argv.includes('--account-switch');
const packedQA=process.argv.includes('--packed-entry');
const entryQA=process.argv.includes('--fast-entry')||process.argv.includes('--measure-entry');
let started=0,lateFinished=false,lateRequested=false;
const touchQA=process.argv.includes('--touch');
const latencyQA=process.argv.includes('--latency');
const liveQA=process.argv.includes('--live');let liveSocket=null,liveActor=null;const liveCommands=[];
const frameQA=process.argv.includes('--walking-frames');const actionQA=process.argv.includes('--actions')||frameQA||liveQA;let holdAction,holdKind;
let holdGround;
const uid=randomUUID(),sid=[randomUUID(),randomUUID()],db=new PGlite(),log=[],errors=[],net=[],writes=[];
const otherUid=randomUUID(),otherSid=randomUUID();
const file=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const island=createIslandRequestHandler({networkPreview:true});let current=0,lose=false,browser;
const cave=CAVES[0],seed=freshServerWorld(Date.now()-1000);
const g=seed.state;const spot=[[-1,0],[1,0],[0,1],[0,-1]].map(([x,y])=>({x:cave.x+x,y:cave.y+y})).find(p=>!blocked(g,p.x,p.y));
assert.ok(spot);g.hero={...spot};g.fox={...spot};const tree=g.objects.find(o=>o.type==='tree'),monster=g.objects.find(o=>o.id==='wild-slime0');
const near=[[1,0],[0,-1],[-1,0],[0,1]].map(([x,y])=>({x:spot.x+x,y:spot.y+y})).filter(p=>!blocked(g,p.x,p.y));
assert.ok(near.length>=2);Object.assign(tree,near[0]);Object.assign(monster,near[1],{home:{...near[1]},hp:1});
if(process.argv.includes('--hurt-feedback'))monster.hp=2;
if(process.argv.includes('--cave-pocket')){const def=CAVES.find(c=>c.id==='crystal-hollow');seed.state.hero={x:def.x,y:def.y};Object.assign(seed,applyWorldIntent(seed,{kind:'cave_enter',id:def.id},Date.now()).next);assert.equal(seed.cave.id,def.id);}
const reply=(res,status,value)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
const io=(id,account=uid)=>{const q=(sql,args)=>db.transaction(async tx=>{await tx.exec('set local role skysprig_world_worker');return(await tx.query('select '+sql+' v',args)).rows[0].v;});return{
 load:()=>q('private.world_load($1,$2)',[account,id]),
 commit:async(req,v,room,cmd,cp)=>{if(liveQA&&cmd.kind==='live_checkpoint')await new Promise(r=>setTimeout(r,1200));return q('private.world_commit($1,$2,$3,$4,$5,$6,$7)',[account,id,req,v,room,JSON.stringify(cmd),cp===null?null:JSON.stringify(cp)]);}
};};
const server=http.createServer(async(req,res)=>{
 try{const path=new URL(req.url,'http://127.0.0.1').pathname;const n=req.headers.cookie?.includes('synthetic=B')?1:0;
 const account=accountSwitchQA&&n===1?otherUid:uid,session=account===otherUid?otherSid:sid[n];
 const allowed=accountSwitchQA?/(?:^|; )synthetic=[AB](?:;|$)/.test(req.headers.cookie||''):n===current;
 if(!/^127\.0\.0\.1:\d+$/.test(req.headers.host||'')||req.method==='POST'&&req.headers.origin!=='http://'+req.headers.host)return reply(res,403,{error:'local_only'});
 if(accountSwitchQA&&path==='/__qa/switch'){
  if(req.method==='POST'){
   let body='';for await(const part of req){body+=part;if(body.length>200)return reply(res,413,{});}
   const form=new URLSearchParams(body),who=form.get('account'),transition=form.get('transition');
   if(!['A','B'].includes(who)||!/^[0-9a-f-]{36}$/i.test(transition||''))return reply(res,400,{});
   res.writeHead(303,{Location:'/island/','Set-Cookie':[`synthetic=${who}; HttpOnly; SameSite=Lax; Path=/`,`skysprig_auth_done=${transition}; SameSite=Lax; Path=/`]});return res.end();
  }
  res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});
  return res.end(`<form method="post"><input name="transition" type="hidden"><button name="account" value="A" disabled>Sign in as fixture A</button><button name="account" value="B" disabled>Sign in as fixture B</button></form><script type="module">
   import {signalParentAuthChange} from '/island/rig/parentSession.mjs';
   const form=document.querySelector('form');form.onsubmit=()=>{form.elements.transition.value=signalParentAuthChange();};
   for(const button of form.querySelectorAll('button'))button.disabled=false;
  </script>`);
 }
 if(path==='/parents/session')return reply(res,200,{configured:true,authenticated:allowed,active:allowed,status:allowed?'active':accountSwitchQA?'signed-out':'replaced',userId:allowed?account:null});
 if(path==='/parents/speaking-access')return reply(res,200,{allowed:false});
 if(path==='/api/game-progress')return allowed?reply(res,200,{accountId:account,data:{enabled:true,worldPreview:true}}):reply(res,403,{error:'access_required'});
 if(path==='/api/game-world'){
  if(accountSwitchQA&&!allowed)return reply(res,403,{error:'access_required'});
  if(req.method==='GET'){const row=await io(session,account).load();return row.error?reply(res,403,{error:row.error}):reply(res,200,{accountId:account,revision:row.revision,snapshot:row.snapshot?visibleWorldSnapshot(row.snapshot):null,...(liveQA?{transport:'websocket-v1'}:{})});}
  if(req.method!=='POST')return reply(res,405,{});let body='';for await(const b of req){body+=b;if(body.length>1024)return reply(res,413,{});}const cmd=JSON.parse(body);
  if(cmd.accountId!==account)return reply(res,403,{});const result=await executeWorld(io(session,account),cmd,{delta:process.argv.includes('--delta')&&req.headers['x-skysprig-world-delta']==='1'});
  if(cmd.command.strike&&(result.snapshot||result.delta))writes.push({strikeReceipt:cmd});
  log.push([n,cmd.command.kind,result.error||result.revision,!!cmd.command.strike]);if(lose&&result.ok){lose=false;return reply(res,503,{error:'unavailable'});}
  if(holdGround&&cmd.command.kind==='walk_path')await holdGround;
  if(holdAction&&cmd.command.kind===holdKind)await holdAction;
  return reply(res,result.error?result.error==='access_required'?403:422:200,result.error?result:{accountId:account,...result});
 }
 if(path==='/island/'){res.setHeader('Content-Type','text/html');let html=file('outputs/sky-island-preview/index.html').replace('<html ','<html data-network-mode="same-origin" data-parent-access="required" ');if(packedQA)html=html.replace('src="./rig/gameBootstrap.mjs"','src="/island-client/loader.js"');return res.end(html);}
 if(packedQA&&['/island-client/engine.js','/island-client/loader.js'].includes(path)){res.setHeader('Content-Type','text/javascript');return res.end(file('public'+path));}
 if((latencyQA||actionQA)&&path==='/island/game.mjs'){
  res.setHeader('Content-Type','text/javascript');return res.end(file('outputs/sky-island-preview/game.mjs')+`
  window.emptyCombatArea=()=>{s.objects=s.objects.filter(o=>o.type!=='slime');};
  window.confirmedSounds=()=>sounds.status().played;
  window.groundProbe=()=>({x:s.hero.x,y:s.hero.y,revision:Number(canvas.dataset.cloudRevision),swing:attackTime,hitPreview:pendingEnemyId,defeated:s.defeated,pending:cloudActions.placements.length,built:s.built});
  window.groundPoint=(goal)=>{const pos=point(goal.x,goal.y),box=canvas.getBoundingClientRect();return{x:box.left+pos.x,y:box.top+pos.y};};
  window.groundGoal=()=>{for(let y=Math.round(s.hero.y)-4;y<=s.hero.y+4;y++)for(let x=Math.round(s.hero.x)-4;x<=s.hero.x+4;x++){
   if(Math.hypot(x-s.hero.x,y-s.hero.y)<3)continue;
   const result=routeToAny(s,s.hero,[{x,y}]);const p=window.groundPoint({x,y});
   const box=canvas.getBoundingClientRect(),mx=p.x-box.left,my=p.y-box.top,hit=pickInteraction(s,mx,my,tileAt(mx,my),point,zoom,null,enemyHits);
   if(!hit?.object&&!hit?.key&&hit?.kind!=='home'&&result.path.length>=5&&result.path.length<=7&&document.elementFromPoint(p.x,p.y)===canvas)return{x,y};
  }throw Error('No reachable visible test destination');};`);
 }
 if(path.startsWith('/island/')){req.url=req.url.slice(7)||'/';return island(req,res);}
 if(path==='/cloud-sync/authority.mjs'){res.setHeader('Content-Type','text/javascript');return res.end(file('public/cloud-sync/authority.mjs'));}
 if(path.startsWith('/assets/')||path.startsWith('/fonts/')||path.startsWith('/branding/')||path==='/jade-ui.css'){
  const root=fileURLToPath(new URL('../public/',import.meta.url)),target=pathUtil.resolve(root,'.'+(Object.hasOwn(islandEntryImages,path)&&/image\/webp/.test(req.headers.accept||'')?islandEntryImages[path]:decodeURIComponent(path)));if(!target.startsWith(root)||!fs.existsSync(target)||!fs.statSync(target).isFile())return reply(res,404,{error:'asset_missing'});
  const ext=pathUtil.extname(target);
  if(slowImages&&['.png','.webp'].includes(ext))await new Promise(done=>setTimeout(done,fs.statSync(target).size/2048));
  if(res.destroyed)return;
  res.writeHead(200,{'Content-Type':({'.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.css':'text/css','.woff2':'font/woff2','.json':'application/json','.wav':'audio/wav'})[ext]||'application/octet-stream'});const stream=fs.createReadStream(target);res.once('close',()=>stream.destroy());stream.on('error',()=>res.destroy());return stream.pipe(res);
 }
 return reply(res,404,{error:'unknown_test_url'});
 }catch{if(!res.headersSent)reply(res,500,{error:'fixture_error'});}
});
try{
 await db.exec(`create role anon;create role authenticated;create schema auth;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,is_anonymous boolean default false,raw_user_meta_data jsonb default '{}');
 create table auth.sessions(id uuid primary key,user_id uuid references auth.users,created_at timestamptz not null);
 create function auth.jwt() returns jsonb language sql stable as $$select current_setting('request.jwt.claims',true)::jsonb$$;
 create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;grant usage on schema auth to authenticated,anon;`);
 for(const f of ['20261031135733_parent_access','20261101150347_account_cloud_saves','20261102014711_server_progress_authority','20261102062324_single_account_adventure','20261102142045_server_world_checkpoints','20261103024104_cave_phrase_companions'])await db.exec(file('supabase/migrations/'+f+'.sql'));
 await db.query("insert into auth.users(id,email,email_confirmed_at) values($1,'world-qa@example.invalid',now())",[uid]);await db.query("insert into public.parent_access(user_id,state,policy_version,consented_at) values($1,'active','fixture',now())",[uid]);await db.query('insert into private.online_rollout(user_id,enabled) values($1,true)',[uid]);await db.query("insert into private.online_slots(user_id,slot,state,policy) values($1,1,'{\"room\":{}}','server-progress-v1')",[uid]);await db.query('insert into auth.sessions values($1,$2,now())',[sid[0],uid]);
 assert.equal((await io(sid[0]).commit(randomUUID(),0,1,{kind:'enter_world'},packWorld(seed))).revision,1);
 if(accountSwitchQA){
  await db.query("insert into auth.users(id,email,email_confirmed_at) values($1,'second-world-qa@example.invalid',now())",[otherUid]);
  await db.query("insert into public.parent_access(user_id,state,policy_version,consented_at) values($1,'active','fixture',now())",[otherUid]);
  await db.query('insert into private.online_rollout(user_id,enabled) values($1,true)',[otherUid]);
  await db.query("insert into private.online_slots(user_id,slot,state,policy) values($1,1,'{\"room\":{}}','server-progress-v1')",[otherUid]);
  await db.query('insert into auth.sessions values($1,$2,now())',[otherSid,otherUid]);
  const second=unpackWorld(packWorld(seed));second.state.materials.wood=84;
  assert.equal((await io(otherSid,otherUid).commit(randomUUID(),0,1,{kind:'enter_world'},packWorld(second))).revision,1);
 }
 await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 if(liveQA)liveSocket=attachWorldSocket(server,{origin,authorize:async req=>{
  if(!req.headers.cookie?.includes('synthetic=A')||current!==0)throw Error('access_required');return {accountId:uid,sessionId:sid[0],expiresAt:Date.now()+60000};
 },createActor:async(identity,onEvent)=>{liveActor=await openLiveWorld({...identity,io:io(identity.sessionId),onEvent});return {...liveActor,accept:packet=>{const result=liveActor.accept(packet);liveCommands.push({kind:packet.command.kind,ok:result.ok,error:result.error});return result;}};}});
 browser=phoneWebKit?await webkit.launch({headless:true}):await chromium.launch({channel:'chrome',headless:true,args:['--disable-dev-shm-usage']});
 const open=async which=>{const ctx=await browser.newContext(phoneWebKit?{...devices['iPhone 13'],permissions:[]}:{viewport:entryQA?{width:390,height:844}:touchQA?{width:844,height:390}:{width:1250,height:880},hasTouch:entryQA||touchQA,permissions:[]});
 await ctx.route('**/*',route=>{const u=route.request().url();if(!u.startsWith(origin+'/')&&!u.startsWith('data:')&&!u.startsWith('blob:')){net.push('external');return route.abort();}return route.continue();});
 if(liveQA)await ctx.addInitScript(()=>{
  const Socket=window.WebSocket;
  window.WebSocket=class extends Socket{constructor(...args){super(...args);window.qaLiveSocket=this;}};
 });
 if(liveQA&&process.argv.includes('--live-latency'))await ctx.addInitScript(()=>{
  const NativeSocket=window.WebSocket;
  window.WebSocket=class extends NativeSocket{
   send(data){setTimeout(()=>{if(this.readyState===1)super.send(data);},325);}
   addEventListener(type,listener,options){if(type==='message')return super.addEventListener(type,event=>setTimeout(()=>listener.call(this,event),325),options);return super.addEventListener(type,listener,options);}
  };
 });
 if(packedQA){await ctx.addInitScript(()=>performance.setResourceTimingBufferSize(1800));await ctx.route('**/island-client/engine.js',r=>r.abort('connectionreset'));await ctx.route('**/island/**/*.mjs',r=>r.abort());}
 await ctx.addCookies([{url:origin,name:'synthetic',value:which}]);await ctx.addInitScript(({id,accountSwitchQA})=>{
  if(location.protocol!=='http:')return;
  const owner='cloud-island-parent-device-owner-v1',slot='pokemon-adventure-save-v2-slot-1';
  if(accountSwitchQA){
   if(localStorage.getItem(owner)===null){localStorage.setItem(owner,id);localStorage.setItem(slot,'synthetic-original-save');}
   const {getItem,setItem,removeItem}=Storage.prototype;
   window.qaLegacy=()=>[getItem.call(localStorage,owner),getItem.call(localStorage,slot)];
   for(const [name,call] of Object.entries({getItem,setItem,removeItem}))Storage.prototype[name]=function(key,...args){
    if(this===localStorage&&(key===owner||key===slot))throw Error('connected game accessed legacy storage');
    return call.call(this,key,...args);
   };
  }else localStorage.setItem(owner,id);
  navigator.mediaDevices.getUserMedia=()=>Promise.reject(Error('microphone forbidden'));
 },{id:uid,accountSwitchQA});
 if(entryQA&&process.argv.includes('--entry-png')){
  for(const path of ['**/ink-jade-v1/ground.webp','**/ink-jade-v1/cliff.webp'])await ctx.route(path,r=>r.abort('failed'));
 }
 if(entryQA){await ctx.addInitScript(()=>performance.setResourceTimingBufferSize(4000));await ctx.route('**/cloud-owl-flight.png',async r=>{lateRequested=true;await new Promise(done=>setTimeout(done,8000));lateFinished=true;await r.continue().catch(()=>{});});started=Date.now();}
 const p=await ctx.newPage();p.on('console',m=>{if(m.text().startsWith('Cloud scene preparation'))console.log(m.text());});p.on('pageerror',e=>errors.push(e.message));p.on('response',v=>{if(v.status()===404&&errors.length<4)errors.push('missing '+v.url().split('/').slice(-2).join('/'));if(v.status()>=400&&v.url().includes('.mjs'))errors.push('module '+v.url().split('/').pop());});
 if(process.argv.includes('--moving-strike'))await p.addInitScript(()=>{window.motionSample={};window.addEventListener('keydown',e=>{
     const start=performance.now(),from=window.groundProbe();
     function paint(){const p=window.groundProbe(),seen=e.code==='Space'?p.swing>0:p.x!==from.x||p.y!==from.y;
      if(seen)window.motionSample[e.code]=performance.now()-start;else if(performance.now()-start<400)requestAnimationFrame(paint);}
     requestAnimationFrame(paint);
    },true);});
 if(recoveryQA){
  await p.addInitScript(()=>{if(!sessionStorage.getItem('qa-stalled-frame')){sessionStorage.setItem('qa-stalled-frame','1');const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='tick'?0:raf(cb);}});
  await p.goto(origin+'/island/');
  const retry=p.locator('#island-opening button');
  await retry.waitFor({state:'visible',timeout:20000});
  assert.equal(await p.locator('#island-opening span').innerText(),'Preparing your island. You can wait or try again.');
  assert.notEqual(await p.locator('#world').getAttribute('data-entry-state'),'ready');
  const firstDocument=await p.evaluate(()=>performance.timeOrigin);
  await retry.click();
  await p.waitForFunction(first=>performance.timeOrigin!==first&&document.querySelector('#world')?.dataset.entryState==='ready',firstDocument,{timeout:45000});
 }
 if(!recoveryQA)await p.goto(origin+'/island/',entryQA?{waitUntil:'domcontentloaded'}:{});await p.waitForFunction(()=>!!document.querySelector('#scene-load-error')||document.querySelector('#world')?.dataset.entryState==='ready',{},{timeout:16000}).catch(()=>{});if(await p.locator('#world').getAttribute('data-entry-state')!=='ready')console.log('entry diagnostics',await p.evaluate(()=>({gate:document.documentElement.dataset.parentSessionPaused,url:location.pathname,error:document.querySelector('#scene-load-error')?.textContent,entry:document.querySelector('.entry-screen')?.textContent,warmup:document.querySelector('#world')?.dataset.cloudWarmup,rig:document.querySelector('#world')?.dataset.rigReady,equipment:document.querySelector('#world')?.dataset.equipmentPreparation,sprites:document.querySelector('#world')?.dataset.spritePreparation,state:document.querySelector('#world')?.dataset.entryState,body:document.body.innerText.slice(-175)})));await p.waitForSelector('#world[data-entry-state="ready"]',{timeout:45000});
 return p;};
 const a=await open('A');
 if(accountSwitchQA){
  const play=a.context(),ready=p=>p.waitForSelector('#world[data-entry-state="ready"]',{timeout:45000});
  const wood=p=>p.locator('#wood').innerText(),harvest=async(p,expected)=>{
   await p.locator('#world').focus();await p.keyboard.press('e');
   await p.waitForFunction(value=>document.querySelector('#wood')?.textContent===value,expected);
  };
  const signIn=async(p,who)=>{
   await p.goto(origin+'/__qa/switch');await p.getByRole('button',{name:'Sign in as fixture '+who}).click();await ready(p);
  };
  await a.bringToFront();assert.equal(await wood(a),'24');await harvest(a,'26');
  const next=await play.newPage();next.on('pageerror',e=>errors.push(e.message));
  await next.bringToFront();await signIn(next,'B');assert.equal(await wood(next),'84');await harvest(next,'86');
  const curtain=a.getByRole('dialog',{name:'確認家長登入'});await a.bringToFront();await curtain.waitFor();
  const before=log.length;await a.keyboard.press('e');assert.equal(log.length,before,'a stale tab must not submit a command');
  await next.bringToFront();await signIn(next,'A');assert.equal(await wood(next),'26');
  await signIn(next,'B');assert.equal(await wood(next),'86');
  assert.deepEqual(await next.evaluate(()=>window.qaLegacy()),[uid,'synthetic-original-save']);
  assert.equal((await io(sid[0]).load()).snapshot.island.world.materials.wood,26);
  assert.equal((await io(otherSid,otherUid).load()).snapshot.island.world.materials.wood,86);
  assert.deepEqual(errors,[]);assert.deepEqual(net,[]);
  console.log('PASS one browser profile A → B → A → B: separate live island reads/writes, stale tab paused, original save and owner untouched.');
 }else{
 if(process.argv.includes('--retired-controls')){
  assert.equal(await a.locator('#jump,.cave-jump,[data-hop],[data-run],.sprint-control').count(),0);
  assert.equal(await a.locator('.world-command-bar output').count(),0);
  assert.equal(await a.locator('.world-connection-notice').isVisible(),false);
  assert.equal(await a.getByRole('button',{name:/^(Run|Jump|Check cloud|Check connection)(\s|$)/}).count(),0);
  await a.locator('#world').focus();await a.keyboard.press('j');await a.keyboard.press('Shift');
  await a.waitForTimeout(350);
  const motion=await a.locator('#world').getAttribute('data-hero-motion');
  if(motion){assert.equal(JSON.parse(motion).jumpHeight,0);assert.equal(JSON.parse(motion).running,false);}
  lose=true;await a.keyboard.press('e');
  const notice=a.locator('.world-connection-notice');await notice.waitFor();
  const box=await notice.boundingBox(),width=await a.evaluate(()=>innerWidth);
  assert.ok(box.x>=0&&box.x+box.width<=width&&box.height<120,'reconnect notice fits without a tall overlay');
  assert.equal(await a.locator('.stage .resources,.map-label').count(),0);
  assert.equal(await a.locator('main>aside>.resources').count(),1);
  assert.equal(await notice.getByRole('button',{name:'Reconnect',exact:true}).isVisible(),false);
  await notice.waitFor({state:'hidden'});
  assert.equal(await a.locator('#wood').innerText(),'26','retry does not duplicate the harvest');
  assert.deepEqual(errors,[]);assert.deepEqual(net,[]);
  await a.locator('.parent-settings-link').click();
  const settings=a.locator('#panel-settings');
  await settings.getByRole('heading',{name:'存檔狀態'}).waitFor();
  assert.equal(await settings.locator('#save-now,#export-save,#import-save,#clean-lake,#reset,.parent-advanced-drawer,.parent-language-card,.parent-gear-stats,.quests').count(),0);
  await settings.locator('#roofs').click();
  await settings.getByRole('button',{name:'顯示屋頂'}).waitFor();
  await settings.getByRole('button',{name:'English',exact:true}).click();
  await settings.getByRole('heading',{name:'Save status'}).waitFor();
  await settings.getByRole('button',{name:'Show roofs'}).click();
  await settings.getByRole('button',{name:'Hide roofs'}).waitFor();
  console.log('PASS online parent settings retain working roof and language controls');
  console.log('PASS removed Run / Jump / cloud status, inert J and Shift, compact recovery and single harvest:',phoneWebKit?'iPhone WebKit':'desktop Chromium');
 }else
 if(packedQA){const attempts=await a.evaluate(()=>performance.getEntriesByType('resource').map(x=>new URL(x.name)).filter(u=>u.pathname==='/island-client/engine.js').map(u=>u.search));
  assert.ok(attempts.includes('?retry=1'),'retried the interrupted bundle');console.log('PASS: interrupted island engine download recovered without reloading the document');}
 if(liveQA){
  assert.ok(liveActor);if(!seed.cave)await a.locator('#world').focus();
  const first=liveActor.status().sequence;
  await a.keyboard.press('Space');await a.waitForTimeout(500);
  const frames=await a.evaluate(()=>new Promise(resolve=>{const gaps=[];let previous;const start=performance.now();
   function frame(now){if(previous!==undefined)gaps.push(now-previous);previous=now;if(now-start<2000)return requestAnimationFrame(frame);gaps.sort((a,b)=>a-b);resolve({p95:gaps[Math.floor(gaps.length*.95)],frames:gaps.length});}requestAnimationFrame(frame);
  }));
  assert.ok(liveActor.status().sequence>first+3,'simulation advances while checkpoint replies take 1200ms');
  assert.ok(frames.p95<65,'real renderer p95 stays below 65ms');
  for(const key of ['w','s','a','d']){await a.keyboard.down(key);await a.waitForTimeout(600);await a.keyboard.up(key);}
  if(process.argv.includes('--live-soak')){
   const until=Date.now()+30000;let index=0;
   while(Date.now()<until){const key=['w','s','a','d'][index++%4];await a.keyboard.down(key);await a.keyboard.press('Space');await a.waitForTimeout(600);await a.keyboard.up(key);assert.equal(liveActor.status().phase,'active');assert.equal(await a.locator('.world-connection-notice').isVisible(),false);}
  }
  assert.equal(liveActor.status().phase,'active');assert.equal(await a.locator('.world-connection-notice').isVisible(),false);
  assert.ok(liveCommands.some(x=>x.ok&&['walk_path','steer_path','cave_input'].includes(x.kind)),'actual keyboard movement reaches the live actor');
  assert.equal(log.filter(x=>x[1]!=='enter_world').length,0,'live input no longer goes through HTTP writes');
  const oldActor=liveActor,opened=await a.evaluate(()=>{
   const time=performance.timeOrigin;window.qaLiveSocket.close(4000,'QA transient disconnect');return time;
  });
  const notice=a.locator('.world-connection-notice');await notice.waitFor();
  assert.equal(await notice.locator('button').isVisible(),false);
  await notice.waitFor({state:'hidden',timeout:12000});
  assert.notEqual(liveActor,oldActor,'the browser opens a new authenticated WebSocket by itself');
  assert.equal(await a.evaluate(()=>performance.timeOrigin),opened,'reconnect does not reload the map');
  await a.evaluate(()=>window.dispatchEvent(new Event('blur')));await a.waitForTimeout(300);const paused=liveActor.status().sequence;
  await a.waitForTimeout(700);assert.equal(liveActor.status().sequence,paused,'blur pauses unattended simulation');
  assert.deepEqual(errors,[]);assert.deepEqual(net,[]);
  console.log('PASS live rendered island, 1200ms delayed persistence, WASD, Space, background pause, no HTTP combat writes:',frames);
 }else if(process.argv.includes('--quest-navigation')){
  const big=CAVES.find(c=>c.dungeon);
  const near=(w,site,range)=>{
   const ends=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:site.x+dx,y:site.y+dy}));
   for(let dy=-6;dy<=6;dy++)for(let dx=-6;dx<=6;dx++){
    if(Math.hypot(dx,dy)<=range)continue;
    const p={x:site.x+dx,y:site.y+dy};
    if(blocked(w.state,p.x,p.y))continue;
    const route=routeToAny(w.state,p,ends);
    if(route.found&&route.path.length>=3&&route.path.length<=9)return p;
   }
   assert.fail('No reachable approach outside the entry range');
  };
  async function startAt(site,range){
   await a.goto('about:blank');
   const row=await io(sid[0]).load(),w=unpackWorld(row.snapshot);
   w.cave=null;w.state.hero=near(w,site,range);w.state.fox={...w.state.hero};
   w.state.starterJourney={simple:false,phase:'complete'};
   await db.query('update private.world_checkpoint set snapshot=$2 where user_id=$1',[uid,JSON.stringify(packWorld(w))]);
   await a.goto(origin+'/island/');await a.waitForSelector('#world[data-entry-state="ready"]',{timeout:45000});
   return w.state.hero;
  }
  async function confirmEntry(site,kind,tap){
   const start=await startAt(site,kind==='realm_enter'?4:2.5);
   const offset=log.length;await tap();
   await a.locator(kind==='realm_enter'?'.realm-overlay:not([hidden]) canvas':'.cave-overlay:not([hidden]) canvas').waitFor({timeout:20000});
   const {snapshot}=await io(sid[0]).load(),commands=log.slice(offset);
   assert.equal(snapshot.cave.id,site.id);
   assert.notDeepEqual(snapshot.island.world.hero,start);
   assert.ok(commands.some(([,action,status])=>action==='walk_path'&&typeof status==='number'));
   assert.ok(commands.some(([,action,status])=>action===kind&&typeof status==='number'));
   const scene=a.locator(kind==='realm_enter'?'.realm-overlay:not([hidden])':'.cave-overlay:not([hidden])');
   await scene.locator(kind==='realm_enter'?'[data-exit]':'.cave-leave').click();
   await scene.waitFor({state:'hidden'});
   await a.waitForFunction(key=>!localStorage.getItem(key),'skysprig-world-intent-v1:'+uid);
   assert.equal((await io(sid[0]).load()).snapshot.cave,null);

  }
  await confirmEntry(big,'cave_enter',()=>a.locator('.quest-stage-guide button').click());
  await confirmEntry(big,'cave_enter',()=>a.locator('.quest-home .quest-compact .quest-go').click());
  await confirmEntry(big,'cave_enter',async()=>{
   await a.locator('.quest-open').click();
   await a.locator('.quest-board[open] [data-quest-id="'+big.id+'"] .quest-go').click();
  });
  await confirmEntry(CAVES[0],'cave_enter',async()=>{
   for(const selector of ['.more-activities','.cave-directory']){
    const drawer=a.locator(selector);
    if(!await drawer.evaluate(e=>e.open))await drawer.locator(':scope > summary').click();
   }
   await a.getByRole('button',{name:'Find '+CAVES[0].name,exact:true}).click();
  });
  const granted='**/parents/speaking-access';
  await a.context().route(granted,route=>route.fulfill({json:{allowed:true}}));
  const realm=taskDefinition(REALMS[0].id);
  await confirmEntry(realm,'realm_enter',async()=>{
   const mode=a.locator('.practice-mode-switch');
   await mode.waitFor();
   if(await mode.getAttribute('aria-checked')!=='true')await mode.click();
   await a.locator('.quest-open').click();
   assert.equal(await a.locator('.quest-board[open] [data-quest-kind="task"],.quest-board[open] [data-quest-kind="buddy"]').count(),0);
   const entry=a.locator('.quest-board[open] [data-quest-id="'+realm.id+'"] .quest-go');
   if(!await entry.isVisible())await a.locator('.quest-more > summary').click();
   await entry.click();
  });
  await a.context().unroute(granted);
  await startAt(big,2.5);
  const obsolete=a.locator('.travel [data-go],.travel .stormhorn-locator,.legacy-secret-travel,#panel-adventure [data-landmark],.field-guide button,.spirits-panel .guide');
  assert.deepEqual(await obsolete.allTextContents(),[]);
  assert.equal(await a.locator('.travel .snow-travel,.travel [data-sword-travel]').count(),2);
  await a.locator('[aria-controls="panel-build"]').click();
  assert.match(await a.locator('.homestead-panel h3').textContent(),/\bYour houses$/);
  assert.equal(await a.locator('.homestead-panel .mine-enter').isVisible(),false);
  assert.deepEqual(errors,[]);assert.deepEqual(net,[]);
  console.log('PASS online task banner, card, directory and cave shortcuts: actual server walk then cave or realm entry; single-player controls removed only from online menus.');
 }else if(process.argv.includes('--retired-controls')){
  // Focused checks above; still use the shared browser/database cleanup below.
 }else if(process.argv.includes('--packed-offline')){
  const isolated=await browser.newContext();let tries=0,gameRequests=0;
  await isolated.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(u.pathname==='/island-client/engine.js'){tries++;return r.abort('connectionreset');}if(u.pathname==='/api/game-world')gameRequests++;return r.continue();});
  const offline=await isolated.newPage();await offline.goto(origin+'/island/');await offline.getByText('The island download was interrupted.').waitFor();
  assert.equal(tries,2);assert.equal(gameRequests,0);assert.ok(await offline.getByRole('button',{name:'Try again'}).isVisible());await isolated.close();
  console.log('PASS: second failed download stops and shows retry without opening a save');
 }else
 if(process.argv.includes('--cave-pocket')){
  const caveView=a.locator('.cave-overlay:not([hidden])'),map=caveView.locator('canvas'),menu=caveView.getByRole('button',{name:'Menu',exact:true});
  await menu.waitFor();await caveView.locator('.pilot-stick').waitFor();
  const box=await map.boundingBox(),height=await a.evaluate(()=>innerHeight);
  assert.ok(box.height>=height*.85,'map fills phone viewport: '+JSON.stringify(box));
  assert.equal(await caveView.locator('footer').isVisible(),false);
  assert.equal(await caveView.locator('.cave-routine-hint').isVisible(),false);
  await menu.tap();await caveView.locator('.cave-leave').waitFor();
  await caveView.getByText('Map signs',{exact:false}).first().click();
  await a.locator('.world-connection-notice').evaluate(el=>{el.hidden=false;el.querySelector('p').textContent='Connection lost. Reconnect to continue.';});
  assert.deepEqual(await map.boundingBox(),box,'wrapped status or expanded menu must not move the camera');
  await caveView.getByRole('button',{name:'Close',exact:true}).tap();
  assert.deepEqual(await map.boundingBox(),box);await caveView.locator('.pilot-hit').tap();
  await a.waitForFunction(()=>!document.querySelector('.cave-menu-open'));
  await menu.tap();await caveView.locator('.cave-leave').tap();await caveView.waitFor({state:'hidden'});
  assert.deepEqual(errors,[]);console.log('PASS Crystal Cave touch controls, map signs, cloud status, stable map box and exit:',box);
 }else if(recoveryQA){assert.deepEqual(errors,[]);console.log('PASS: stalled render loop offers retry and reload enters the same test island');}else if(entryQA){
  await a.waitForSelector('#world[data-entry-state="ready"]',{timeout:45000});const elapsed=Date.now()-started;
  console.log('Phone viewport; ground entry ready in '+elapsed+' ms; slow flight request finished: '+lateFinished);
  assert.equal(await a.locator('#world').getAttribute('data-rig-ready'),'true');
  const flightFinishedAtEntry=lateFinished;
  await a.waitForFunction(()=>!!document.querySelector('#world')?.dataset.equipmentPreparation);
  const entryMetrics=await a.evaluate(()=>{const entries=performance.getEntriesByType('resource'),ground=entries.find(r=>new URL(r.name).pathname==='/assets/ink-jade-v1/ground.webp'),session=entries.find(r=>new URL(r.name).pathname==='/parents/session');return{rig:JSON.parse(document.querySelector('#world').dataset.equipmentPreparation),paths:entries.map(r=>new URL(r.name).pathname),earlyGround:!!ground&&!!session&&ground.startTime<session.responseEnd,images:entries.filter(r=>r.initiatorType==='img'&&r.encodedBodySize>0).map(r=>[r.encodedBodySize,new URL(r.name).pathname])};});
  for(const duplicate of ['8bb55c018f0bec28','1724c0d3163bad35','34fa3425db88ade9'])assert.ok(!entryMetrics.paths.includes('/assets/room/cloudhaven-optimized/'+duplicate+'.webp'),'outfit and companion must reuse their authored atlases');
  assert.equal(entryMetrics.rig.poses,3);assert.ok(entryMetrics.paths.includes('/assets/ink-jade-v1/village.webp'));
  if(!process.argv.includes('--entry-png'))assert.ok(entryMetrics.earlyGround,'ground artwork starts before device verification finishes');
  if(slowImages)console.log('Largest delivered image bodies at entry:',entryMetrics.images.sort((a,b)=>b[0]-a[0]).slice(0,8));
  assert.ok(!entryMetrics.paths.includes('/assets/room/decorations/cushion-v6.png'),'closed interior must not request furniture');
  const icon=a.locator('.workspace-tabs img').first();assert.match(await icon.getAttribute('src'),/-288-v1\.webp$/);
  const guide=a.locator('.field-cards .encounter-portrait').first();
  await guide.evaluate(el=>{if(el.style.backgroundImage)throw Error('closed guide requested portraits');el.closest('details').open=true;});
  await a.waitForFunction(()=>!!document.querySelector('.field-cards .encounter-portrait')?.style.backgroundImage);
  if(process.argv.includes('--entry-png'))for(const url of ['/assets/room/cloudhaven-preview/ground-materials-v1.png','/assets/cultivation/sky-cliff-v2.png'])assert.ok(entryMetrics.paths.includes(url),'missing WebP recovered using '+url);
  if(process.argv.includes('--fast-entry'))assert.equal(flightFinishedAtEntry,false,'a distant flying creature must not block ground entry');
  assert.equal(lateRequested,false,'grounded online play should not load the distant owl atlas');assert.deepEqual(errors,[]);
 }else if(process.argv.includes('--auth-return')){
  const other=await a.context().newPage();
  await other.goto(origin+'/parents/session');
  const repeat=async id=>{await other.evaluate(token=>localStorage.setItem('cloud-island-parent-auth-change-v1',token),id);
   await a.bringToFront();await a.waitForFunction(()=>document.documentElement.dataset.parentSessionPaused==='true');};
  const ack=id=>a.context().addCookies([{url:origin,name:'skysprig_auth_done',value:id}]);
  const id=randomUUID();await repeat(id);await a.waitForTimeout(1800);assert.equal(await a.locator('html').getAttribute('data-parent-session-paused'),'true');
  const restarted=a.waitForNavigation({waitUntil:'domcontentloaded'});await ack(id);await restarted;
  await a.waitForSelector('#world[data-entry-state="ready"]',{timeout:45000});assert.equal(await a.locator('html').getAttribute('data-parent-session-paused'),'false');
  const denied=randomUUID();await repeat(denied);current=1;await ack(denied);
  const curtain=a.getByRole('dialog',{name:'確認家長登入'});await curtain.getByRole('status').filter({hasText:'另一台裝置'}).waitFor();assert.deepEqual(errors,[]);
  console.log('PASS two tabs: stays frozen during auth POST, same verified session resumes automatically, replaced session remains blocked.');
 }else if(process.argv.includes('--focus')){
  let release;const gate=new Promise(res=>release=res);
  await a.route('**/parents/session',async r=>{await gate;await r.continue();});
  const modal=a.getByRole('dialog',{name:'確認家長登入'}),rev=await a.locator('#world').getAttribute('data-cloud-revision');
  await a.evaluate(()=>window.dispatchEvent(new Event('blur')));
  assert.equal(await a.locator('html').getAttribute('data-parent-session-paused'),'true');assert.equal(await modal.isVisible(),false);
  await a.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await a.keyboard.press('Space');await a.waitForTimeout(300);
  assert.equal(await modal.isVisible(),false);assert.equal(await a.locator('#world').getAttribute('data-cloud-revision'),rev);
  release();await a.waitForFunction(()=>document.documentElement.dataset.parentSessionPaused==='false');
  current=1;await a.evaluate(()=>{window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('focus'));});
  await modal.waitFor();assert.match(await modal.innerText(),/另一台裝置/);assert.deepEqual(errors,[]);console.log('PASS: ordinary focus recheck silent, input blocked until verified, real replacement remains visible.');
 }else if(frameQA){
  await a.locator('#world').focus();const measured=a.evaluate(()=>new Promise(resolve=>{const gaps=[];let first,prev,walkFrames=0;const start=window.groundProbe();function step(t){if(first===undefined)first=t;if(prev!==undefined)gaps.push(t-prev);prev=t;const p=window.groundProbe();if(Math.hypot(p.x-start.x,p.y-start.y)>.05)walkFrames++;if(t-first<4200)return requestAnimationFrame(step);gaps.sort((a,b)=>a-b);resolve({total:gaps.length,walkFrames,medianMs:gaps[gaps.length>>1],p95Ms:gaps[Math.floor(gaps.length*.95)],maxMs:gaps.at(-1)});}requestAnimationFrame(step);}));
  for(const k of ['w','s','w','s']){await a.keyboard.down(k);await a.waitForTimeout(650);await a.keyboard.up(k);}const v=await measured;console.log('Walking frame sample',v);assert.ok(v.walkFrames>10);assert.ok(v.p95Ms<50,'walking p95 must be under 50ms');assert.deepEqual(errors,[]);
 }else if(actionQA){actionChecks:{
  let release;const hold=k=>{holdKind=k;holdAction=new Promise(resolve=>{release=resolve;});},unhold=()=>{release();holdAction=null;};
  await a.locator('#world').focus();
  if(process.argv.includes('--moving-strike')){
   hold('steer_path');
   try{
    const first=a.waitForRequest(r=>r.method()==='POST'&&r.postDataJSON()?.command?.kind==='steer_path');
    await a.keyboard.press('w');await first;
    await a.waitForTimeout(60);
    await a.keyboard.down('s');await a.waitForTimeout(100);
    await a.keyboard.press('Space');await a.waitForTimeout(100);await a.keyboard.up('s');
    const timing=await a.evaluate(()=>window.motionSample);
    assert(timing.KeyS<100&&timing.Space<100,JSON.stringify(timing));console.log('First visible feedback (ms):',timing);
    await a.waitForTimeout(900);assert.equal(await a.evaluate(()=>window.groundProbe().defeated),0);
   }finally{unhold();}
   // A movement receipt can arrive before the ordered swing receipt. Wait for
   // the actual strike, not a revision that might belong to the first W step.
   const strikeDeadline=Date.now()+8000;
   while(!log.some(l=>l[3]&&typeof l[2]==='number')&&Date.now()<strikeDeadline)await a.waitForTimeout(25);
   const strikeRevision=log.find(l=>l[3]&&typeof l[2]==='number')?.[2];
   assert.ok(strikeRevision,'ordered strike must reach the server');
   await a.waitForFunction(revision=>window.groundProbe().revision>=revision,strikeRevision,{timeout:8000});
   assert.equal(log.filter(l=>l[3]&&typeof l[2]==='number').length,1);
   assert.equal(log.filter(l=>l[1]==='attack').length,0);
   const receipt=writes.find(v=>v.strikeReceipt).strikeReceipt,id=receipt.command.strike;
   const hp=row=>row.snapshot.island.world.objects.find(o=>o.id===id)?.hp??0;
   const before=g.objects.find(o=>o.id===id).hp;
   assert.equal(hp(await io(sid[0]).load()),before-1);
   if(process.argv.includes('--hurt-feedback')){
    const kind=g.objects.find(o=>o.id===id).kind||'default';
    await a.waitForFunction(cue=>window.confirmedSounds()[cue]===1,'creature:'+kind+':hurt',{timeout:5000});
    assert.ok(Object.entries(await a.evaluate(()=>window.confirmedSounds())).some(([k,n])=>k.startsWith('weapon:')&&k.includes(':hit')&&n===1));
    console.log('PASS confirmed weapon impact and species hurt sample started in the browser.');
   }
   const again=await executeWorld(io(sid[0]),receipt);assert(again.replayed);
   assert.equal(hp(await io(sid[0]).load()),before-1);
   assert.deepEqual(errors,[]);console.log('PASS delayed movement: combined path and hit, exactly one HP lost even after replay.');break actionChecks;
  }
  if(process.argv.includes('--frame-sample')){
   const sample=a.evaluate(()=>new Promise(resolve=>{const frames=[];let start,prev;function measure(t){if(start==null)start=t;if(prev!=null)frames.push(t-prev);prev=t;if(t-start<2500)return requestAnimationFrame(measure);frames.sort((a,b)=>a-b);resolve({frames:frames.length,median:frames[frames.length>>1],p95:frames[Math.floor(frames.length*.95)],worst:frames.at(-1)});}requestAnimationFrame(measure);}));
   console.log('Interactive frame spacing (ms)',await sample);
  }
  if(process.argv.includes('--queued-combat')){
   hold('steer_path');
   try{
    const request=a.waitForRequest(r=>r.method()==='POST'&&r.postDataJSON()?.command?.kind==='steer_path');
    await a.keyboard.down('w');await a.keyboard.up('w');await request;
    await a.keyboard.press('Space');
    await a.waitForFunction(()=>window.groundProbe().hitPreview&&window.groundProbe().swing>0&&window.groundProbe().defeated===0,null,{timeout:2000});
    assert.equal(log.filter(l=>l[1]==='attack').length,0);
    await a.keyboard.press('s');
   }finally{unhold();}
   await a.waitForFunction(()=>window.groundProbe().defeated===1);
   const commits=log.filter(l=>typeof l[2]==='number').map(l=>l[1]);
   assert.equal(commits.filter(k=>k==='attack').length,1);
   assert.equal(commits.slice(commits.indexOf('steer_path')+1)[0],'attack');
   assert.deepEqual(errors,[]);console.log('PASS: attack feedback before the movement reply; one confirmed attack before later steps.');break actionChecks;
  }
  hold('attack');
  try{const pendingAttack=a.waitForRequest(r=>r.method()==='POST'&&r.postDataJSON()?.command?.kind==='attack');await a.keyboard.press('Space');const attackBase=(await pendingAttack).postDataJSON().revision;await a.waitForFunction(revision=>window.groundProbe().swing>0&&window.groundProbe().hitPreview&&window.groundProbe().revision===revision&&window.groundProbe().defeated===0,attackBase);
   await a.waitForFunction(()=>Number(document.querySelector('#island-music-toggle')?.dataset.musicVolume)>0,null,{timeout:4000});
   await a.keyboard.down('w');await a.waitForFunction(p=>Math.hypot(window.groundProbe().x-p.x,window.groundProbe().y-p.y)>.04,pickStart(),{timeout:1500});await a.keyboard.up('w');
  }finally{unhold();}
  function pickStart(){return {x:spot.x,y:spot.y};}
  await a.waitForFunction(()=>window.groundProbe().revision>=3);await a.waitForTimeout(400);
  const loaded=await io(sid[0]).load();assert.equal(loaded.snapshot.island.world.defeated,1);
  const music=a.locator('#island-music-toggle');await a.locator('.audio-drawer summary').click();await music.click();
  await a.locator('#world').focus();await a.keyboard.press('Shift');assert.equal(await music.innerText(),'Music: off');assert.equal(await music.getAttribute('data-music-volume'),'0.0000');
  await a.locator('.audio-drawer summary').click();
  assert.deepEqual(errors,[]);assert.deepEqual(net,[]);console.log('PASS pending enemy health before receipt, confirmed kill, first combat gesture starts music, muted stays silent.');
  if(process.argv.includes('--combat-audio-only'))break actionChecks;
  const w=unpackWorld(loaded.snapshot),good=[];
  for(let radius=1;radius<=8&&good.length<2;radius++)for(let y=spot.y-radius;y<=spot.y+radius;y++)for(let x=spot.x-radius;x<=spot.x+radius;x++){
   if(Math.max(Math.abs(x-spot.x),Math.abs(y-spot.y))!==radius||!applyWorldIntent(w,{kind:'build',piece:'floor',turn:0,x,y},loaded.nowMs).ok)continue;
   if(await a.evaluate(g=>{const p=window.groundPoint(g);return document.elementFromPoint(p.x,p.y)?.id==='world';},{x,y}))good.push({x,y});
  }
  assert.ok(good.length>=2);await a.locator('#build').click();const ver=await a.evaluate(()=>window.groundProbe().revision);hold('build');
  try{for(const g of [good[0],good[0],good[1]]){const p=await a.evaluate(q=>window.groundPoint(q),g);await a.mouse.click(p.x,p.y);}
   await a.waitForFunction(v=>window.groundProbe().pending===2&&window.groundProbe().built===0&&window.groundProbe().revision===v,ver);
  }finally{unhold();}
  await a.waitForFunction(()=>window.groundProbe().pending===0&&window.groundProbe().built===2);
  assert.equal(log.filter(l=>l[1]==='build'&&typeof l[2]==='number').length,2);
  await a.locator('#explore').click();await a.locator('#world').focus();await a.evaluate(()=>window.emptyCombatArea());const priorHits=log.filter(l=>l[1]==='attack').length;
  await a.keyboard.press('Space');await a.waitForFunction(()=>window.groundProbe().swing>0);assert.equal(log.filter(l=>l[1]==='attack').length,priorHits,'an empty swing cannot deal damage');
  assert.deepEqual(errors,[]);console.log('PASS delayed combat and building: swing and moving while attack awaits confirmation; two queued previews, duplicate tile ignored, exactly two commits.');
 }}else if(latencyQA){
  const from=await a.evaluate(()=>window.groundProbe()),goal=await a.evaluate(()=>window.groundGoal());
  const point=await a.evaluate(g=>window.groundPoint(g),goal);
  let release;holdGround=new Promise(resolve=>{release=resolve;});
  try{
   await a.mouse.click(point.x,point.y);
   await a.waitForFunction(p=>{const v=window.groundProbe();return Math.hypot(v.x-p.x,v.y-p.y)>1.05&&v.revision===p.revision;},from,{timeout:4500});
   assert.equal(await a.locator('.world-command-bar output').count(),0);
  }finally{release();holdGround=null;}
  const arrived=g=>{const v=window.groundProbe();return Math.hypot(v.x-g.x,v.y-g.y)<.01;};
  await a.waitForFunction(arrived,goal,{timeout:10000});
  await a.waitForTimeout(1300);
  const row=await io(sid[0]).load(),hero=row.snapshot.island.world.hero;
  assert.equal(hero.x,goal.x);assert.equal(hero.y,goal.y);assert(log.filter(l=>l[1]==='walk_path'&&typeof l[2]==='number').length<5);
  lose=true;const back=await a.evaluate(()=>window.groundPoint(window.groundGoal()));await a.mouse.click(back.x,back.y);
  const notice=a.locator('.world-connection-notice');await notice.waitFor();
  const committed=await io(sid[0]).load();await notice.waitFor({state:'hidden'});
  await a.waitForFunction(v=>window.groundProbe().revision===v,committed.revision);
  assert.equal((await io(sid[0]).load()).revision,committed.revision,'lost reply must not replay movement twice');
  assert.deepEqual(errors,[]);console.log('PASS delayed reply: moved multiple tiles before acknowledgement; batched click path arrived; dropped reply recovered without a duplicate commit.');
 }else if(touchQA){
  const cdp=await a.context().newCDPSession(a),stick=a.locator('.pilot-stick'),hit=a.locator('.pilot-hit');
  async function touch(type,points){await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});}
async function coords(el,id,dx=0,dy=0){await el.waitFor({state:'visible'});const b=await el.boundingBox();const p={id,x:b.x+b.width/2+dx,y:b.y+b.height/2+dy};const obstruction=await el.evaluate((node,p)=>{const top=document.elementFromPoint(p.x,p.y);return node.contains(top)?null:[node.className,p,top?.outerHTML.slice(0,180),innerWidth,innerHeight];},p);assert.equal(obstruction,null,JSON.stringify(obstruction));return p;}
  async function checkpoint(edit){
   await a.goto('about:blank');const row=await io(sid[0]).load();const w=edit(unpackWorld(row.snapshot));
   await db.query('update private.world_checkpoint set snapshot=$2 where user_id=$1',[uid,JSON.stringify(packWorld(w))]);
   await a.goto(origin+'/island/');await a.waitForSelector('#world[data-entry-state="ready"]',{timeout:45000});await stick.waitFor();
  }
  const accepted=kind=>log.filter(e=>e[1]===kind&&typeof e[2]==='number').length;
  if(process.argv.includes('--ipad-pocket')){
   await a.setViewportSize({width:1376,height:1032});
   const islandMenu=a.locator('.island-pocket-menu');
   await islandMenu.waitFor();
   assert.ok((await a.locator('#world').boundingBox()).height>=1000);
   assert.equal(await a.locator('.game-sidebar').isVisible(),false);
   assert.equal(await a.locator('#attack').isVisible(),false);
   assert.equal(await a.locator('a').filter({hasText:'Play Phrase Adventure · 情境片語'}).count(),0);
   assert.equal(await a.locator('.practice-mode-switch').evaluate(el=>el.hidden),true);
   await coords(stick,1);await coords(hit,2);
   await islandMenu.tap();await a.locator('.game-sidebar').waitFor();await islandMenu.tap();await stick.waitFor();
   await checkpoint(w=>{w.state.hero={x:cave.x,y:cave.y};return applyWorldIntent(w,{kind:'cave_enter',id:cave.id},Math.max(w.last,Date.now())).next;});
   async function verifyPocket(overlay,exit){
    const map=overlay.locator('canvas'),menu=overlay.getByRole('button',{name:'Menu',exact:true});
    await menu.waitFor();await coords(stick,1);await coords(hit,2);
    const rect=await map.boundingBox();
    assert.ok(rect.height>=1000);assert.equal(await overlay.locator(exit).isVisible(),false);
    await menu.tap();await overlay.locator(exit).waitFor();await stick.waitFor({state:'hidden'});
    assert.deepEqual(await map.boundingBox(),rect,'opening Menu must not move the map');
    await overlay.getByRole('button',{name:'Close',exact:true}).tap();await stick.waitFor();
    assert.deepEqual(await map.boundingBox(),rect);
   }
   await verifyPocket(a.locator('.cave-overlay:not([hidden])'),'.cave-leave');
   await checkpoint(w=>{w.cave=null;const task=taskDefinition('mist-trail');w.state.hero={x:task.x,y:task.y};const result=applyWorldIntent(w,{kind:'realm_enter',id:'mist-trail'},Math.max(w.last,Date.now()));assert.ok(result.ok,result.reason);return result.next;});
   const realm=a.locator('.realm-overlay:not([hidden])');
   await verifyPocket(realm,'[data-exit]');
   assert.equal(await realm.locator('.touch-realm-attack').isVisible(),false);
   assert.equal(await realm.locator('[data-action]').isVisible(),true);
   await a.setViewportSize({width:1032,height:1376});
   await a.waitForFunction(()=>{const b=document.querySelector('.pilot-hit')?.getBoundingClientRect();return b?.width>0&&b.right<=innerWidth;});
   await coords(stick,1);await coords(hit,2);
   assert.ok((await realm.locator('canvas').boundingBox()).height>=1300);
   assert.deepEqual(errors,[]);assert.deepEqual(net,[]);
   console.log('PASS 13-inch iPad portrait/landscape: clear island, cave and realm controls; task action stays available.');
  }else{
  await hit.tap();
  // Idle world ticks also advance the revision; wait for the actual strike.
  const strikeDeadline=Date.now()+5000;while(!accepted('attack')&&Date.now()<strikeDeadline)await a.waitForTimeout(25);
  assert.equal(accepted('attack'),1);
  const dir=[[1,0],[0,-1],[-1,0],[0,1]].find(([x,y])=>!blocked(g,spot.x+x,spot.y+y));
  const pt=await coords(stick,1,(dir[0]-dir[1])*22,(dir[0]+dir[1])*22);
  await touch('touchStart',[pt]);await a.waitForTimeout(600);await touch('touchEnd',[]);await a.waitForTimeout(650);
  const steps=accepted('steer_path');assert(steps>0);await a.waitForTimeout(700);assert.equal(accepted('steer_path'),steps,'released stick must stop');
  await a.setViewportSize({width:390,height:844});await a.waitForTimeout(250);await coords(hit,2);
  const edge=await coords(stick,1,22,0);await touch('touchStart',[edge]);await touch('touchMove',[{...edge,x:edge.x+95}]);
  await a.waitForTimeout(240);assert.equal(await stick.evaluate(n=>n.hasPointerCapture(1)||n.firstElementChild.style.transform!==''),true,'keep steering beyond stick rim');
  await touch('touchMove',[{...edge,x:edge.x-85,y:edge.y-55}]);await a.waitForTimeout(240);
  assert.match(await stick.evaluate(n=>n.firstElementChild.style.transform),/translate\(-/,'turn without lifting');
  await touch('touchEnd',[]);await a.waitForTimeout(200);assert.equal(await stick.evaluate(n=>n.firstElementChild.style.transform),'');
  const pocket=a.getByRole('button',{name:'Menu',exact:true});await pocket.tap();await a.getByRole('button',{name:'Back to island',exact:true}).tap();
  assert.equal(await a.locator('.quest-stage-guide').isVisible(),false);assert.equal(await a.locator('#attack').isVisible(),false);
  await a.setViewportSize({width:820,height:1180});
  await checkpoint(w=>{w.state.hero={x:cave.x,y:cave.y};return applyWorldIntent(w,{kind:'cave_enter',id:cave.id},Math.max(w.last,Date.now())).next;});
  await a.locator('.cave-overlay:not([hidden]) .pilot-stick').waitFor();
  const cp=await coords(stick,1,20,19),ap=await coords(hit,2);await touch('touchStart',[cp]);await a.waitForTimeout(600);
  await touch('touchStart',[cp,ap]);await touch('touchEnd',[cp]);await a.waitForTimeout(450);await touch('touchEnd',[]);await a.waitForTimeout(1250);
  assert(accepted('cave_input')>0);assert.equal(log.filter(e=>e[1]==='cave_attack').length,1,'one tap, one attack request');
  await checkpoint(w=>{w.cave=null;for(let y=0;y<WORLD_HEIGHT;y++)for(let x=0;x<WORLD_WIDTH;x++)if(atFlightEdge({x,y})&&!blocked(w.state,x,y)){w.state.hero={x,y};return applyWorldIntent(w,{kind:'takeoff'},Math.max(w.last,Date.now())).next;}throw Error('no shore');});
  const fp=await coords(stick,1,22,-17);await touch('touchStart',[fp]);await a.waitForTimeout(700);await touch('touchCancel',[]);await a.waitForTimeout(800);
  assert(accepted('flight_input')>0);assert.deepEqual((await io(sid[0]).load()).snapshot.flight.input,{x:0,y:0});await hit.tap();await a.waitForTimeout(1100);assert.equal(log.filter(e=>e[1]==='sky_attack').length,1);
  assert.deepEqual(errors,[]);assert.deepEqual(net,[]);console.log('PASS touch: phone island attack and movement, tablet cave two fingers, flight movement and attack, release and cancel, no external requests.');
  }
 }else{
 assert.equal(await a.locator('.world-command-bar output').count(),0);assert.equal(await a.getByRole('button',{name:'Reconnect',exact:true}).isVisible(),false);
 const rev=(p,n)=>p.waitForFunction(v=>+document.querySelector('#world')?.dataset.cloudRevision>=v,n,{timeout:12000});
 const wood=p=>p.locator('#wood').innerText();assert.equal(await wood(a),'24');
 await a.locator('#world').focus();await a.keyboard.press('e');await rev(a,2);assert.equal(await wood(a),'26');await new Promise(r=>setTimeout(r,820));
 await a.keyboard.press('Space');await rev(a,3);const killed=await io(sid[0]).load();assert.equal(killed.snapshot.island.world.defeated,1);
 await a.locator('#build').click();const neighborhood=Array.from({length:49},(_,i)=>({x:spot.x+i%7-3,y:spot.y+Math.floor(i/7)-3}));const good=neighborhood.find(p=>applyWorldIntent(unpackWorld(killed.snapshot),{kind:'build',piece:'floor',turn:0,...p},killed.nowMs).ok);assert.ok(good);
 const box=await a.locator('#world').boundingBox(),zoom=box.width<600?.82:1;
 lose=true;await a.mouse.click(box.x+box.width*.5+((good.x-spot.x)-(good.y-spot.y))*35*zoom,box.y+box.height*.57+((good.x-spot.x)+(good.y-spot.y))*18*zoom);
 await rev(a,4);assert.equal(await a.locator('.world-connection-notice').isVisible(),false);
 assert.equal(await wood(a),'28');assert.equal((await io(sid[0]).load()).snapshot.island.world.built,1);
 await db.query("insert into auth.sessions values($1,$2,now()+interval '2 seconds')",[sid[1],uid]);current=1;
 const b=await open('B');await rev(b,4);assert.equal(await wood(b),'28');
 const denied=await io(sid[0]).commit(randomUUID(),4,1,{kind:'step',x:1,y:0},null);assert.equal(denied.error,'access_required');
 await b.reload();await b.waitForSelector('#world[data-entry-state="ready"]',{timeout:45000});assert.equal(await wood(b),'28');
 assert.equal(await b.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes('private-preview')||k.includes('slot-1')).length),0);
 await b.getByRole('button',{name:'Enter '+cave.name,exact:true}).click();await b.locator('.cave-overlay:not([hidden]) canvas').waitFor({state:'visible'});
 const caveAt=async()=>{const row=await io(sid[1]).load();assert.equal(row.snapshot.cave.id,cave.id);return row.snapshot.cave.run;};const entered=await caveAt();
 await b.keyboard.down('ArrowDown');await b.waitForTimeout(1350);await b.keyboard.up('ArrowDown');await b.waitForTimeout(550);
 const moved=await caveAt();assert.ok(Math.hypot(moved.hero.x-entered.hero.x,moved.hero.y-entered.hero.y)>.02,'accepted movement in cave');
 await b.reload();await b.waitForSelector('#world[data-entry-state="ready"]',{timeout:45000});await b.locator('.cave-overlay:not([hidden]) canvas').waitFor();
 const restored=await caveAt();assert.ok(Math.hypot(restored.hero.x-moved.hero.x,restored.hero.y-moved.hero.y)<.1,'cave position restored');
 await b.locator('.cave-overlay:not([hidden]) .cave-attack').click();await b.waitForTimeout(700);assert.ok(log.some(x=>x[1]==='cave_attack'&&typeof x[2]==='number'));
 // Move only the synthetic fixture beside the friend, then use the real rescue controls.
 await b.goto('about:blank');const rescueRow=await io(sid[1]).load();const rescueState=unpackWorld(rescueRow.snapshot);Object.assign(rescueState.cave.run.hero,rescueState.cave.run.layout.friend);rescueState.cave.input=null;rescueState.cave.run.path=[];rescueState.cave.run.target=null;
 await db.query('update private.world_checkpoint set snapshot=$2 where user_id=$1',[uid,JSON.stringify(packWorld(rescueState))]);
 await b.goto(origin+'/island/');await b.getByRole('button',{name:'Help Glowtail',exact:true}).click();
 const rescueDialog=b.locator('dialog.cloud-rescue-question');await rescueDialog.getByRole('button',{name:'Put the lantern away.'}).click();
 await rescueDialog.getByText('Glowtail needs light to see the path.').waitFor();await rescueDialog.getByRole('button',{name:'Here is a lantern.'}).click();await rescueDialog.getByText('Glowtail is safe!',{exact:false}).waitFor();
 assert.deepEqual((await db.query('select state from private.online_slots where user_id=$1',[uid])).rows[0].state.caveFriends,['spirit:glowtail']);
 await rescueDialog.getByRole('button',{name:'Back to cave'}).click();
 await b.locator('.cave-overlay:not([hidden]) .cave-leave').click();await b.locator('.cave-overlay:not([hidden])').waitFor({state:'detached'});assert.equal((await io(sid[1]).load()).snapshot.cave,null);
 async function positionFixture(change){
  await b.goto('about:blank');const row=await io(sid[1]).load();const world=change(unpackWorld(row.snapshot));
  await db.query('update private.world_checkpoint set snapshot=$2 where user_id=$1',[uid,JSON.stringify(packWorld(world))]);
  await b.goto(origin+'/island/');await b.waitForSelector('#world[data-entry-state="ready"]',{timeout:45000});
 }
 for(const def of CAVES.filter(c=>['moss-den','crystal-hollow'].includes(c.id))){
  const q=encounters[def.id];
  await positionFixture(w=>{w.state.hero={x:def.x,y:def.y};const next=applyWorldIntent(w,{kind:'cave_enter',id:def.id},w.last).next;Object.assign(next.cave.run.hero,next.cave.run.layout.friend);return next;});
  await b.getByRole('button',{name:'Help '+q.name,exact:true}).click();
  await rescueDialog.getByRole('button',{name:q.choices.find(([k])=>k===q.answer)[1]}).click();
  await rescueDialog.getByText(q.name+' is safe!',{exact:false}).waitFor();
  const sound=b.waitForResponse(r=>new URL(r.url()).pathname===q.audio&&r.ok());await rescueDialog.getByRole('button',{name:'Listen to the phrase'}).click();await sound;
  await rescueDialog.getByRole('button',{name:'Back to cave'}).click();await b.locator('.cave-overlay:not([hidden]) .cave-leave').click();await b.locator('.cave-overlay:not([hidden])').waitFor({state:'detached'});
 }
 const owned=(await db.query('select state from private.online_slots where user_id=$1',[uid])).rows[0].state.caveFriends;assert.equal(new Set(owned).size,3);
 // Real browser buttons, authoritative phrase selections and rewards; only fixture positions are accelerated.
 for(const r of REALMS){
  await positionFixture(w=>{const p=taskDefinition(r.id);w.state.hero={x:p.x,y:p.y};w.cave=null;return w;});
  await b.locator('.world-command-bar').getByRole('button',{name:'Enter '+taskDefinition(r.id).name,exact:true}).click();
  await b.locator('.realm-overlay:not([hidden])').waitFor();assert.equal((await io(sid[1]).load()).snapshot.cave.id,r.id);
  const stand=async(p)=>{const change=w=>{Object.assign(w.cave.run.hero,p);w.cave.input=null;w.cave.run.path=[];w.cave.run.target=null;w.cave.run.enemies=[];return w;};return positionFixture(change);};


  await stand(r.goals[0]);const action=b.locator('.realm-overlay:not([hidden]) [data-action]');
  await action.click();const dialog=b.locator('dialog.realm-phrase-cards[open]');await dialog.waitFor();
  for(let i=0;i<2;i++){const snapshot=(await io(sid[1]).load()).snapshot,q=realmPhrase(snapshot.island.world,r.id);
   if(i===0){await dialog.getByRole('button',{name:q.choices[(q.answer+1)%3],exact:true}).click();await dialog.getByText(q.clue,{exact:true}).waitFor();}
   await dialog.getByRole('button',{name:q.choices[q.answer],exact:true}).click();
   if(!i)await dialog.getByText('That’s right!',{exact:true}).waitFor();
  }
  await dialog.getByText('Your plan is ready!',{exact:true}).waitFor();const sound=b.waitForResponse(res=>res.url().includes('/speech-mini-v1/')&&res.ok());await dialog.getByRole('button',{name:'Listen to the plan'}).click();await sound;await dialog.getByRole('button',{name:'Back to the map'}).click();
  for(let i=0;i<r.goals.length;i++){if(i)await stand(r.goals[i]);await action.click();await b.waitForFunction((n)=>document.querySelector('.realm-overlay:not([hidden]) canvas')?.dataset.realmView&&(()=>{const g=JSON.parse(document.querySelector('.realm-overlay:not([hidden]) canvas').dataset.realmView);return g.step>n||g.phase==='ready';})(),i);}
  await stand({x:3,y:17});await action.click();await b.locator('.realm-overlay:not([hidden])').waitFor({state:'detached'});
  assert.ok((await io(sid[1]).load()).snapshot.island.world.rareGear.owned.includes(r.reward));
 }
 // A child must confirm a blueprint, retain the house on reload, and recover materials after undo.
 const bp={kind:'blueprint',plan:'camp',x:0,y:0,turn:0};
 await positionFixture(w=>{w.state.materials.wood=500;w.state.materials.stone=500;
  for(let y=3;y<32;y++)for(let x=3;x<31;x++){const candidate={...bp,x,y};if(blocked(w.state,x-1,y)||!applyWorldIntent(w,candidate,w.last).ok)continue;
   w.state.hero={x:x-1,y};if(!applyWorldIntent(w,candidate,w.last).ok)continue;Object.assign(bp,{x,y});return w;}throw Error('no clear camp site');});
 await b.locator('.workspace-tabs [aria-controls="panel-build"]').click();
 const camp=b.locator('[data-blueprint="camp"]').first();if(!await camp.isVisible())await b.locator('.building-drawer > summary').click();await camp.click();
 const bb=await b.locator('#world').boundingBox(),bz=bb.width<600?.82:1;
 const buildPreview=b.getByRole('dialog',{name:'Build here?'});
 const tapSite=()=>b.mouse.click(bb.x+bb.width*.5+35*bz,bb.y+bb.height*.57+18*bz);
 await tapSite();await buildPreview.getByRole('button',{name:'No',exact:true}).click();
 await buildPreview.waitFor({state:'hidden'});
 assert.equal((await io(sid[1]).load()).snapshot.island.world.materials.wood,500);
 await tapSite();await buildPreview.getByRole('button',{name:'Yes',exact:true}).click();
 await b.waitForFunction(()=>document.querySelector('#wood').textContent!=='500');
 const builtRow=await io(sid[1]).load();assert.ok(builtRow.snapshot.island.world.tiles.some(([k,t])=>k===bp.x+','+bp.y&&t.garden));
 await b.reload();await b.waitForSelector('#world[data-entry-state="ready"]',{timeout:45000});await b.locator('.workspace-tabs [aria-controls="panel-build"]').click();const undo=b.getByRole('button',{name:/Undo/});await undo.click();
 await b.getByRole('dialog',{name:'Undo your last building change?'}).getByRole('button',{name:'Yes',exact:true}).click();await b.waitForFunction(()=>document.querySelector('#wood').textContent==='500');
 await positionFixture(w=>{for(let y=0;y<WORLD_HEIGHT;y++)for(let x=0;x<WORLD_WIDTH;x++)if(atFlightEdge({x,y})&&!blocked(w.state,x,y)){w.state.hero={x,y};return w;}throw Error('no clear shore');});
 await b.locator('.world-command-bar').getByRole('button',{name:'Ride a flying sword'}).click();await b.locator('.world-command-bar').getByRole('button',{name:'Land on island'}).waitFor();
 assert.equal((await io(sid[1]).load()).snapshot.flight.active,true);
 await b.reload();const landButton=b.locator('.world-command-bar').getByRole('button',{name:'Land on island'});await landButton.waitFor();await b.waitForSelector('#world[data-entry-state="ready"]',{timeout:45000});await landButton.click();
 await b.locator('.world-command-bar').getByRole('button',{name:'Ride a flying sword'}).waitFor();assert.equal((await io(sid[1]).load()).snapshot.flight.active,false);
 assert.deepEqual(errors,[]);assert.deepEqual(net,[]);console.log('PASS: real island renderer, gather, enemy drop, build, lost response/retry, clean second device, stale writer denied, cave entry, cave move, reload in cave, cave attack, three realm phrase missions and treasure claims, three phrase rescues, local voice samples, safe exit, flight, reload in flight, landing.');
 }
 }
}catch(e){console.error('World browser check failed:',e.stack,'page:',errors.slice(0,5),'commands:',log.slice(-8));process.exitCode=1;}
finally{await browser?.close();await liveSocket?.close();server.closeAllConnections();await new Promise(r=>server.listening?server.close(r):r());await db.close();}
