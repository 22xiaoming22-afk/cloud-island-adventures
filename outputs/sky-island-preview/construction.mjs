import {land,waterAt,costs,place,buildRestriction} from './world.mjs';
import {homeGroup,rotateWall,wallDirections} from './house-layout.mjs';
import {captureBuildingSafety,buildingSafetyChange} from './rig/buildingSafety.mjs';
import {buildingCapacityChange} from './rig/buildingCapacity.mjs';
import {isLiveIslandObject} from './rig/meadowTrees.mjs';
const history=new WeakMap(),clone=v=>structuredClone(v);
const snapshot=(s,d)=>({tiles:clone([...s.tiles]),free:clone([...s.freeParts]),gardens:clone([...s.gardenTimers]),fort:clone(s.fortifications),homes:clone(s.homestead),party:clone(s.spiritParty),storyHome:s.homeAdventure?.homeId,buddyHomes:clone(s.buddyRequests?.homes||{}),damage:clone([...d.damage]),cooldowns:clone([...d.cooldowns]),built:s.built});
// Postgres JSONB reorders object keys. Compare structure, not insertion order.
const fingerprint=v=>JSON.stringify(v,(_key,value)=>value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.keys(value).sort().map(k=>[k,value[k]])):value);
export function restoreConstructionHistory(s,entries){history.set(s,Array.isArray(entries)?entries:[]);}
export function boundedConstructionHistory(s){const entries=(history.get(s)||[]).slice(-8);while(entries.length&&JSON.stringify(entries).length>100000)entries.shift();return entries;}
function restore(s,d,v){s.tiles=new Map(clone(v.tiles));s.freeParts=new Set(v.free);s.gardenTimers=new Map(v.gardens);s.fortifications=clone(v.fort);s.homestead=clone(v.homes);s.spiritParty=clone(v.party);if(s.buddyRequests)s.buddyRequests.homes=clone(v.buddyHomes||{});if(v.storyHome&&s.homeAdventure?.homeId)s.homeAdventure.homeId=v.storyHome;d.damage=new Map(v.damage);d.cooldowns=new Map(v.cooldowns);s.built=v.built;}
export function constructionEdit(s,d,run){
 if(d.phase!=='day')return {ok:false,message:'Build again in the morning.'};
 if(d.paused)return {ok:false,message:'Tap Resume first.'};
 const before=snapshot(s,d),materials={...s.materials},safety=captureBuildingSafety(s);let result;
 try{result=run();}catch(error){restore(s,d,before);s.materials=materials;throw error;}
 if(!result.ok){restore(s,d,before);s.materials=materials;return result;}
 const unsafe=buildingCapacityChange(safety,s)||buildingSafetyChange(safety,s);if(unsafe){restore(s,d,before);s.materials=materials;return {ok:false,message:unsafe};}
 const after=snapshot(s,d),delta=Object.fromEntries(Object.keys(materials).map(k=>[k,s.materials[k]-materials[k]]));
 if(fingerprint(before)!==fingerprint(after)){const list=history.get(s)||[];list.push({before,after,delta,creative:s.creative});if(list.length>30)list.shift();history.set(s,list);}
 return result;
}
export const hasConstructionUndo=s=>Boolean(history.get(s)?.length);
export function undoConstruction(s,d){
 const list=history.get(s),entry=list?.at(-1);if(!entry)return {ok:false,message:'Nothing to undo yet.'};
 if(d.phase!=='day'||d.paused)return {ok:false,message:'Undo during the day. Tap Resume first.'};
 if(entry.creative!==s.creative)return {ok:false,message:'Use the same build mode to undo.'};
 // Resource gathering and hero motion are intentionally excluded. Home crafting,
 // damage or other structural edits invalidate a stale undo instead of erasing them.
 const now=snapshot(s,d);now.gardens=entry.after.gardens;now.cooldowns=entry.after.cooldowns;
 if(fingerprint(now)!==fingerprint(entry.after))return {ok:false,message:'Your buildings changed. Make a new edit first.'};
 if(Object.entries(entry.delta).some(([k,n])=>s.materials[k]-n<0))return {ok:false,message:'Those returned materials were used. Gather more first.'};
 const timers=s.gardenTimers;restore(s,d,entry.before);for(const[k,n]of timers)if(s.tiles.get(k)?.garden)s.gardenTimers.set(k,n);
 for(const[k,n]of Object.entries(entry.delta))s.materials[k]-=n;list.pop();return {ok:true,message:'Undone!'};
}
export function placeConstruction(s,x,y,tool,rotation){
 const before=captureBuildingSafety(s),materials={...s.materials},freeParts=new Set(s.freeParts),built=s.built;
 const message=place(s,x,y,tool,rotation),ok=message.startsWith('Lovely!')||message.toLowerCase().includes('removed');
 const reason=ok&&buildingCapacityChange(before,s);
 if(reason){s.tiles=before.tiles;s.fortifications=before.fortifications;s.materials=materials;s.freeParts=freeParts;s.built=built;return {ok:false,message:reason};}
 return {ok,message};
}
export function moveConstruction(s,d,from,to,whole=false){
 if(from===to)return {ok:false,message:'Pick a new spot.'};
 const keys=whole?homeGroup(s,from):s.tiles.has(from)?[from]:[];if(!keys.length)return {ok:false,message:'Choose a building first.'};
 if(!whole&&keys.some(k=>s.homestead?.homes?.[k]))return {ok:false,message:'Use Move home to keep rooms and furniture together.'};
 const[a,b]=from.split(',').map(Number),[x,y]=to.split(',').map(Number),dx=x-a,dy=y-b,set=new Set(keys),mapped=new Map(keys.map(k=>{const[p,q]=k.split(',').map(Number);return[k,`${p+dx},${q+dy}`];}));
 for(const[k,next]of mapped){const[px,py]=next.split(',').map(Number),restriction=buildRestriction(px,py,s.tiles.get(k)?.smallbridge?'smallbridge':'floor');if(restriction)return {ok:false,message:restriction};if(!land(px,py)||(!set.has(next)&&s.tiles.has(next))||waterAt(px,py)||[s.hero,s.fox,...s.objects.filter(isLiveIslandObject)].some(o=>Math.hypot(o.x-px,o.y-py)<.8))return {ok:false,message:'That spot is busy. Try clear grass.'};if(!s.tiles.get(k)?.floor)return {ok:false,message:'Choose a floor or house.'};}
 const tiles=keys.map(k=>[mapped.get(k),s.tiles.get(k)]);keys.forEach(k=>s.tiles.delete(k));tiles.forEach(([k,t])=>s.tiles.set(k,t));
 s.freeParts=new Set([...s.freeParts].map(p=>{const[k,t]=p.split(':');return `${mapped.get(k)||k}:${t}`;}));
 for(const map of [s.gardenTimers,d.damage,d.cooldowns]){const entries=keys.filter(k=>map.has(k)).map(k=>[mapped.get(k),map.get(k)]);keys.forEach(k=>map.delete(k));entries.forEach(([k,v])=>map.set(k,v));}
 for(const name of ['openGates','reinforced','beacons'])s.fortifications[name]=s.fortifications[name].map(k=>mapped.get(k)||k);
 const homes=s.homestead?.homes;if(homes){const entries=keys.filter(k=>homes[k]).map(k=>[mapped.get(k),homes[k]]);keys.forEach(k=>delete homes[k]);entries.forEach(([k,v])=>homes[k]=v);if(s.homestead.location?.id&&mapped.has(s.homestead.location.id))s.homestead.location.id=mapped.get(s.homestead.location.id);}
 for(const k of mapped.values()){const origin=s.homestead?.homes?.[k]?.layout?.origin;if(origin){origin.x+=dx;origin.y+=dy;}}
 for(const resident of s.spiritParty?.residents||[])if(mapped.has(resident.home))resident.home=mapped.get(resident.home);
 if(mapped.has(s.homeAdventure?.homeId))s.homeAdventure.homeId=mapped.get(s.homeAdventure.homeId);
 for(const[id,home]of Object.entries(s.buddyRequests?.homes||{}))if(mapped.has(home))s.buddyRequests.homes[id]=mapped.get(home);
 return {ok:true,message:whole?'Home moved! Rooms and furniture came too.':'Moved! No extra materials used.'};
}
export function turnConstruction(s,k){const t=s.tiles.get(k);if(!t)return {ok:false,message:'Choose a wall or gate.'};if(t.wall!==undefined){t.wall=rotateWall(t.wall);const old=[...s.freeParts].filter(p=>p.startsWith(k+':wall-edge-'));old.forEach(p=>s.freeParts.delete(p));old.forEach(p=>s.freeParts.add(`${k}:wall-edge-${(Number(p.at(-1))+1)%4}`));}else if(t.gate)t.gate=t.gate===2?1:2;else return {ok:false,message:'This piece does not need turning.'};return {ok:true,message:'Turned!'};}
export function removeConstruction(s,d,k,layer){
 const t=s.tiles.get(k);if(!t||t[layer]===undefined)return {ok:false,message:'Choose that piece on the map.'};
 if(layer==='floor'&&Object.keys(t).length>1)return {ok:false,message:'Remove the pieces on this floor first.'};
 if(layer==='wall'&&(t.roof||t.window))return {ok:false,message:'Remove the roof and window first.'};
 if(layer==='gate'&&s.homestead?.homes?.[k])return {ok:false,message:'Keep this home entrance. Use Move home instead.'};
 let units=1,free=s.freeParts.has(`${k}:${layer}`)?1:0;if(layer==='wall'){units=wallDirections(t.wall).length;free+=[...s.freeParts].filter(p=>p.startsWith(k+':wall-edge-')).length;}
 for(const[m,n]of Object.entries(costs[layer]||{}))s.materials[m]+=n*Math.max(0,units-free);
 delete t[layer];for(const p of [...s.freeParts])if(p===`${k}:${layer}`||(layer==='wall'&&p.startsWith(k+':wall-edge-')))s.freeParts.delete(p);
 if(layer==='garden')s.gardenTimers.delete(k);
 if(['wall','gate','tower','frost'].includes(layer)){d.damage.delete(k);d.cooldowns.delete(k);s.fortifications.reinforced=s.fortifications.reinforced.filter(v=>v!==k);s.fortifications.openGates=s.fortifications.openGates.filter(v=>v!==k);}
 if(layer==='lantern')s.fortifications.beacons=s.fortifications.beacons.filter(v=>v!==k);
 if(!Object.keys(t).length)s.tiles.delete(k);return {ok:true,message:'Removed! The materials you used were returned.'};
}
