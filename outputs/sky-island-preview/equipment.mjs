import {isAppOrigin} from './rig/siteRuntime.mjs';
import {normalizeSpeakingHealthSummary} from './rig/speakingHealth.mjs';
import {validPlayerName,playerName} from './rig/playerProfile.mjs';
import {normalizeSpirits} from './spirits.mjs';
import {adventureEquipment} from './rig/adventureRig.mjs';
import {actionFamily} from './rig/adventureMotion.mjs';
import {charmWeapon} from './charm-effects.mjs';
import {weaponEffects} from './rig/weaponEffects.mjs';
import {REALM_GEAR} from './rig/realmState.mjs';
import {isActiveGear,isReleasedGear} from './rig/archivedGear.mjs';
export const gearCatalog=new Map(adventureEquipment.map(item=>[item.id,item]));
export function isShopMessage(event,source,nonce){return !!source&&!!nonce&&isAppOrigin(event.origin)&&event.source===source&&event.data?.type==='cloudhaven-room-link'&&event.data.nonce===nonce;}
export const weapons={
 practice:{name:gearCatalog.get('wooden-spirit-sword').name,range:1.85,cooldown:.8,damage:1,kind:'sword',art:'combat',color:'#b5ecdd'},
 'cloud-folding-fan':{name:'Cloud Fan',range:4,cooldown:1,damage:1,kind:'wind',art:'fan',color:'#d7f5bc',push:1.1,speed:7},
 'snow-crystal-wand':{name:'Snow Crystal Wand',range:5,cooldown:1.35,damage:1,kind:'ice',art:'ice',color:'#a9e7ff',slow:3,speed:6},
};
for(const item of adventureEquipment.filter(i=>i.slot==='hand')){
 if(weapons[item.id])continue;
 const family=actionFamily(item.id),sword=family==='sword',heavy=family==='heavy',staff=family==='staff',ice=/snow|ice|crystal/.test(item.id),wind=family==='wind',music=family==='music';
 weapons[item.id]={name:item.name,family,range:sword?1.85:heavy?1.5:staff?2.4:wind?4:music?3.5:5,cooldown:heavy?1.15:sword?.8:staff?.95:wind?1:music?1.1:1.35,damage:1,kind:sword||heavy||staff?'sword':wind?'wind':ice?'ice':'magic',art:'rig',color:ice?'#a9e7ff':wind?'#d7f5bc':music?'#ecc4ff':'#ffe5a8',...(sword||heavy||staff?{}:{speed:music?5:6}),...(ice?{slow:3}:wind?{push:1.1}:{})};
}
for(const g of REALM_GEAR.filter(g=>g.type==='weapon'))weapons[g.id]={name:g.name,family:'sword',range:g.id==='sky-seal-sword'?4:1.95,cooldown:.78,damage:1,kind:g.id==='sky-seal-sword'?'magic':'sword',art:'rig',color:g.style==='star'?'#e6c886':'#80c8ae',...(g.id==='sky-seal-sword'?{speed:7}:{})};
for(const[id,w]of Object.entries(weapons)){w.id=id;w.family=actionFamily(id);const effect=weaponEffects[id];if(!effect)throw Error('Missing weapon effect: '+id);w.color=effect.tint;w.effectStyle=effect.style;w.effectVariant=effect.variant;if(id==='ribbon-gym-baton')w.effect='ribbon';}
export function canWear(state,id){const item=gearCatalog.get(id);return !!item?.ready&&isReleasedGear(id,item.slot)&&(item.slot==='outfit'?state.backpack?.avatars:state.backpack?.accessories)?.some(i=>i.id===id)===true;}
export function normalizeLoadout(state){const next={};for(const slot of ['outfit','head','back','aura','shoes']){const id=state.loadout?.[slot];if(canWear(state,id)&&gearCatalog.get(id).slot===slot)next[slot]=id;}state.loadout=next;return next;}
export function equipGear(state,id){const item=gearCatalog.get(id);if(!canWear(state,id))return false;if(item.slot==='hand'){state.weapon=id;return true;}normalizeLoadout(state);if(state.loadout[item.slot]===id)delete state.loadout[item.slot];else state.loadout[item.slot]=id;return true;}
export function normalizeBackpack(raw){
 if(!raw||raw.format!=='cloudhaven-room-link'||raw.version!==1||!['1','2','3','test'].includes(raw.slot)||!Number.isFinite(raw.coins)||raw.coins<0||raw.coins>1e9)throw Error('Invalid backpack');
 const result={format:raw.format,version:1,slot:raw.slot,coins:raw.coins,updatedAt:typeof raw.updatedAt==='string'?raw.updatedAt.slice(0,40):''};
 result.heroGender=raw.heroGender==='girl'?'girl':'boy';
 if(validPlayerName(raw.heroName))result.heroName=playerName(raw.heroName);
 if(Object.hasOwn(raw,'speakingHealth'))result.speakingHealth=normalizeSpeakingHealthSummary(raw.speakingHealth);
 if((Number.isInteger(raw.speakingLevel)||raw.speakingLevel===2.5)&&raw.speakingLevel>=1&&raw.speakingLevel<=10)result.speakingLevel=raw.speakingLevel;
 for(const kind of ['accessories','avatars']){if(!Array.isArray(raw[kind])||raw[kind].length>1000)throw Error('Invalid items');result[kind]=raw[kind].map(item=>{if(!item||typeof item.id!=='string'||!/^[a-z0-9-]{1,100}$/.test(item.id)||typeof item.name!=='string'||typeof item.image!=='string'||!/^\/assets\/room\/[a-zA-Z0-9/_-]+\.(png|webp)$/.test(item.image))throw Error('Invalid item');return{id:item.id,name:item.name.slice(0,100),image:item.image,...(['head','hand','back','aura','shoes'].includes(item.slot)?{slot:item.slot}:{})};});}
 // Discard room furnishings from older exports without invalidating island saves.
 if(Object.hasOwn(raw,'equippedWeapon'))result.equippedWeapon=typeof raw.equippedWeapon==='string'&&result.accessories.some(i=>i.id===raw.equippedWeapon)&&gearCatalog.get(raw.equippedWeapon)?.slot==='hand'?raw.equippedWeapon:null;
 result.spirits=normalizeSpirits(raw.spirits);
 if(Number.isSafeInteger(raw.speakingReturnVisits)&&raw.speakingReturnVisits>=0)result.speakingReturnVisits=Math.min(100000,raw.speakingReturnVisits);
 return result;
}
export const backpackCategories={all:'All',outfit:'Outfits',hand:'Weapons',head:'Headwear',other:'Older items'};
export function backpackItems(raw){if(!raw)return [];const bp=normalizeBackpack(raw);return [...bp.avatars.map(i=>({...i,category:'outfit'})),...bp.accessories.map(i=>({...i,name:i.id==='wooden-spirit-sword'?weapons.practice.name:i.name,category:i.slot||(weapons[i.id]?'hand':'other')}))].filter(i=>isReleasedGear(i.id,gearCatalog.get(i.id)?.slot||i.category));}
export const isWoodenSwordWeapon=id=>id==='practice'||id==='wooden-spirit-sword';
// Both IDs remain valid in saves, but a picker should show only one Wooden Sword.
export const weaponMenuEntries=(woodenId='practice')=>Object.entries(weapons).filter(([id])=>isActiveGear(id)&&(!isWoodenSwordWeapon(id)||id===woodenId));
export function canEquip(state,id){return isActiveGear(id)&&!!weapons[id]&&(id==='practice'||state.creative||state.rareGear?.owned?.includes(id)||state.backpack?.accessories.some(item=>item.id===id));}
export function syncRoomWeapon(state,previous,next){
 if(!Object.hasOwn(next,'equippedWeapon'))return;
 if(previous?.slot===next.slot&&Object.hasOwn(previous,'equippedWeapon')&&previous.equippedWeapon===next.equippedWeapon&&isActiveGear(state.weapon))return;
 state.weapon=next.equippedWeapon&&isActiveGear(next.equippedWeapon)&&weapons[next.equippedWeapon]&&next.accessories.some(i=>i.id===next.equippedWeapon)?next.equippedWeapon:'practice';
}
export function currentWeapon(state){return charmWeapon(state,weapons[canEquip(state,state.weapon)?state.weapon:'practice']);}
export function inRange(a,b,range){return Math.hypot(a.x-b.x,a.y-b.y)<=range;}
export function makeProjectile(from,to,weapon){const dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy)||1;return{x:from.x,y:from.y,dx:dx/d,dy:dy/d,travel:0,weapon,hit:false};}
export function stepProjectile(shot,objects,dt,isBlocked=()=>false){
 const step=Math.min(shot.weapon.speed*dt,shot.weapon.range-shot.travel),parts=Math.max(1,Math.ceil(step/.12));
 for(let i=0;i<parts;i++){shot.x+=shot.dx*step/parts;shot.y+=shot.dy*step/parts;shot.travel+=step/parts;if(isBlocked(Math.round(shot.x),Math.round(shot.y))){shot.hit=true;return null;}const target=objects.find(o=>o.type==='slime'&&o.hp>0&&Math.hypot(o.x-shot.x,o.y-shot.y)<.4);if(target){shot.hit=true;return target;}}
 if(shot.travel>=shot.weapon.range-.001)shot.hit=true;return null;
}
