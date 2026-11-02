import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createSpeakingAccess} from '../outputs/sky-island-preview/rig/speakingAccessUI.mjs';
import {questEntries} from '../outputs/sky-island-preview/rig/questDirectory.mjs';
const origin='https://game.example',reply=value=>({ok:true,url:origin+'/parents/speaking-access',json:async()=>value});
test('island capability starts closed and uses only a fresh same-origin boolean endpoint',async()=>{
 const calls=[],states=[];let clock=100;
 const access=createSpeakingAccess({origin,read:async(url,options)=>{calls.push([url,options]);return reply({allowed:true});},changed:value=>states.push(value),now:()=>clock});
 assert.equal(access.current(),false);assert.equal(await access.refresh(),true);assert.equal(access.current(),true);
 assert.equal(calls[0][0],origin+'/parents/speaking-access');assert.equal(calls[0][1].credentials,'same-origin');assert.equal(calls[0][1].cache,'no-store');assert.equal(calls[0][1].redirect,'error');
 clock+=30000;assert.equal(access.current(),false);access.invalidate();assert.equal(states.at(-1),false);
});
test('malformed responses, redirect, provider error and a bounded timeout cannot expose oral UI',async()=>{
 for(const value of [{allowed:false},{allowed:'true'},{allowed:true,userId:'private'},[true],null])assert.equal(await createSpeakingAccess({origin,read:async()=>reply(value)}).refresh(),false);
 for(const read of [async()=>({...reply({allowed:true}),redirected:true}),async()=>({...reply({allowed:true}),url:'https://wrong.example/parents/speaking-access'}),async()=>{throw Error('offline');},()=>new Promise(()=>{})])assert.equal(await createSpeakingAccess({origin,read,timeout:5}).refresh(),false);
});
test('revocation, hidden state and late responses cannot restore island controls',async()=>{
 let deliver,hidden=false;const access=createSpeakingAccess({origin,paused:()=>hidden,read:()=>new Promise(resolve=>{deliver=resolve;})});
 const pending=access.refresh();await Promise.resolve();access.invalidate();deliver(reply({allowed:true}));assert.equal(await pending,false);assert.equal(access.current(),false);
 hidden=true;assert.equal(await access.refresh(),false);
});
test('ordinary island task board offers combat adventures but never an oral prerequisite or fake completion',()=>{
 const state={backpack:{spirits:[]}},before=JSON.stringify(state),ordinary=questEntries(state,{speaking:false});
 assert.ok(ordinary.length>0);assert.ok(ordinary.some(row=>row.id==='snow-island'));assert.ok(ordinary.every(row=>row.id==='snow-island'||row.kind==='cave'&&row.reward?.type==='materials'));
 assert.ok(questEntries(state).length>ordinary.length);assert.equal(JSON.stringify(state),before);
});
test('real game mounts wire entitlement into every oral UI while keeping combat and world saves separate',()=>{
 const game=fs.readFileSync(new URL('../outputs/sky-island-preview/game.mjs',import.meta.url),'utf8');
 for(const name of ['mountCaveAdventure','mountRealms','mountIslandTasks','mountCompanionHelp','mountBuddyRequests','mountGuidedAdventure','mountSpeakingLevel','mountSpeakingInvitation','mountSpeakingCheckpoint','mountStarterIsland','mountQuestBoard'])assert.ok(game.includes(name+'({getSpeakingAllowed:speakingAllowed,'),name);
 for(const file of ['cave-ui.mjs','companion-help.mjs','rig/realmUI.mjs','rig/islandTaskUI.mjs','rig/buddyRequestUI.mjs','rig/guidedAdventureUI.mjs']){
  const source=fs.readFileSync(new URL('../outputs/sky-island-preview/'+file,import.meta.url),'utf8');assert.match(source,/verifySpeakingAllowed/);assert.match(source,/if\(!getSpeakingAllowed\(\)/);
 }
 const cap=fs.readFileSync(new URL('../outputs/sky-island-preview/rig/speakingAccessUI.mjs',import.meta.url),'utf8');assert.doesNotMatch(cap,/localStorage\.(?:getItem|setItem)|indexedDB|\/api\/realtime|getUserMedia/);
});
