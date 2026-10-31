import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
import {gameUrls,appURL,islandURL,isIslandOrigin,isAppOrigin,createTicketBroker,localVoiceAllowed} from '../src/modules/Network/siteRuntime.mjs';
const local={origin:'http://localhost:3000',pathname:'/'};
const online={origin:'https://cloud.example',pathname:'/'};
test('legacy local origins and storage entry addresses stay unchanged',()=>{
 assert.equal(gameUrls(local).legacy,true);assert.equal(islandURL('',local),'http://localhost:3002/');
 assert.equal(appURL('labs/cloudhaven-sync',{origin:'http://127.0.0.1:3002'}),'http://localhost:3000/labs/cloudhaven-sync');
 assert.ok(isIslandOrigin('http://127.0.0.1:3002',local));assert.ok(isIslandOrigin('http://localhost:3002',local));
});
test('HTTPS, QA ports and marked network launcher use one origin',()=>{
 assert.equal(islandURL('starter.html',online),'https://cloud.example/island/starter.html');
 assert.equal(appURL('/labs/cave-rescue',online),'https://cloud.example/labs/cave-rescue');
 assert.equal(gameUrls({origin:'http://localhost:3004'}).legacy,false);
 assert.equal(gameUrls({origin:'http://127.0.0.1:3000'}).legacy,false);
 assert.equal(islandURL('',{origin:'http://127.0.0.1:3000'}),'http://127.0.0.1:3000/island/');
 assert.equal(gameUrls({...local,pathname:'/island/'}).legacy,false);
 assert.equal(gameUrls(local,'same-origin').legacy,false);
 assert.ok(isAppOrigin('https://cloud.example',online));
 for(const origin of ['null','http://localhost:3002','https://cloud.example.evil','https://evil.example'])assert.equal(isIslandOrigin(origin,online),false);
 for(const path of ['https://evil.example','//evil.example','../.env','%2e%2e/.env','a\\b'])assert.throws(()=>islandURL(path,online));
});
function fixture(){let time=0,rows=new Map();const broker=createTicketBroker(async operation=>{const draft=new Map(rows);const result=operation(draft);rows=draft;return result;},()=>time,randomUUID);return {broker,advance:ms=>{time+=ms;},size:()=>rows.size};}
const payload={format:'cloudhaven-room-link',version:1,slot:'1',heroName:'QA Hero',coins:0};
test('browser-only handoff is bounded, expiring and single-use',async()=>{
 const f=fixture(),id=await f.broker.issue('room',payload);
 assert.equal(await f.broker.consume('rewards',id),null);
 assert.deepEqual(await f.broker.consume('room',id),payload);assert.equal(await f.broker.consume('room',id),null);
 const expired=await f.broker.issue('room',payload);f.advance(60000);assert.equal(await f.broker.consume('room',expired),null);
 for(let i=0;i<16;i++)await f.broker.issue('room',payload);
 await assert.rejects(f.broker.issue('room',payload),/Too many/);f.advance(60000);await f.broker.issue('room',payload);assert.equal(f.size(),1);
});
test('bad slots/kinds/oversized payloads fail without storing data',async()=>{
 const f=fixture();for(const bad of [{...payload,slot:'4'},{...payload,version:2},{...payload,heroName:'x'.repeat(500001)}])assert.throws(()=>f.broker.issue('room',bad));
 assert.throws(()=>f.broker.issue('unknown',payload));assert.throws(()=>f.broker.issue('rewards',{slot:'1',receipts:Array(101).fill({})}));
 await assert.rejects(f.broker.consume('room','bad-ticket'));assert.equal(f.size(),0);
});
test('island and typed application share the exact same URL/handoff implementation',()=>{
 assert.equal(fs.readFileSync(new URL('../src/modules/Network/siteRuntime.mjs',import.meta.url),'utf8'),fs.readFileSync(new URL('../outputs/sky-island-preview/rig/siteRuntime.mjs',import.meta.url),'utf8'));
});
test('network and production voice fail closed, even with a forged local origin',()=>{
 assert.equal(localVoiceAllowed({url:'http://localhost:3000/api/realtime',origin:'http://localhost:3000'}),true);
 for(const options of [{url:'https://cloud.example/api/realtime'},{url:'http://localhost:3000/api/realtime',production:true},{url:'http://localhost:3000/api/realtime',networkPreview:true},{url:'http://localhost:3000/api/realtime',origin:'https://evil.example'}])assert.equal(localVoiceAllowed(options),false);
 const route=fs.readFileSync(new URL('../src/app/api/realtime/route.ts',import.meta.url),'utf8');
 assert.ok(route.indexOf('if(!localVoiceAllowed')<route.indexOf('process.env.OPENAI_API_KEY'));
 const hook=fs.readFileSync(new URL('../src/modules/Speaking/useMissionRealtime.ts',import.meta.url),'utf8');
 assert.ok(hook.indexOf("dataset.voiceMode==='disabled'")<hook.indexOf('await requestMicrophoneStream'));
});
