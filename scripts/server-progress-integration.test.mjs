import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readProgressMode} from '../public/cloud-sync/authority.mjs';
import {createOnlineController} from '../src/modules/ServerProgress/controller.mjs';
import {createProgressClient} from '../src/modules/ServerProgress/client.mjs';
import {progressTestModules} from './server-progress-test-loader.mjs';
const uid='11111111-2222-4333-8444-555555555555',id='22222222-3333-4444-8555-666666666666';
const json=v=>JSON.parse(JSON.stringify(v));
const room=()=>({theme:'sunny',outfit:'forest',hat:'none',avatarId:'forest-explorer',unlockedThemeIds:['sunny','night'],unlockedAvatarIds:['forest-explorer','cloud-robes'],unlockedAccessoryIds:['leaf-headband'],unlockedDecorationIds:['wooden-train'],accessories:{head:'leaf-headband',hand:null,back:null,aura:null,shoes:null},decorations:Array(14).fill('none'),decorationLayouts:{},companionId:null});

test('authority mode is verified before legacy initialization, errors never become local mode',async()=>{
 const calls=[];const request=data=>async(url,options)=>{calls.push([url,options]);return Response.json(data);};
 assert.equal(await readProgressMode(uid,request({accountId:uid,data:{enabled:true}})),'online');
 assert.equal(await readProgressMode(uid,request({accountId:uid,data:{enabled:false}})),'legacy');
 assert.equal(await readProgressMode(uid,request({accountId:uid,data:{enabled:false,preserveLegacy:true}})),'preserved');
 await assert.rejects(()=>readProgressMode(uid,request({accountId:uid,data:{enabled:true,preserveLegacy:true}})));
 for(const data of [{},{accountId:id,data:{enabled:false}},{accountId:uid,data:{}},{accountId:uid,data:{enabled:0}}])await assert.rejects(()=>readProgressMode(uid,request(data)));
 await assert.rejects(()=>readProgressMode(uid,async()=>{throw Error('offline');}));
 await assert.rejects(()=>readProgressMode(uid,async()=>Response.json({data:{enabled:false}},{status:503})));
 for(const [url,options]of calls){assert.equal(url,'/api/game-progress?slot=1');assert.equal(options.credentials,'same-origin');assert.equal(options.redirect,'error');assert.equal(options.cache,'no-store');}
});
test('room callbacks produce only validated intentions, including theme layouts and moving furniture',()=>{
 const {room:{roomCommand},catalog}=progressTestModules(),before=room();
 assert.deepEqual(json(roomCommand(before,{...before,avatarId:'cloud-robes'})),{type:'equip',kind:'avatar',itemId:'cloud-robes'});
 assert.deepEqual(json(roomCommand(before,{...before,accessories:{...before.accessories,head:null}})),{type:'equip',kind:'accessory',itemId:null,attachment:'head'});
 assert.deepEqual(json(roomCommand({...before,accessories:{...before.accessories,hand:'spirit-sword'}},{...before,accessories:{head:null,hand:null,back:null,aura:null}})),{type:'clear_accessories'});
 assert.deepEqual(json(roomCommand(before,{...before,companionId:'guest:cloud-fox'})),{type:'companion',itemId:'guest:cloud-fox'});
 const background=catalog.ROOM_BACKGROUNDS.find(r=>r.id!=='sunny');before.unlockedThemeIds.push(background.id);
 assert.deepEqual(json(roomCommand(before,catalog.switchRoomTheme(before,background.id))),{type:'equip',kind:'background',itemId:background.id});
 const placed=catalog.placeDecoration(before,'wooden-train',11),moved=catalog.placeDecoration(placed,'wooden-train',12);
 assert.deepEqual(json(roomCommand(before,placed)),{type:'place',itemId:'wooden-train',placement:11});
 assert.deepEqual(json(roomCommand(placed,moved)),{type:'place',itemId:'wooden-train',placement:12});
 assert.equal(roomCommand(before,{...before,heroGender:'girl'}),null);
 for(const requested of [{...before,unlockedAvatarIds:['forged']},{...before,avatarId:'cloud-robes',unlockedAccessoryIds:['forged']},{...before,decorations:Array(14).fill('wooden-train')},{...before,theme:'not-a-room'}])assert.throws(()=>roomCommand(before,requested));
});
test('server projection never reads local progress and rejects damaged balances, inventory and layouts',()=>{
 const {projection:{projectProgress}}=progressTestModules();
 const value={initialized:true,revision:2,savedAt:null,state:{room:room(),missions:{inventory:{'Poké Coin':17}},player:{version:1,name:'Cloud Tester',gender:'girl'},learner:{privateTranscript:'NEVER_PROJECT'},phraseAdventure:{version:1,questions:{}}}};
 const result=projectProgress(value);assert.equal(result.coins,17);assert.equal(result.player.gender,'girl');assert.doesNotMatch(JSON.stringify(result),/NEVER_PROJECT|learner/);
 result.room.decorations[0]='local-edit';assert.equal(value.state.room.decorations[0],'none');
 for(const change of [v=>{v.state.room=null;},v=>{v.state.missions.inventory['Poké Coin']=NaN;},v=>{v.state.room.decorations=[];},v=>{v.state.room.decorationLayouts={sunny:['bad']};},v=>{v.state.player={name:'<script>',gender:'boy'};}]){const v=structuredClone(value);change(v);assert.throws(()=>projectProgress(v));}
});
function controllerFixture(){
 let notify,pending=null,revision=1,coins=20,delay=null,offline=false,reads=0,serial=0;
 const states=[],writes=[],receipts=new Map();
 const clientIO={accountId:uid,slot:1,uuid:()=>`70000000-0000-4000-8000-${String(++serial).padStart(12,'0')}`,lock:async fn=>fn(),readPending:()=>pending,writePending:row=>{pending=row;},clearPending:()=>{pending=null;},
 read:async()=>{reads++;if(offline)throw Error('offline');return{accountId:uid,data:{enabled:true,initialized:true,revision,state:{coins}}};},
 send:async row=>{writes.push(row);if(delay)await delay;if(offline)throw Error('offline');if(!receipts.has(row.requestId)){coins-=3;revision++;receipts.set(row.requestId,true);}return{accountId:uid,data:{ok:true,revision,state:{coins}}};}};
 const controller=createOnlineController({guard(){},makeClient:callbacks=>createProgressClient({...clientIO,...callbacks}),watchSession:fn=>{notify=fn;return{destroy(){}};},onState:s=>states.push(s)});
 return {controller,states,writes,notify:s=>notify(s),offline:v=>{offline=v;},delay:v=>{delay=v;},get reads(){return reads;},get pending(){return pending;}};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('ordinary focus return rechecks the server without remounting an unchanged room or question',async()=>{
 const f=controllerFixture();f.notify('allowed');await tick();const epoch=f.states.at(-1).readEpoch;
 f.notify('suspended');f.notify('checking');await assert.rejects(()=>f.controller.submit({type:'purchase'}));
 f.notify('allowed');await tick();assert.equal(f.states.at(-1).status,'ready');assert.equal(f.states.at(-1).readEpoch,epoch);assert.equal(f.reads,2);
 f.notify('different-user');f.notify('allowed');await tick();assert.equal(f.states.at(-1).readEpoch,epoch+1);f.controller.destroy();
});
test('online session blocks before verification and never announces a pending command as saved',async()=>{
 const f=controllerFixture();await assert.rejects(()=>f.controller.submit({type:'purchase'}));assert.equal(f.reads,0);
 f.notify('allowed');await tick();assert.equal(f.states.at(-1).status,'ready');assert.equal(f.states.at(-1).readEpoch,1);
 let resolve;f.delay(new Promise(done=>{resolve=done;}));const write=f.controller.submit({type:'purchase'});await tick();
 assert.equal(f.states.at(-1).status,'saving');assert.equal(f.states.at(-1).snapshot.state.coins,20);await assert.rejects(()=>f.controller.submit({type:'purchase'}));
 resolve();await write;assert.equal(f.states.at(-1).snapshot.state.coins,17);assert.equal(f.states.at(-1).readEpoch,1);f.controller.destroy();
});
test('auth changes during a purchase hide state and keep the pending receipt for a verified return',async()=>{
 const f=controllerFixture();f.notify('allowed');await tick();let resolve;f.delay(new Promise(done=>{resolve=done;}));
 const write=f.controller.submit({type:'purchase'});await tick();f.notify('different-user');resolve();await assert.rejects(write);
 assert.equal(f.states.at(-1).status,'session');assert.equal(f.states.at(-1).snapshot.state.coins,20);assert.ok(f.pending);
 await assert.rejects(()=>f.controller.refresh());f.notify('allowed');await tick();assert.equal(f.states.at(-1).snapshot.state.coins,17);assert.equal(f.pending,null);assert.equal(f.writes[0].requestId,f.writes[1].requestId);f.controller.destroy();
});
test('offline checks remain blocked, a recovered read remounts story state, destroyed views cannot revive',async()=>{
 const f=controllerFixture();f.offline(true);f.notify('allowed');await tick();assert.equal(f.states.at(-1).status,'error');assert.equal(f.states.at(-1).snapshot,null);
 f.offline(false);await f.controller.refresh();const epoch=f.states.at(-1).readEpoch;await f.controller.refresh();assert.equal(f.states.at(-1).readEpoch,epoch+1);
 const count=f.states.length;f.controller.destroy();f.notify('allowed');await assert.rejects(()=>f.controller.refresh());assert.equal(f.states.length,count);
});
test('real entrances isolate online mode from legacy save effects and reject unported island paths',()=>{
 const read=file=>fs.readFileSync(new URL('../'+file,import.meta.url),'utf8');
 const entry=read('src/modules/Adventure/OriginalAdventure.tsx'),view=read('src/modules/ServerProgress/OnlineAdventure.tsx'),boundary=read('src/modules/ServerProgress/ProgressModeBoundary.tsx');
 assert.ok(entry.indexOf('accountId?<OnlineAdventure')<entry.indexOf('function LocalAdventure'));
 assert.doesNotMatch(view,/\b(?:persistSave|loadSave|mergeAdventureCredit|awardCoins)\s*\(/);
 assert.match(view,/onAnswer=\{async\(questionId,answerId\)=>/);assert.match(view,/type:'phrase_answer',questionId,answerId/);
 assert.match(boundary,/mode==='legacy'.*CloudSyncBoundary/);assert.match(boundary,/pathname==='\/play'\|\|pathname==='\/room'/);
 const island=read('public/cloud-sync/browser.mjs');assert.match(island,/await verifyLegacyAuthority\(\)/);assert.match(island,/mode==='online'.*online_authority/);
 assert.ok(island.indexOf('await verifyLegacyAuthority();',island.indexOf('async function start()'))<island.indexOf('local = await openSyncLocal'));
});
