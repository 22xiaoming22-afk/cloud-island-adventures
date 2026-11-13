import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {encounters} from '../outputs/sky-island-preview/rig/encounters.mjs';
import {CAVES} from '../outputs/sky-island-preview/cave/caveContent.mjs';
import {PRISMROOT_BOSS} from '../outputs/sky-island-preview/cave/dungeon.mjs';
import {REALMS} from '../outputs/sky-island-preview/rig/realmState.mjs';
import {SNOW_CREATURES} from '../outputs/sky-island-preview/cave/snowIsland.mjs';
import {creatureKinds} from '../outputs/sky-island-preview/animation.mjs';
import {audioBanks,cueLayers,createCreatureAudio,createSamplePlayer} from '../outputs/sky-island-preview/rig/audioLibrary.mjs';
import {creatureReactionProfiles,renderCreatureReaction} from '../outputs/sky-island-preview/rig/creatureReactionAudio.mjs';

test('every shipped enemy kind has explicit audible hurt/death cues with local assets',()=>{
 const kinds=new Set([...Object.keys(creatureKinds),...Object.keys(encounters),...CAVES.flatMap(c=>c.enemies),PRISMROOT_BOSS.kind,
  ...REALMS.flatMap(r=>r.enemyKinds),...SNOW_CREATURES.map(e=>e.id)]);
 assert.ok(kinds.size>=25);
 for(const kind of kinds){
  assert.ok(Object.hasOwn(creatureReactionProfiles,kind),kind);
  for(const event of ['hurt','death']){
   const [voice]=cueLayers(`creature:${kind}:${event}`);
   for(const file of audioBanks[voice.bank])assert.ok(statSync(new URL('../public/assets/room/cloudhaven-audio/'+file,import.meta.url)).size>512,file);
   const samples=renderCreatureReaction(kind,event,12000);
   assert.ok(samples.some(value=>Math.abs(value)>.15),kind+' fallback');
  }
 }
 for(const [kind,bank] of [['mirage-fox','foxCry'],['runner','foxCry'],['reed-toad','frogCry'],['stone','stone'],['mountain-warden','stone'],['vault-colossus','stone'],['ice-wolf','canineCry'],['stormhorn-guardian','beastCry']]){
  assert.equal(cueLayers(`creature:${kind}:hurt`)[0].bank,bank);
 }
});
test('confirmed ranged damage is audible, heals and reconnect checkpoints do not replay a hit',()=>{
 const cues=[],observe=createCreatureAudio((name,options)=>cues.push({name,gain:options.gain}));
 const actor={id:'fox',type:'slime',kind:'mirage-fox',hp:3,x:8,y:0},state={hero:{x:0,y:0},objects:[actor]};
 observe(state);actor.hp=2;observe(state);observe(state);
 assert.deepEqual(cues,[{name:'creature:mirage-fox:hurt',gain:.48}]);
 actor.hp=3;observe(state);observe.reset();actor.hp=1;observe(state);
 assert.equal(cues.length,1);
 actor.hp=0;observe(state);assert.equal(cues.at(-1).name,'creature:mirage-fox:death');
});

const flush=()=>new Promise(resolve=>setImmediate(resolve));
function audioFixture(fetcher){
 let id=0,now=0,started=0;const timers=new Map(),node=()=>({connect(){},disconnect(){}});
 const ctx={state:'running',currentTime:0,createBufferSource:()=>({...node(),playbackRate:{},start(){started++;}}),
  createGain:()=>({...node(),gain:{}}),decodeAudioData:async()=>({numberOfChannels:1,getChannelData:()=>Float32Array.of(0,.2,.4,.2,0)})};
 const player=createSamplePlayer(ctx,fetcher,node(),{now:()=>now,
  setTimer:(fn,ms)=>{timers.set(++id,{fn,at:now+ms});return id;},clearTimer:key=>timers.delete(key)});
 return {player,ctx,started:()=>started,advance(ms){now+=ms;for(const {fn,at} of timers.values())if(at<=now)fn();}};
}
const response={ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};
test('slow or failed recording plays exactly one local reaction, with no delayed replay',async()=>{
 let release;const f=audioFixture(url=>url.includes('fox-call')?new Promise(r=>{release=r;}):Promise.resolve(response));
 let fallback=0,played=0;const opts={onFallback:()=>fallback++,onPlayed:()=>played++};
 assert.equal(f.player.defer('creature:mirage-fox:hurt',.65,opts),true);
 f.advance(221);assert.equal(fallback,1);release(response);await flush();assert.equal(played,0);
 f.player.defer('creature:mirage-fox:hurt',.65,opts);assert.equal(played,1);
 const missing=audioFixture(async()=>({ok:false}));missing.player.defer('creature:reed-toad:hurt',.65,opts);
 await flush();missing.advance(221);assert.equal(fallback,2);assert.equal(played,1);
});
test('pending sound is discarded when muted/hidden and creature voice has room over ordinary effects',async()=>{
 let release,allowed=true,fallback=0;
 const f=audioFixture(url=>url.includes('fox-call')?new Promise(r=>{release=r;}):Promise.resolve(response));
 f.player.defer('creature:mirage-fox:hurt',.65,{canPlay:()=>allowed,onFallback:()=>fallback++});
 allowed=false;f.player.cancelPending();f.advance(300);release(response);await flush();
 assert.equal(fallback,0);assert.equal(f.started(),0);
 const mixer=audioFixture(async()=>response);
 await mixer.player.preload();
 for(let i=0;i<20;i++)mixer.player.play('weapon:blade:hit:practice',.65);
 assert.equal(mixer.player.status().active,10);
 let calls=0;mixer.player.defer('creature:stone:hurt',.65,{onPlayed:()=>calls++});
 assert.equal(calls,1);assert.ok(mixer.player.status().active>10);
});
