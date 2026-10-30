import {maxHeroHp,normalizeSpeakingHealthSummary} from './rig/speakingHealth.mjs';
import {fresh, defenseState, land, costs, WORLD_WIDTH, WORLD_HEIGHT,waterAt,blocked,normalizeExploration,destinations} from './world.mjs';
import {addWildPopulation} from './rig/wildPopulation.mjs';
import {clearHomeVisitors} from './rig/homeSafety.mjs';
import {normalizeStarter} from './cave/starterJourney.mjs';
import {normalizeBackpack,canEquip,normalizeLoadout} from './equipment.mjs';
import {normalizeHomestead} from './homestead.mjs';
import {normalizeHomeAdventure} from './rig/homeAdventure.mjs';
import {normalizeEarnings} from './economy.mjs';
import {normalizeAdventureLevel} from './rig/adventureLevel.mjs';
import {syncParty} from './spirits.mjs';
import {normalizeCaveProgress} from './cave/caveContent.mjs';
import {normalizeHelp} from './companion-help.mjs';
import {normalizeGuided} from './cave/guidedAdventure.mjs';
import {normalizeIslandTasks} from './rig/islandTasks.mjs';
import {normalizeBuddyRequests} from './rig/buddyRequests.mjs';
import {normalizeRealmProgress,normalizeRareGear} from './rig/realmState.mjs';
import {normalizeSnowProgress} from './cave/snowIsland.mjs';
import {addEncounters,encounterFor,encounterDifficulty,normalizeChallenges} from './rig/encounters.mjs';

import {normalizeFortifications,bindDefense} from './rig/fortifications.mjs';
import {normalizeSpeakingLevel,legacySpeakingLevel} from './rig/speakingLevels.mjs';

// Deliberately separate from every production save key and schema.
export const SAVE_KEY = 'cloudhaven.private-preview.world.v1';
export const BACKUP_KEY = `${SAVE_KEY}.backup`;
const MAX_SIZE = 2_000_000;
const finite = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const position = p => p && finite(p.x, 0, WORLD_WIDTH-1) && finite(p.y, 0, WORLD_HEIGHT-1) && land(Math.round(p.x), Math.round(p.y));
const tileKey = k => typeof k === 'string' && /^\d+,\d+$/.test(k) && land(...k.split(',').map(Number));
const pairs = (value, check) => Array.isArray(value) && value.length <= 5000 && value.every(p => Array.isArray(p) && p.length === 2 && check(p[0], p[1]));
function assert(ok, message) { if (!ok) throw new Error(message); }
const temporarySummon=o=>o?.type==='slime'&&o.isSummoned===true;
function savedActor(o){const saved={...o};delete saved.indoorRaid;if(saved.intent?.move==='summon'){saved.intent=null;saved.windup=0;}return saved;}

export function encodeSave(state, defense, now = new Date()) {
  const world = {...state, tiles:[...state.tiles], freeParts:[...state.freeParts], gardenTimers:[...state.gardenTimers]};
  // Intrusion actors are rebuilt with a fresh warning after reload.
  world.objects=state.objects.filter(o=>!temporarySummon(o)).map(savedActor);
  const night = {...defense, cooldowns:[...defense.cooldowns], damage:[...defense.damage], shots:[]};
  // Projectiles reference live objects. Preserve the target identity, not a copy.
  night.shots = defense.shots.filter(shot=>!temporarySummon(shot.target)).map(shot => ({...shot, target:shot.target.id}));
  return JSON.stringify({format:'cloudhaven-private-preview',version:1,savedAt:now.toISOString(),world,defense:night});
}

// Validation is deliberately independent from restoration/migrations. Saving
// must keep the same corruption checks without rebuilding two whole worlds.
export function validateSaveSnapshot(text) {
  assert(typeof text === 'string' && text.length <= MAX_SIZE, 'This save file is too large.');
  const data = JSON.parse(text);
  assert(data?.format === 'cloudhaven-private-preview' && data.version === 1, 'This is not a supported Cloudhaven save.');
  const w=data.world, d=data.defense;
  assert(w && d && typeof data.savedAt === 'string' && Number.isFinite(Date.parse(data.savedAt)), 'This save is incomplete.');
  assert(position(w.hero) && position(w.fox), 'The saved position is invalid.');
  assert(['wood','stone','crystal'].every(k => finite(w.materials?.[k],0,1e9)), 'The saved materials are invalid.');
  assert(['gathered','built','defeated'].every(k => Number.isInteger(w[k]) && finite(w[k],0,1e9)) && Number.isInteger(w.hp) && finite(w.hp,0,maxHeroHp(w)), 'The saved progress is invalid.');
  const pieceNames=Object.keys(costs);
  assert(pairs(w.tiles,(k,t)=>tileKey(k) && t && typeof t==='object' && Object.entries(t).every(([name,value])=>pieceNames.includes(name) && (name==='wall' ? Number.isInteger(value)&&value>=0&&value<=14 : name==='gate' ? value===true||value===1||value===2 : value===true))), 'The saved buildings are invalid.');
  assert(new Set(w.tiles.map(([k])=>k)).size===w.tiles.length, 'The save has duplicate building tiles.');
  assert(Array.isArray(w.freeParts) && w.freeParts.every(k=>typeof k==='string' && k.length<60 && (pieceNames.includes(k.split(':')[1])||/^wall-edge-[0-3]$/.test(k.split(':')[1])) && tileKey(k.split(':')[0])), 'The saved free pieces are invalid.');
  assert(pairs(w.gardenTimers,(k,t)=>tileKey(k) && finite(t,0,25)), 'The saved gardens are invalid.');
  assert(Array.isArray(w.objects) && w.objects.length<=2000 && w.objects.every(o=>o && typeof o.id==='string' && o.id.length<100 && ['tree','rock','slime'].includes(o.type) && position(o) && Number.isInteger(o.hp) && finite(o.hp,0,100) && (o.type!=='slime'||position(o.home))), 'The saved creatures are invalid.');
  assert(new Set(w.objects.map(o=>o.id)).size===w.objects.length, 'The save has duplicate creatures.');
  assert(['day','dusk','night','dawn'].includes(d.phase) && Number.isInteger(d.day) && finite(d.day,1,1e7) && Number.isInteger(d.wave) && finite(d.wave,0,3) && finite(d.time,-1,100) && finite(d.hp,0,100), 'The saved night is invalid.');
  assert(pairs(d.cooldowns,(k,n)=>tileKey(k)&&finite(n,-1e6,10)) && pairs(d.damage,(k,n)=>tileKey(k)&&finite(n,0,100)), 'The saved defenses are invalid.');
  assert(Array.isArray(d.shots) && d.shots.length<1000 && d.shots.every(p=>position(p)&&typeof p.target==='string'&&finite(p.life,0,1)&&finite(p.total,.01,1)), 'The saved arrows are invalid.');
  return data;
}

export function decodeSave(text) {
  const data=validateSaveSnapshot(text),w=data.world,d=data.defense;
  // Validate the entire raw snapshot above, then discard only our transient
  // summoned actors. Old buildings, defeated elites and slot progress survive.
  const state={...fresh(), ...w,objects:w.objects.filter(o=>!temporarySummon(o)).map(savedActor), materials:{...w.materials},hero:{...w.hero,moving:false},fox:{...w.fox,moving:false},tiles:new Map(w.tiles),freeParts:new Set(w.freeParts),gardenTimers:new Map(w.gardenTimers)};
  state.fortifications=normalizeFortifications(w.fortifications,state.tiles);state.challenges=normalizeChallenges(w.challenges);
  state.creative=w.creative===true;state.reward=w.reward===true;state.beginnerSupport=w.beginnerSupport===true;
  state.exploration=normalizeExploration(w.exploration);
  state.guidedAdventure=normalizeGuided(w.guidedAdventure,!Object.hasOwn(w,'guidedAdventure'));
  state.starterJourney=normalizeStarter(w.starterJourney);
  state.adventureLevel=normalizeAdventureLevel(w.adventureLevel);
  state.speakingHealth=normalizeSpeakingHealthSummary(w.speakingHealth);
  // Only append expansion resources once; never regrow harvested old resources.
  if(!w.expandedWorld){const known=new Set(state.objects.map(o=>o.id));for(const o of fresh().objects)if((o.x>=37||o.y>=32)&&!known.has(o.id)&&!state.tiles.has(`${o.x},${o.y}`))state.objects.push(o);}
  state.expandedWorld=true;
  if(w.worldRevision!==2){const known=new Set(state.objects.map(o=>o.id)),buildings=[...state.tiles.keys()].map(k=>k.split(',').map(Number));for(const o of fresh().objects)if((o.x>=64||o.y>=58)&&!known.has(o.id)&&!buildings.some(([x,y])=>Math.hypot(x-o.x,y-o.y)<2))state.objects.push(o);}
  state.worldRevision=2;
  addEncounters(state,(x,y)=>blocked(state,x,y));
  addWildPopulation(state,(x,y)=>blocked(state,x,y),destinations);
  if(d.phase==='day')clearHomeVisitors(state,blocked,encounterFor);
  for(const o of state.objects)if(encounterFor(o)){o.maxHp=o.raid?Math.min(100,Math.max(1,o.maxHp||encounterFor(o).hp)):Math.ceil(encounterFor(o).hp*encounterDifficulty(o).hp);o.hp=Math.min(o.hp,o.maxHp);o.intent=null;o.dash=null;o.windup=0;o.turn=0;}
  // Keep existing bridges/buildings; relocate only a legacy actor standing in water.
  for(const actor of [state.hero,state.fox,...state.objects])if(waterAt(actor.x,actor.y)&&!state.tiles.get(`${Math.round(actor.x)},${Math.round(actor.y)}`)?.floor){
    const nearby=[];for(let dx=-7;dx<=7;dx++)for(let dy=-7;dy<=7;dy++){const x=Math.round(actor.x)+dx,y=Math.round(actor.y)+dy;if(!blocked(state,x,y))nearby.push({x,y,d:dx*dx+dy*dy});}nearby.sort((a,b)=>a.d-b.d);if(nearby[0]){actor.x=nearby[0].x;actor.y=nearby[0].y;if(actor.home)actor.home={x:actor.x,y:actor.y};}
  }
  state.homestead=normalizeHomestead(w.homestead);
  state.homeAdventure=normalizeHomeAdventure(w.homeAdventure);
  state.caveAdventure=normalizeCaveProgress(w.caveAdventure);
  state.speakingLevel=normalizeSpeakingLevel(w.speakingLevel,w.caveAdventure?legacySpeakingLevel(w.caveAdventure.grade):1);
  state.companionHelp=normalizeHelp(w.companionHelp);
  state.buddyRequests=normalizeBuddyRequests(w.buddyRequests);
  state.islandTasks=normalizeIslandTasks(w.islandTasks);
  state.realmProgress=normalizeRealmProgress(w.realmProgress);state.rareGear=normalizeRareGear(w.rareGear);
  state.snowIsland=normalizeSnowProgress(w.snowIsland);
  if(w.earnings)state.earnings=normalizeEarnings(w.earnings);
  if(w.backpack)state.backpack=normalizeBackpack(w.backpack);
  if(w.loadout!==undefined)normalizeLoadout(state);
  if(w.spiritParty)syncParty(state);
  if(w.weapon!==undefined)state.weapon=canEquip(state,w.weapon)?w.weapon:'practice';
  const objects=new Map(state.objects.map(o=>[o.id,o]));
  const defense={...defenseState(),...d,cooldowns:new Map(d.cooldowns),damage:new Map(d.damage),shots:d.shots.filter(p=>objects.has(p.target)).map(p=>({...p,target:objects.get(p.target)}))};
  defense.wardCooldowns={};bindDefense(state,defense);
  defense.paused=d.paused===true || d.phase!=='day';
  return {state,defense,savedAt:data.savedAt};
}

export function readSave(storage) {
  try {
    const raw=storage.getItem(SAVE_KEY);
    if(!raw) return {status:'empty'};
    try { return {status:'loaded',...decodeSave(raw)}; }
    catch {
      const backup=storage.getItem(BACKUP_KEY);
      if(backup) { try { return {status:'recovered',...decodeSave(backup)}; } catch {} }
      return {status:'damaged',error:'Your save could not be read. It has been kept. Import a backup or choose Start fresh.'};
    }
  } catch { return {status:'unavailable',error:'Browser storage is blocked. Export a backup before leaving.'}; }
}

// One previously validated primary per storage adapter. Always re-read the
// actual value: imports, another tab, quota failures and slot adapters cannot
// make this cache bless an unknown/corrupt snapshot.
const validatedPrimaries=new WeakMap();
const epochPrefix='{"format":"cloudhaven-private-preview","version":1,"savedAt":"1970-01-01T00:00:00.000Z"';
export function writeEncodedSave(storage,snapshot,now=new Date()) {
  try {
    const text=snapshot.startsWith(epochPrefix)?epochPrefix.replace('1970-01-01T00:00:00.000Z',now.toISOString())+snapshot.slice(epochPrefix.length):snapshot;
    const data=validateSaveSnapshot(text); // Never replace a good save with an invalid snapshot.
    const old=storage.getItem(SAVE_KEY);
    if(old) { try {if(validatedPrimaries.get(storage)!==old)validateSaveSnapshot(old);storage.setItem(BACKUP_KEY,old);} catch {} }
    storage.setItem(SAVE_KEY,text);
    validatedPrimaries.set(storage,text);
    return {ok:true,savedAt:data.savedAt};
  } catch { return {ok:false,error:'Could not save. Export a backup before leaving.'}; }
}
export function writeSave(storage,state,defense) {
  try{return writeEncodedSave(storage,encodeSave(state,defense));}
  catch{return {ok:false,error:'Could not save. Export a backup before leaving.'};}
}

export function decodeSlotBackup(text,slot){
  const next=decodeSave(text),owners=[JSON.parse(text).slot,next.state.backpack?.slot].filter(value=>value!==undefined&&value!==null);
  if(!['1','2','3','test'].includes(String(slot))||!owners.length||owners.some(owner=>String(owner)!==String(slot)))throw Error('Choose a backup for this same slot. Your island is unchanged.');
  return next;
}
