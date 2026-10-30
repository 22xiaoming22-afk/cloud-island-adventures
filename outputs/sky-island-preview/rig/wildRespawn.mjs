import {collisionSnapshot} from '../world.mjs';
import {encounterFor} from './encounters.mjs';
import {wildRestricted as nearHome} from './homeSafety.mjs';

export const ORDINARY_RESPAWN_SECONDS=300;
export const REGIONAL_RESPAWN_SECONDS=270;
export const WILD_RESPAWN_GAP_SECONDS=2;
export const WILD_RESPAWN_MONSTER_DISTANCE=2.75;
export const WILD_RESPAWN_HERO_DISTANCE=7;

// Elites, bosses and night raids keep their separate challenge/spawn rules.
export function respawningWild(o){
 const def=encounterFor(o);
 return o?.type==='slime'&&!o.raid&&o.isSummoned!==true&&o.home&&Number.isFinite(o.home.x)&&Number.isFinite(o.home.y)&&(!def||def.tier==='Wild');
}
export function wildRespawnDelay(o){
 const base=encounterFor(o)?.tier==='Wild'?REGIONAL_RESPAWN_SECONDS:ORDINARY_RESPAWN_SECONDS;
 // Stable per-creature timing spreads a cleared group over twenty seconds.
 const seed=[...String(o?.id||'')].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,0);
 return base+(seed%11)*2;
}
function remaining(o){
 const delay=wildRespawnDelay(o);
 return Number.isFinite(o.respawnRemaining)&&o.respawnRemaining>=0&&o.respawnRemaining<=delay?o.respawnRemaining:delay;
}
function spawnSpot(s,o,isBlocked){
 // Trees and rocks block their occupied tile, not every tile six steps away.
 const monsters=s.objects.filter(a=>a!==o&&a.type==='slime'&&a.hp>0);
 const hx=Math.round(o.home.x),hy=Math.round(o.home.y);
 for(let r=0;r<=8;r++)for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++){
  if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
  const x=hx+dx,y=hy+dy;
  if(nearHome(s,x,y)||Math.hypot(x-s.hero.x,y-s.hero.y)<WILD_RESPAWN_HERO_DISTANCE||s.tiles.has(`${x},${y}`)||isBlocked(x,y)||monsters.some(a=>Math.hypot(x-a.x,y-a.y)<WILD_RESPAWN_MONSTER_DISTANCE))continue;
  return {x,y};
 }
 return null;
}

// Remaining active-daytime seconds live on each object and therefore survive
// the existing object-based save format. Old dead saves initialize lazily.
export function stepWildRespawns(s,d,dt){
 if(d.paused||d.phase!=='day'||s.creative||!Number.isFinite(dt)||dt<=0)return null;
 dt=Math.min(dt,.1);
 const waiting=[];
 for(const o of s.objects){
  if(!respawningWild(o))continue;
  if(o.hp>0){delete o.respawnRemaining;continue;}
  o.respawnRemaining=Math.max(0,remaining(o)-dt);
  waiting.push(o);
 }
 const o=waiting.find(o=>o.respawnRemaining===0);
 if(!o)return null;
 const isBlocked=collisionSnapshot(s);
 const spot=spawnSpot(s,o,isBlocked);
 if(!spot){
  // A blocked site gets a short retry, letting other ready creatures go first.
  o.respawnRemaining=WILD_RESPAWN_GAP_SECONDS;
  return null;
 }
 const def=encounterFor(o),hp=def?.hp||(Number.isInteger(o.maxHp)&&o.maxHp>0&&o.maxHp<=100?o.maxHp:3);
 Object.assign(o,spot,{home:{...spot},hp,maxHp:hp,fade:0,hitTime:0,windup:0,intent:null,dash:null,turn:0,rest:1.5,slow:0,spiritStun:0,leap:0,moving:false,walk:0,rewardClaimed:false,practiceOnly:false,rematch:false,wildRespawn:true});
 delete o.respawnRemaining;
 // One arrival per step, with a persisted minimum gap before any next one.
 for(const other of waiting)if(other!==o)other.respawnRemaining=Math.max(other.respawnRemaining,WILD_RESPAWN_GAP_SECONDS);
 return o;
}
