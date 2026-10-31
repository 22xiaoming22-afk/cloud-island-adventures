import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {gameUrls,appURL,islandURL,issueBrowserTicket,consumeBrowserTicket} from '../outputs/sky-island-preview/rig/siteRuntime.mjs';
import {prepareSlot,slotKey} from '../outputs/sky-island-preview/rig/slotStorage.mjs';
import {prepareLocalOrigin} from '../outputs/sky-island-preview/rig/localOrigin.mjs';
import {isShopMessage} from '../outputs/sky-island-preview/equipment.mjs';
import {isSyncMessage} from '../outputs/sky-island-preview/rig/shopSync.mjs';
import {helpReceipt} from '../outputs/sky-island-preview/companion-help.mjs';
import {caveReceipt} from '../outputs/sky-island-preview/cave/caveLink.mjs';
import {CAVE_ID,CAVE_SPIRIT} from '../outputs/sky-island-preview/cave/caveContent.mjs';

// Synthetic browser storage only. This file does not open a browser, server,
// microphone, saved profile, network request, or external API.
const root=fileURLToPath(new URL('../outputs/sky-island-preview/',import.meta.url));
const source=relative=>fs.readFileSync(path.join(root,relative),'utf8');
const online='https://cloud.example/island/';
const room=(slot='1')=>({format:'cloudhaven-room-link',version:1,slot,coins:0,updatedAt:'',avatars:[],accessories:[],spirits:[],heroName:'QA Hero'});
function storage(){const values=new Map();return {values,getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value)),removeItem:key=>values.delete(key)};}
function browser(t,href=online){
 const previous=new Map();
 const set=(key,value)=>{if(!previous.has(key))previous.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});};
 const location=new URL(href);set('location',location);set('document',undefined);
 t.after(()=>{for(const[key,descriptor]of previous){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}});
 return {set,location};
}
function fakeIndexedDB(){
 let rows=new Map();
 return {open(){const opening={};queueMicrotask(()=>{opening.result={close(){},transaction(){let draft=new Map(rows),aborted=false;const tx={abort(){aborted=true;queueMicrotask(()=>tx.onabort?.());},objectStore(){return {getAll(){const request={};queueMicrotask(()=>{request.result=structuredClone([...draft.values()]);request.onsuccess?.();queueMicrotask(()=>{if(!aborted){rows=draft;tx.oncomplete?.();}});});return request;},clear(){draft.clear();},put(row){draft.set(row.id,structuredClone(row));}};}};return tx;}};opening.onsuccess?.();});return opening;}};
}
test('HTML entries resolve island-owned files beneath /island/ and retain shared asset roots',()=>{
 for(const entry of ['index.html','starter.html']){
  const text=source(entry);
  for(const match of text.matchAll(/(?:src|href)="([^"]+)"/g)){
   const value=match[1];
   if(/^\/(assets\/|fonts\/|jade-ui\.css)/.test(value))continue;
   assert.ok(value.startsWith('./'),entry+': '+value);
   assert.ok(new URL(value,new URL(entry,online)).pathname.startsWith('/island/'));
  }
  assert.ok(text.includes('href="/fonts/game-fonts.css"'));
  assert.ok(text.includes('href="/jade-ui.css"'));
 }
});
test('island dynamic styles use the shared base in legacy and same-origin modes',()=>{
 const files=['cave-ui.mjs','layout.mjs','rig/beginnerSupport.mjs','rig/bossOutcome.mjs','rig/guidedAdventureUI.mjs','rig/questBoardUI.mjs','rig/realmUI.mjs','rig/snowIslandUI.mjs','rig/speakingInvitationUI.mjs','rig/starterIslandUI.mjs'];
 for(const file of files){const match=source(file).match(/\.href\s*=\s*islandURL\('([^']+\.css)'\)/);assert.ok(match,file);assert.ok(islandURL(match[1],new URL(online)).startsWith('https://cloud.example/island/'));assert.ok(islandURL(match[1],new URL('http://localhost:3002/')).startsWith('http://localhost:3002/'));}
});
test('client runtime no longer embeds loopback navigation or root-owned island entry paths',()=>{
 const check=folder=>{for(const file of fs.readdirSync(folder,{withFileTypes:true})){const absolute=path.join(folder,file.name);if(file.isDirectory())check(absolute);else if(/\.(mjs|html)$/.test(file.name)&&!['server.mjs','room-links.mjs','server-assets.mjs','siteRuntime.mjs'].includes(file.name)){const text=fs.readFileSync(absolute,'utf8');assert.doesNotMatch(text,/https?:\/\/(?:localhost|127\.0\.0\.1):300[02]/,absolute);assert.doesNotMatch(text,/location\.assign\(['"]\/(?:\?|starter\.html)/,absolute);}}};check(root);
});
test('legacy prepareSlot keeps the existing one-use local endpoint and slot key',async t=>{
 const {location}=browser(t,'http://localhost:3002/?slot=1#room-ticket=11111111-1111-4111-8111-111111111111'),memory=storage(),replaced=[];let calls=0;
 const linked=await prepareSlot(memory,location,{replaceState:(_a,_b,url)=>replaced.push(url)},async(url,options)=>{calls++;assert.equal(url,'/room-link/11111111-1111-4111-8111-111111111111');assert.deepEqual(options,{cache:'no-store',credentials:'omit'});return {ok:true,json:async()=>room('2')};});
 assert.equal(calls,1);assert.equal(linked.slot,'2');assert.equal(linked.key,slotKey('2'));assert.equal(linked.backpack.heroName,'QA Hero');assert.equal(memory.getItem('cloudhaven.active-slot'),'2');assert.deepEqual(replaced,['/?slot=2']);
});
test('same-origin room handoff keeps all three slots and Parent Test browser-only and single-use',async t=>{
 const {set}=browser(t);set('indexedDB',fakeIndexedDB());let fetches=0;
 for(const slot of ['1','2','3','test']){
  const ticket=await issueBrowserTicket('room',room(slot)),location=new URL(online+'?keep=1#room-ticket='+ticket),memory=storage();let replaced='';
  const linked=await prepareSlot(memory,location,{replaceState:(_a,_b,url)=>replaced=url},async()=>{fetches++;throw Error('No server handoff allowed');});
  assert.equal(linked.slot,slot);assert.equal(linked.key,slotKey(slot));assert.equal(linked.backpack.heroName,'QA Hero');assert.equal(replaced,'/island/?keep=1&slot='+slot);
  assert.equal(await consumeBrowserTicket('room',ticket),null);
 }
 assert.equal(fetches,0);
});
test('missing browser storage fails closed without a network fallback or slot changes',async t=>{
 const {set}=browser(t);set('indexedDB',undefined);const memory=storage();memory.setItem('cloudhaven.active-slot','2');let fetches=0,replaces=0;
 await assert.rejects(prepareSlot(memory,new URL(online+'#room-ticket=11111111-1111-4111-8111-111111111111'),{replaceState:()=>replaces++},async()=>{fetches++;}),/storage is unavailable/);
 assert.equal(fetches,0);assert.equal(replaces,0);assert.equal(memory.getItem('cloudhaven.active-slot'),'2');
});
test('a rewards ticket is never accepted or consumed as a room ticket',async t=>{
 const {set}=browser(t);set('indexedDB',fakeIndexedDB());const ticket=await issueBrowserTicket('rewards',{slot:'1',receipts:[]});let fetched=false;
 await assert.rejects(prepareSlot(storage(),new URL(online+'#room-ticket='+ticket),{replaceState(){}},async()=>{fetched=true;}),/expired/);
 assert.equal(fetched,false);assert.deepEqual(await consumeBrowserTicket('rewards',ticket),{slot:'1',receipts:[]});
});
test('public local-origin preparation cannot read an old save, fetch, or redirect to localhost',async t=>{
 const {set,location}=browser(t,online+'#island-ticket=11111111-1111-4111-8111-111111111111');
 set('localStorage',{getItem(){assert.fail('No old save read on public mode');}});set('fetch',()=>assert.fail('No migration fetch on public mode'));location.replace=()=>assert.fail('No public redirect');
 assert.equal(await prepareLocalOrigin(),true);
});
test('app-origin message guards preserve source, nonce, slot, place, friend and preview protections',t=>{
 const {set}=browser(t),popup={},other={},nonce='qa-nonce',slot='2';
 const shop={origin:'https://cloud.example',source:popup,data:{type:'cloudhaven-room-link',nonce}};
 assert.equal(isShopMessage(shop,popup,nonce),true);assert.equal(isShopMessage({...shop,origin:'http://localhost:3000'},popup,nonce),false);assert.equal(isShopMessage({...shop,source:other},popup,nonce),false);assert.equal(isShopMessage(shop,popup,'wrong'),false);
 const sync={...shop,data:{type:'cloudhaven-sync',nonce,slot}};assert.equal(isSyncMessage(sync,popup,nonce,slot),true);assert.equal(isSyncMessage(sync,popup,nonce,'1'),false);
 const expected={popup,nonce,slot,place:'bridge',friend:'Stone Cub',preview:false},help={...shop,data:{type:'cloudhaven-help-spoken',nonce,slot,place:'bridge',friend:'Stone Cub'}};
 assert.equal(helpReceipt(help,expected),true);for(const data of [{nonce:'wrong'},{slot:'1'},{place:'cub'},{friend:'Other'}])assert.equal(helpReceipt({...help,data:{...help.data,...data}},expected),false);
 assert.equal(helpReceipt({...help,origin:'https://evil.example'},expected),false);assert.equal(helpReceipt({...help,source:other},expected),false);assert.equal(helpReceipt(help,{...expected,preview:true}),false);
 set('location',new URL('http://localhost:3002/'));assert.equal(helpReceipt({...help,origin:'http://localhost:3000'},expected),true);assert.equal(helpReceipt(help,expected),false);
});
test('cave rescue requires the originating app window, slot, nonce and actual cave spirit',t=>{
 browser(t);const popup={},payload=room('3');payload.spirits=[{...CAVE_SPIRIT,motion:{kind:'walk',columns:1,rows:1,frames:1,idleFrame:0,frameMs:100}}];
 const expected={popup,nonce:'cave-nonce',slot:'3',cave:CAVE_ID},event={origin:'https://cloud.example',source:popup,data:{type:'cloudhaven-cave-rescued',nonce:'cave-nonce',slot:'3',cave:CAVE_ID,payload}};
 assert.equal(caveReceipt(event,expected)?.slot,'3');assert.equal(caveReceipt({...event,origin:'http://localhost:3000'},expected),null);assert.equal(caveReceipt(event,{...expected,slot:'1'}),null);assert.equal(caveReceipt(event,{...expected,preview:true}),null);
});
test('starter keeps same-origin iframe/navigation and gates loopback migration to legacy only',()=>{
 const text=source('rig/starterJourneyUI.mjs');assert.ok(text.includes("if(gameUrls().legacy&&location.hostname!=='localhost')"));assert.ok(text.includes("frame.allow='microphone '+gameUrls().appOrigin"));assert.ok(text.includes("new URL(appURL('/labs/companion-help'))"));assert.ok(text.includes("location.assign(islandURL('/?slot='"));
 assert.equal(gameUrls(new URL(online)).legacy,false);assert.equal(appURL('/labs/companion-help',new URL(online)),'https://cloud.example/labs/companion-help');
});

