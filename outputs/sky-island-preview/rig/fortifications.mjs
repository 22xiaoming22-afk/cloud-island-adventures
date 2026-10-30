import {pay} from '../homestead.mjs';

const defenses=new WeakMap();
export const isStructure=t=>!!t&&(t.wall!==undefined||!!t.gate||!!t.tower||!!t.frost);
export function normalizeFortifications(raw,tiles){
 const list=(name,predicate)=>[...new Set(Array.isArray(raw?.[name])?raw[name].filter(k=>typeof k==='string'&&predicate(tiles.get(k))):[])];
 return {openGates:list('openGates',t=>t?.gate),reinforced:list('reinforced',isStructure),beacons:list('beacons',t=>t?.lantern)};
}
export function fortifications(s){return s.fortifications??={openGates:[],reinforced:[],beacons:[]};}
export function bindDefense(s,d){defenses.set(s,d);}
export const structureMax=(s,k)=>fortifications(s).reinforced.includes(k)?24:12;
export const structureDamage=(s,k)=>defenses.get(s)?.damage.get(k)||0;
export const gateOpen=(s,k)=>fortifications(s).openGates.includes(k);
export function structureBlocks(s,k,damage=structureDamage(s,k)){
 const t=s.tiles.get(k);return isStructure(t)&&damage<structureMax(s,k)&&!(t.gate&&gateOpen(s,k));
}
const occupied=(s,k)=>{const[x,y]=k.split(',').map(Number);return [s.hero,s.fox,...s.objects.filter(o=>o.hp>0)].some(o=>Math.hypot(o.x-x,o.y-y)<.85);};
const nearby=(s,k)=>{const[x,y]=k.split(',').map(Number);return Math.hypot(s.hero.x-x,s.hero.y-y)<=2;};
export function toggleGate(s,d,k){
 bindDefense(s,d);if(d.paused)return 'Tap Resume first.';
 if(!s.tiles.get(k)?.gate)return 'Choose a gate.';
 if(!nearby(s,k))return 'Walk closer to the gate.';
 if(structureDamage(s,k)>=structureMax(s,k))return 'Repair this gate first.';
 const f=fortifications(s),open=gateOpen(s,k);
 if(open&&occupied(s,k))return 'Let everyone through before closing.';
 f.openGates=open?f.openGates.filter(id=>id!==k):[...f.openGates,k];
 return open?'Gate closed. Your village is safer.':'Gate open. Come through!';
}
export function repairStructure(s,d,k){
 bindDefense(s,d);if(d.paused)return 'Tap Resume first.';
 if(!isStructure(s.tiles.get(k)))return 'Choose a wall, gate, or tower.';
 if(!nearby(s,k))return 'Walk closer to repair it.';
 const damage=d.damage.get(k)||0;if(!damage)return 'Already strong. No repair needed.';
 if(damage>=structureMax(s,k)&&occupied(s,k))return 'Clear the broken building before repairing.';
 if(!pay(s,{repairKit:1}))return 'Make a repair kit at the crafting table.';
 d.damage.delete(k);return 'Repaired! Strong as new.';
}
export function upgradeStructure(s,d,k,kind){
 bindDefense(s,d);
 if(d.paused)return 'Tap Resume first.';
 if(!nearby(s,k))return 'Walk closer to upgrade it.';
 const f=fortifications(s),beacon=kind==='beacon',list=beacon?'beacons':'reinforced';
 if(beacon?!s.tiles.get(k)?.lantern:!isStructure(s.tiles.get(k)))return beacon?'Choose a lantern.':'Choose a wall, gate, or tower.';
 if(f[list].includes(k))return 'Already upgraded.';
 if(!beacon&&structureDamage(s,k)>=structureMax(s,k))return 'Repair this building before upgrading.';
 if(!pay(s,{[beacon?'wardBeacon':'reinforceKit']:1}))return 'Make this upgrade at the crafting table.';
 f[list].push(k);return beacon?'Ward light ready! It slows nearby raiders.':'Reinforced! Twice as strong.';
}
export function forgetStructure(s,k){const f=fortifications(s);for(const name of ['openGates','reinforced','beacons'])f[name]=f[name].filter(id=>id!==k);defenses.get(s)?.damage.delete(k);}
export function stepWards(s,d,dt){
 for(const k of fortifications(s).beacons){if(!s.tiles.get(k)?.lantern)continue;const cooldown='ward:'+k;d.wardCooldowns??={};d.wardCooldowns[cooldown]=Math.max(0,(d.wardCooldowns[cooldown]||0)-dt);if(d.wardCooldowns[cooldown]>0)continue;
  const[x,y]=k.split(',').map(Number),near=s.objects.filter(o=>o.raid&&o.hp>0&&Math.hypot(o.x-x,o.y-y)<3);if(!near.length)continue;
  for(const o of near)o.slow=Math.max(o.slow||0,2);d.wardCooldowns[cooldown]=5;
 }
}
