import {collisionSnapshot} from '../world.mjs';
import {encounterFor,encounterDifficulty,ELITE_RESPAWN_SECONDS} from './encounters.mjs';
import {inStarterClearing} from './homeSafety.mjs';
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

// Only the three original outdoor elites. Copies in caves, raids and summons
// must never create a second resident or revive as an outdoor challenge.
export function eligibleElite(o){
 return o?.type==='slime'&&!o.raid&&o.isSummoned!==true&&o.id===`encounter-${o.kind}`&&encounterFor(o)?.tier==='Elite'&&Number.isFinite(o.home?.x)&&Number.isFinite(o.home?.y);
}
function remaining(o){
 if(!Object.hasOwn(o,'eliteRespawnRemaining'))return LEGACY_ELITE_RETURN_SECONDS;
 const value=o.eliteRespawnRemaining;
 return Number.isFinite(value)&&value>=0&&value<=ELITE_RESPAWN_SECONDS?value:ELITE_RESPAWN_SECONDS;
}
function spawnSpot(s,o,isBlocked){
 const monsters=s.objects.filter(a=>a!==o&&a.type==='slime'&&a.hp>0);
 const hx=Math.round(o.home.x),hy=Math.round(o.home.y);
 for(let r=0;r<=5;r++)for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++){
  if(Math.max(Math.abs(dx),Math.abs(dy))!==r||Math.hypot(dx,dy)>5)continue;
  const x=hx+dx,y=hy+dy;
  if(inStarterClearing(x,y)||Math.hypot(x-s.hero.x,y-s.hero.y)<ELITE_RESPAWN_HERO_DISTANCE||s.tiles.has(`${x},${y}`)||isBlocked(x,y)||quietSites.some(p=>Math.hypot(x-p.x,y-p.y)<4)||monsters.some(a=>Math.hypot(x-a.x,y-a.y)<4.5))continue;
  return {x,y};
 }
 return null;
}

// Count only outdoor, unpaused daytime play. The ordinary actor snapshot saves
// the remaining seconds; restarting never skips a fresh five-minute cooldown.
export function stepEliteRespawns(s,d,dt){
 if(d.paused||d.phase!=='day'||s.creative||!Number.isFinite(dt)||dt<=0)return null;
 dt=Math.min(dt,.1);
 const waiting=[];
 for(const o of s.objects){
  if(!eligibleElite(o))continue;
  if(o.hp>0){delete o.eliteRespawnRemaining;continue;}
  o.eliteRespawnRemaining=Math.max(0,remaining(o)-dt);
  waiting.push(o);
 }
 const o=waiting.find(o=>o.eliteRespawnRemaining===0);
 if(!o)return null;
 // Build collision occupancy only when somebody is due, never every frame.
 const spot=spawnSpot(s,o,collisionSnapshot(s));
 if(!spot){o.eliteRespawnRemaining=ELITE_RESPAWN_RETRY_SECONDS;return null;}
 clearSummons(s,o.id);
 const hp=Math.ceil(encounterFor(o).hp*encounterDifficulty(o).hp);
 Object.assign(o,spot,{hp,maxHp:hp,fade:0,hitTime:0,windup:0,intent:null,dash:null,turn:0,rest:2,slow:0,spiritStun:0,leap:0,moving:false,walk:0,rewardClaimed:false,practiceOnly:false,rematch:true});
 delete o.eliteRespawnRemaining;
 // Do not shift its home on each revival or steadily migrate toward a village.
 for(const other of waiting)if(other!==o)other.eliteRespawnRemaining=Math.max(other.eliteRespawnRemaining,ELITE_RESPAWN_GAP_SECONDS);
 return o;
}
