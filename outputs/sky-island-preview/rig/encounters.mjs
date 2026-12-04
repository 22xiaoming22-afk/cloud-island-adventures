import {countHunt} from '../economy.mjs';
import {homestead} from '../homestead.mjs';
import {homeGatheringSpot} from './homeAdventure.mjs';
import {nearHome,inStarterClearing} from './homeSafety.mjs';
import {combatParticipants,pursuitGoal} from './combatPressure.mjs';
import {STORMHORN_BOSS,stepStormhorn,resetStormhorn} from './stormhornBoss.mjs';
import {stepSummoners,bindSummonThreats,clearSummons} from './summoners.mjs';
import {enemyPreparation} from '../cave/combatRecovery.mjs';
import {COASTAL_CREATURES} from './coastalWildlife.mjs';
// Original wild creatures, separate from rescued companions and speaking rewards.
export const encounters={
 ...COASTAL_CREATURES,
 'mist-bat':{name:'Mist Bat',tier:'Wild',habitatOnly:true,singleArt:true,flying:true,hp:3,size:108,speed:.9,move:'bolt',range:3.8,windup:1.3,rest:2.6,color:'#a5d6e8',home:[18,32],reward:{wood:2,stone:1,crystal:2},clue:'Step aside from the mist!'},
 'bamboo-beetle':{name:'Bamboo Bug',tier:'Wild',habitatOnly:true,singleArt:true,hp:5,size:88,speed:.55,move:'shield',range:1.5,windup:1.3,rest:2.4,color:'#b7d78d',home:[34,10],reward:{wood:3,stone:2,crystal:1},clue:'Wait for the shell to open!'},
 'thunder-hawk':{name:'Thunder Bird',tier:'Wild',habitatOnly:true,singleArt:true,flying:true,hp:4,size:115,speed:.9,move:'charge',range:3,windup:1.4,rest:2.7,color:'#e6d49a',home:[56,48],reward:{wood:2,stone:1,crystal:3},clue:'Step away from the dive!'},
 'rockback-lizard':{name:'Rock Lizard',tier:'Wild',habitatOnly:true,singleArt:true,hp:5,size:100,speed:.65,move:'slam',range:2,windup:1.5,rest:2.6,color:'#c7c6ac',home:[83,43],reward:{wood:1,stone:4,crystal:1},clue:'Leave the stone circle!'},
 'scarlet-dragonfly':{name:'Red Dragonfly',tier:'Wild',habitatOnly:true,singleArt:true,flying:true,hp:3,size:108,speed:1,move:'bolt',range:4,windup:1.4,rest:2.5,color:'#ffc29d',home:[38,73],reward:{wood:2,stone:1,crystal:2},clue:'Dodge the warm spark!'},
 'frosthorn-fawn':{name:'Ice Deer',tier:'Wild',habitatOnly:true,singleArt:true,hp:4,size:92,speed:.8,move:'charge',range:2.8,windup:1.4,rest:2.6,color:'#beddeb',home:[72,67],reward:{wood:2,stone:2,crystal:2},clue:'Step away from the icy path!'},
 'reed-toad':{name:'Pond Toad',tier:'Wild',hp:4,size:83,speed:.65,move:'bolt',range:4,windup:1.1,rest:2.1,color:'#9ce3da',home:[12,23],reward:{wood:3,stone:1,crystal:2},clue:'Side step the water spark!'},
 'quartz-crab':{name:'Rock Crab',tier:'Wild',hp:5,size:90,speed:.48,move:'shield',range:1.5,windup:1.1,rest:2.2,color:'#d7bbed',home:[45,17],reward:{wood:1,stone:4,crystal:2},clue:'Wait for the shield to open!'},
 'bramble-boar':{name:'Wild Pig',tier:'Wild',hp:4,size:93,speed:.85,move:'charge',range:3.2,windup:1.2,rest:2.2,color:'#e6b77e',home:[23,11],reward:{wood:5,stone:1,crystal:2},clue:'Step off the glowing path!'},
 'lantern-moth':{name:'Lantern Moth',tier:'Wild',hp:3,size:95,speed:.75,move:'bolt',range:4.5,windup:1.3,rest:2.3,color:'#ffd9a2',home:[43,38],reward:{wood:2,stone:1,crystal:3},clue:'Dodge the little light!'},
 'mountain-warden':{name:'Rock Guard',tier:'Elite',hp:10,size:122,speed:.5,move:'slam',range:2.6,windup:1.6,rest:2.6,color:'#9fdac6',home:[51,22],reward:{wood:5,stone:10,crystal:6},clue:'Leave the big circle!'},
 'mirage-fox':{name:'Magic Fox',tier:'Elite',canSummon:true,hp:8,size:110,speed:1,move:'mirage',range:3.4,windup:1.5,rest:2.5,color:'#c6b9ff',home:[47,37],reward:{wood:8,stone:3,crystal:6},clue:'Watch the real fox. Step aside!'},
 'thorn-knight':{name:'Leaf Knight',tier:'Elite',canSummon:true,hp:10,size:112,speed:.65,move:'shield',range:1.7,windup:1.4,rest:2.6,color:'#d5dc91',home:[29,45],reward:{wood:10,stone:5,crystal:6},clue:'Attack after the shield opens!'},
 'ruin-tortoise':{name:'Old Turtle',tier:'Boss',hp:18,size:158,speed:.38,move:'boss',range:4.5,windup:1.8,rest:3,color:'#f3d28f',home:[34,24],reward:{wood:12,stone:16,crystal:10},clue:'Watch the glow. Move, then strike!'},
 'stormhorn-guardian':STORMHORN_BOSS,
};
const stormhorn=o=>o?.kind==='stormhorn-guardian';
export const encounterFor=o=>encounters[o?.kind];
export const ELITE_RESPAWN_SECONDS=300;
export const BOSS_RESPAWN_SECONDS=600;
export const difficulties={gentle:{name:'Gentle',hp:.75,windup:1.35,rest:1.2},standard:{name:'Normal',hp:1,windup:1,rest:1},brave:{name:'Brave',hp:1.25,windup:.85,rest:.9}};
export const encounterDifficulty=o=>difficulties[o?.difficulty]||difficulties.standard;
export const encounterPreparation=(o,def=encounterFor(o))=>enemyPreparation((def?.windup||1)*encounterDifficulty(o).windup,.4,1.1);
export function normalizeChallenges(raw){return {lastDay:Object.fromEntries(Object.entries(raw?.lastDay||{}).filter(([k,n])=>encounters[k]&&Number.isInteger(n)&&n>=1&&n<=1e7))};}
export function rematch(s,d,kind,difficulty,isBlocked){
 const def=encounters[kind],o=s.objects.find(o=>o.id==='encounter-'+kind);
 if(!def||def.tier==='Wild'||!o)return 'Choose an elite challenge.';
 if(d.phase!=='day'||d.paused)return 'Come back during the day. Tap Resume first.';
 if(o.hp>0)return 'This creature is already waiting.';
 s.challenges=normalizeChallenges(s.challenges);
 if(!s.creative&&s.challenges.lastDay[kind]===d.day)return 'Rest first. Try again tomorrow on your island.';
 if(!difficulties[difficulty])return 'Choose a challenge level.';
 let spot=null;const hx=Math.round(o.home.x),hy=Math.round(o.home.y);
 for(let r=0;r<=5&&!spot;r++)for(let dx=-r;dx<=r&&!spot;dx++)for(let dy=-r;dy<=r;dy++){
  const x=hx+dx,y=hy+dy;if(Math.max(Math.abs(dx),Math.abs(dy))!==r||isBlocked(x,y)||s.tiles.has(`${x},${y}`)||Math.hypot(s.hero.x-x,s.hero.y-y)<2||s.objects.some(a=>a.hp>0&&Math.hypot(a.x-x,a.y-y)<1.5))continue;
  if(stormhorn(o)&&!clearBossSpot(s,x,y,isBlocked,2))continue;
  spot={x,y};break;
 }
 if(!spot)return 'Make some space near the challenge first.';
 clearSummons(s,o.id);
 if(!s.creative)s.challenges.lastDay[kind]=d.day;
 Object.assign(o,spot,{home:{...spot},difficulty,hp:Math.ceil(def.hp*difficulties[difficulty].hp),maxHp:Math.ceil(def.hp*difficulties[difficulty].hp),intent:null,dash:null,windup:0,rest:1,fade:0,hitTime:0,leap:0,slow:0,spiritStun:0,rematch:true,rewardClaimed:false,practiceOnly:s.creative});
 delete o.eliteRespawnRemaining;
 delete o.bossRespawnRemaining;
 if(stormhorn(o)){resetStormhorn(o);o.turn=0;const rt=runtimes.get(s);if(rt)rt.shots=rt.shots.filter(p=>p.kind!==o.kind);}
 return `${def.name} is ready. ${difficulties[difficulty].name} challenge!`;
}
export function normalizeFieldGuide(raw){return [...new Set(Array.isArray(raw)?raw.filter(id=>encounters[id]):[])];}
// A one-time migration may add a creature, never remove a child's buildings.
// This bounded search only proves connectivity; it does not mutate world data.
function reachableBossSpot(s,spot,isBlocked,memo){
 if(memo.connected)return memo.connected.has(`${spot.x},${spot.y}`);
 const begin={x:Math.round(s.hero.x),y:Math.round(s.hero.y)},seen=new Set(),pending=[begin];
 const valid=p=>p.x>=0&&p.x<104&&p.y>=0&&p.y<90;
 const blocked=p=>{const key=`${p.x},${p.y}`;if(!memo.blocked.has(key))memo.blocked.set(key,isBlocked(p.x,p.y));return memo.blocked.get(key);};
 while(pending.length&&seen.size<9360){
  const p=pending.pop(),key=`${p.x},${p.y}`;if(seen.has(key)||!valid(p)||blocked(p))continue;
  seen.add(key);if(p.x===spot.x&&p.y===spot.y)return true;
  const neighbors=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:p.x+dx,y:p.y+dy}));
  neighbors.sort((a,b)=>(Math.abs(b.x-spot.x)+Math.abs(b.y-spot.y))-(Math.abs(a.x-spot.x)+Math.abs(a.y-spot.y)));
  for(const q of neighbors)if(valid(q)&&!seen.has(`${q.x},${q.y}`))pending.push(q);
 }
 memo.connected=seen;
 return false;
}
function clearBossSpot(s,x,y,isBlocked,heroClearance=7){
 if(nearHome(s,x,y)||Math.hypot(s.hero.x-x,s.hero.y-y)<heroClearance)return false;
 for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(isBlocked(x+dx,y+dy)||s.tiles.has(`${x+dx},${y+dy}`))return false;
 return true;
}
export function addEncounters(s,isBlocked){
 s.fieldGuide=normalizeFieldGuide(s.fieldGuide);
 const bossReachability={blocked:new Map()};
 for(const[kind,def]of Object.entries(encounters)){
  if(def.habitatOnly)continue;
  const id='encounter-'+kind;if(s.objects.some(o=>o.id===id))continue;
  const[hx,hy]=def.home;let spot=null;
  for(let radius=0;radius<=8&&!spot;radius++)for(let dx=-radius;dx<=radius&&!spot;dx++)for(let dy=-radius;dy<=radius;dy++){
   const x=hx+dx,y=hy+dy;
   if(Math.max(Math.abs(dx),Math.abs(dy))!==radius||isBlocked(x,y)||s.tiles.has(`${x},${y}`)||s.objects.some(o=>o.hp>0&&Math.hypot(o.x-x,o.y-y)<1.5))continue;
   if(kind==='stormhorn-guardian'&&(!clearBossSpot(s,x,y,isBlocked)||!reachableBossSpot(s,{x,y},isBlocked,bossReachability)))continue;
   spot={x,y};break;
  }
  if(spot)s.objects.push({id,kind,type:'slime',...spot,home:{...spot},hp:def.hp,maxHp:def.hp,phase:0,facing:-1,intent:null,dash:null,windup:0,turn:0});
 }
}
export function encounterReward(s,o){
 if(o?.isSummoned)return 'Summon faded. No rewards.';
 const def=encounterFor(o);if(!def)return null;
 if(o.raid)return 'Raider stopped! Keep the village safe.';
 // Mark new deaths immediately, including Creative defeats. Missing timers on
 // already-dead legacy residents can then be restored gently on their next visit.
 if(o.hp<=0&&def.tier==='Elite'&&o.id===`encounter-${o.kind}`&&!Object.hasOwn(o,'eliteRespawnRemaining'))o.eliteRespawnRemaining=ELITE_RESPAWN_SECONDS;
 if(o.hp<=0&&def.tier==='Boss'&&o.id===`encounter-${o.kind}`&&!Object.hasOwn(o,'bossRespawnRemaining'))o.bossRespawnRemaining=BOSS_RESPAWN_SECONDS;
 s.fieldGuide=normalizeFieldGuide(s.fieldGuide);
 if(s.creative||o.practiceOnly)return 'Mist cleared! Creative: no rewards.';
 if(o.rewardClaimed)return 'Mist cleared!';
 const first=!s.fieldGuide.includes(o.kind),repeatWild=def.tier==='Wild'&&o.wildRespawn===true;if(!first&&!o.rematch&&!repeatWild)return 'Mist cleared!';
 o.rewardClaimed=true;if(first)s.fieldGuide.push(o.kind);
 if(def.tier==='Wild')countHunt(s);
 if(first||repeatWild)for(const[key,n]of Object.entries(def.reward))s.materials[key]+=n;
 const essence=def.tier==='Wild'?0:def.tier==='Boss'?(first?5:2):(first?3:1);
 if(essence){const inv=homestead(s).inventory;inv.essence=(inv.essence||0)+essence;}
 return 'Mist cleared! '+(first||repeatWild?Object.entries(def.reward).map(([key,n])=>`+${n} ${key}`).join(' · '):'Challenge complete.')+(essence?` · +${essence} spirit gems`:'');
}
export function shielded(o){const d=encounterFor(o);return d?.move==='shield'&&o.windup>0&&o.intent?.move!=='summon';}
export function encounterFrame(o){return o.hitTime>0?7:o.windup>0?4:o.leap>.13?5:o.leap>0?6:o.moving?Math.floor(o.walk||0)%4:1;}
const runtimes=new WeakMap();
// Only a server-owned checkpoint passes stored shots here. No client input.
export function restoreEncounterShots(s,shots){const runtime={shots};runtimes.set(s,runtime);bindSummonThreats(s,()=>runtime.shots);}
export function encounterShots(s){return runtimes.get(s)?.shots||[];}
export function clearStormhornThreats(s){for(const o of s.objects)if(stormhorn(o))resetStormhorn(o);const rt=runtimes.get(s);if(rt)rt.shots=rt.shots.filter(p=>p.kind!=='stormhorn-guardian');}
function move(s,o,x,y,distance,isBlocked){const dx=x-o.x,dy=y-o.y,len=Math.hypot(dx,dy);if(len<.01)return;const n=Math.min(len,distance),nx=o.x+dx/len*n,ny=o.y+dy/len*n;if(!isBlocked(Math.round(nx),Math.round(ny))&&!inStarterClearing(nx,ny)){o.x=nx;o.y=ny;}}
// Returns hit events; the game owns invulnerability, shields and safe respawn.
export function stepEncounters(s,d,dt,isBlocked){
 if(!Number.isFinite(dt)||dt<=0)return [];
 dt=Math.min(dt,.1);let rt=runtimes.get(s);if(!rt){rt={shots:[]};runtimes.set(s,rt);bindSummonThreats(s,()=>rt.shots);}
 const safe=nearHome(s,s.hero.x,s.hero.y)||!!homeGatheringSpot(s,d),events=[],summoning=stepSummoners(s,d,dt,isBlocked,{safe});
 if(d.paused){for(const o of s.objects)if(stormhorn(o))resetStormhorn(o);rt.shots=rt.shots.filter(p=>p.kind!=='stormhorn-guardian');return [];}
 if(s.creative||safe){rt.shots=[];for(const o of s.objects)if(encounterFor(o)&&!o.raid){if(stormhorn(o))resetStormhorn(o);else{o.windup=0;o.intent=null;o.dash=null;}}return events;}
 if(d.phase!=='day'){rt.shots=rt.shots.filter(p=>p.kind==='stormhorn-guardian');for(const o of s.objects)if(encounterFor(o)&&!o.raid&&!stormhorn(o)){o.windup=0;o.intent=null;o.dash=null;}}
 const participants=combatParticipants(s,encounterFor);
 for(const o of s.objects){const def=encounterFor(o);if(!def||o.raid)continue;
  if(summoning.has(o))continue;
  if(o.isSummoned&&o.summonedWake>0){o.windup=0;o.intent=null;o.dash=null;continue;}
  if(stormhorn(o)){
   const disengaged=o.hp<=0||s.hp<=0||o.spiritStun>0||Math.hypot(s.hero.x-o.home.x,s.hero.y-o.home.y)>9||Math.hypot(o.x-o.home.x,o.y-o.home.y)>9;
   if(disengaged){resetStormhorn(o);rt.shots=rt.shots.filter(p=>p.kind!==o.kind);}
   if(o.hp>0&&s.hp>0&&!(o.spiritStun>0))stepStormhorn(s,o,dt,isBlocked,events,rt.shots,encounterDifficulty(o));
   continue;
  }
  if(o.hp<=0||d.phase!=='day')continue;
  if(def.tier==='Wild'&&!participants.has(o)){o.windup=0;o.intent=null;o.dash=null;continue;}
  const homeDistance=Math.hypot(s.hero.x-o.home.x,s.hero.y-o.home.y),dist=Math.hypot(s.hero.x-o.x,s.hero.y-o.y);
  // A hard home leash keeps elites away from the village and built houses.
  const outsideLeash=Math.hypot(o.x-o.home.x,o.y-o.home.y)>5.5;
  if(homeDistance>6||outsideLeash){o.windup=0;o.intent=null;o.dash=null;if(Math.hypot(o.x-o.home.x,o.y-o.home.y)>.15)move(s,o,o.home.x,o.home.y,dt*1.4,isBlocked);continue;}
  if(o.spiritStun>0){o.windup=0;o.intent=null;o.dash=null;continue;}
  if(o.dash){const end=o.dash;move(s,o,end.x,end.y,dt*5*(o.slow>0?.65:1),isBlocked);if(Math.hypot(o.x-s.hero.x,o.y-s.hero.y)<.7&&!end.hit){events.push({kind:o.kind,text:def.clue});end.hit=true;}end.life-=dt;if(end.life<=0||Math.hypot(o.x-end.x,o.y-end.y)<.15)o.dash=null;continue;}
  if(o.windup>0){o.windup=Math.max(0,o.windup-dt);if(o.windup>0)continue;const intent=o.intent;o.intent=null;if(!intent)continue;o.castSerial=(o.castSerial||0)+1;o.leap=.45;o.rest=def.rest*encounterDifficulty(o).rest;
   if(intent.move==='bolt'){const dx=intent.x-o.x,dy=intent.y-o.y,len=Math.hypot(dx,dy)||1;rt.shots.push({x:o.x,y:o.y,dx:dx/len,dy:dy/len,life:1.6,color:def.color,kind:o.kind,ownerId:o.id,...(o.isSummoned?{isSummoned:true,summonedBy:o.summonedBy}:{} )});}
   else if(intent.move==='charge'||intent.move==='mirage')o.dash={x:intent.x,y:intent.y,life:.65,hit:false};
   else if(dist<(intent.move==='slam'?2.65:1.8))events.push({kind:o.kind,text:def.clue});
   continue;
  }
  if(o.rest>0)continue;
  if(dist>def.range){if(dist<(o.isSummoned?10:6)){const goal=o.isSummoned?pursuitGoal(s,o,participants):s.hero;move(s,o,goal.x,goal.y,dt*def.speed*(o.slow>0?.65:1),isBlocked);}continue;}
  const moveKind=def.move==='boss'?((o.turn||0)%2?'bolt':'slam'):def.move;o.turn=((o.turn||0)+1)%2;
  const screenDirection=(s.hero.x-o.x)-(s.hero.y-o.y);if(Math.abs(screenDirection)>.01)o.facing=screenDirection>0?1:-1;
  o.windup=encounterPreparation(o,def);o.intent={move:moveKind,x:s.hero.x,y:s.hero.y,duration:o.windup};
 }
 for(const shot of rt.shots){shot.life-=dt;shot.x+=shot.dx*dt*3.2;shot.y+=shot.dy*dt*3.2;if(isBlocked(Math.round(shot.x),Math.round(shot.y)))shot.life=0;else if(Math.hypot(shot.x-s.hero.x,shot.y-s.hero.y)<.55){events.push({kind:shot.kind,text:encounters[shot.kind].clue});shot.life=0;}}
 rt.shots=rt.shots.filter(p=>p.life>0);return events;
}
