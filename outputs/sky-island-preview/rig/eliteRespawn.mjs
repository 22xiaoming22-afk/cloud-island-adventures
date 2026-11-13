import {collisionSnapshot} from '../world.mjs';
import {encounterFor,encounterDifficulty,ELITE_RESPAWN_SECONDS,BOSS_RESPAWN_SECONDS} from './encounters.mjs';
import {inStarterClearing,nearHome} from './homeSafety.mjs';
import {clearSummons} from './summoners.mjs';
import {CAVES} from '../cave/caveContent.mjs';
import {ISLAND_TASKS} from '../cave/islandTaskContent.mjs';
import {SNOW_GATE} from '../cave/snowIsland.mjs';

export {ELITE_RESPAWN_SECONDS};
export const LEGACY_ELITE_RETURN_SECONDS=15;
export const ELITE_RESPAWN_GAP_SECONDS=5;
export const ELITE_RESPAWN_RETRY_SECONDS=5;
export const ELITE_RESPAWN_HERO_DISTANCE=10;
const quietSites=[...CAVES,SNOW_GATE,...ISLAND_TASKS.flatMap(t=>[t,t.to,...(t.checkpoints||[])].filter(Boolean))];

// Only permanent outdoor encounters. Copies in caves, raids and summons
// must never create a second resident or revive as an outdoor challenge.
function permanentTier(o){
 return o?.type==='slime'&&!o.raid&&o.isSummoned!==true&&o.id===`encounter-${o.kind}`&&Number.isFinite(o.home?.x)&&Number.isFinite(o.home?.y)?encounterFor(o)?.tier:null;
}
export const eligibleElite=o=>permanentTier(o)==='Elite';
const clockKey=tier=>tier==='Boss'?'bossRespawnRemaining':'eliteRespawnRemaining';
function remaining(o,tier){
 const key=clockKey(tier),delay=tier==='Boss'?BOSS_RESPAWN_SECONDS:ELITE_RESPAWN_SECONDS;
 if(!Object.hasOwn(o,key))return tier==='Boss'?delay:LEGACY_ELITE_RETURN_SECONDS;
 const value=o[key];
 return Number.isFinite(value)&&value>=0&&value<=delay?value:delay;
}
function spawnSpot(s,o,isBlocked,boss){
 const monsters=s.objects.filter(a=>a!==o&&a.type==='slime'&&a.hp>0);
 const hx=Math.round(o.home.x),hy=Math.round(o.home.y);
 for(let r=0;r<=5;r++)for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++){
  if(Math.max(Math.abs(dx),Math.abs(dy))!==r||Math.hypot(dx,dy)>5)continue;
  const x=hx+dx,y=hy+dy;
  if(inStarterClearing(x,y)||nearHome(s,x,y)||Math.hypot(x-s.hero.x,y-s.hero.y)<(boss?12:ELITE_RESPAWN_HERO_DISTANCE)||s.tiles.has(`${x},${y}`)||isBlocked(x,y)||quietSites.some(p=>Math.hypot(x-p.x,y-p.y)<4)||monsters.some(a=>Math.hypot(x-a.x,y-a.y)<4.5))continue;
  if(boss&&[-1,0,1].some(dx=>[-1,0,1].some(dy=>isBlocked(x+dx,y+dy)||s.tiles.has(`${x+dx},${y+dy}`))))continue;
  return {x,y};
 }
 return null;
}

// Count only outdoor, unpaused daytime play. The ordinary actor snapshot saves
// the remaining seconds; restarting never skips a fresh cooldown.
export function stepEliteRespawns(s,d,dt){
 if(d.paused||d.phase!=='day'||s.creative||!Number.isFinite(dt)||dt<=0)return null;
 dt=Math.min(dt,.1);
 const waiting=[];
 for(const o of s.objects){
  const tier=permanentTier(o);if(tier!=='Elite'&&tier!=='Boss')continue;
  const key=clockKey(tier);
  if(o.hp>0){delete o[key];continue;}
  o[key]=Math.max(0,remaining(o,tier)-dt);
  waiting.push({o,key,tier});
 }
 const due=waiting.find(({o,key})=>o[key]<1e-7);
 if(!due)return null;
 const {o,key,tier}=due;
 // Build collision occupancy only when somebody is due, never every frame.
 const spot=spawnSpot(s,o,collisionSnapshot(s),tier==='Boss');
 if(!spot){o[key]=ELITE_RESPAWN_RETRY_SECONDS;return null;}
 clearSummons(s,o.id);
 const hp=Math.ceil(encounterFor(o).hp*encounterDifficulty(o).hp);
 Object.assign(o,spot,{hp,maxHp:hp,fade:0,hitTime:0,windup:0,intent:null,dash:null,turn:0,rest:2,slow:0,spiritStun:0,leap:0,moving:false,walk:0,rewardClaimed:false,practiceOnly:false,rematch:true});
 if(Object.hasOwn(o,'cloudRecovery'))o.cloudRecovery=null;
 delete o[key];
 // Do not shift its home on each revival or steadily migrate toward a village.
 for(const other of waiting)if(other.o!==o)other.o[other.key]=Math.max(other.o[other.key],ELITE_RESPAWN_GAP_SECONDS);
 return o;
}
