import {maxHeroHp} from './rig/speakingHealth.mjs';
import {adventureEquipment} from './rig/adventureRig.mjs';
import {rareGuard} from './rig/realmState.mjs';
import {isReleasedGear} from './rig/archivedGear.mjs';
export const charmEffects=new Map(adventureEquipment.filter(i=>i.slot==='aura').map(item=>{
 const type=/leaf|lotus|blossom|peach|jade|garden|petal|water|ripple/.test(item.id)?'heal':/star|sun|fire|flame|comet|spark|gold|lantern|phoenix/.test(item.id)?'magic':'shield';
 const description=type==='heal'?'Restore 1 heart every 30s when hurt.':type==='shield'?'Block 1 hit after 24s of charging.':'Spells reach 0.5 tiles farther and recover 10% faster.';
 return[item.id,{id:item.id,type,description,cooldown:type==='heal'?30:type==='shield'?24:0}];
}));
export function activeCharm(s){const id=s.loadout?.aura;return id&&isReleasedGear(id,'aura')&&!s.creative&&s.backpack?.accessories?.some(i=>i.id===id)?charmEffects.get(id)||null:null;}
export function charmWeapon(s,weapon){if(activeCharm(s)?.type!=='magic'||weapon.kind==='sword')return weapon;return{...weapon,range:weapon.range+.5,cooldown:Math.max(.72,weapon.cooldown*.9)};}
// Charges are intentionally not saved: reload/equip cannot grant a fresh shield or heal.
export function createCharmRuntime(){let owner=null,elapsed=0;const sync=s=>{const a=activeCharm(s),key=a?`${s.backpack.slot}:${a.id}`:null;if(key!==owner){owner=key;elapsed=0;}return a;};return{
 step(s,dt,paused=false){const a=sync(s);if(!a||paused||!Number.isFinite(dt)||dt<=0)return null;elapsed=Math.min(a.cooldown,elapsed+Math.min(dt,.1));if(a.type==='heal'&&elapsed>=a.cooldown&&s.hp>0&&s.hp<maxHeroHp(s)){s.hp=Math.min(maxHeroHp(s),s.hp+1);elapsed=0;return 'Charm · +1 heart';}return null;},
 block(s){const a=sync(s);if(a?.type==='shield'&&elapsed>=a.cooldown){elapsed=0;return true;}return rareGuard(s);},
 status(s){const a=sync(s);return !a?'No magic charm yet':a.type==='magic'?'Charm · Spell boost':`${a.type==='heal'?'Healing':'Shield'} · ${Math.ceil(Math.max(0,a.cooldown-elapsed))}s`;}
};}
