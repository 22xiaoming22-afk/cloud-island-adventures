import {isFamilyRoom} from '../../../outputs/sky-island-preview/house-layout.mjs';
import {normalizeHomestead} from '../../../outputs/sky-island-preview/homestead.mjs';
// Server adapter; private worker RPCs are not exposed to the player. Persist portable
// JSON rather than a browser's save or a process-specific binary serialization.
import {applyWorldIntent,freshServerWorld} from './world-engine.mjs';
import {decodeSave,encodeSave,validateSaveSnapshot} from '../../../outputs/sky-island-preview/persistence.mjs';
import {ISLAND_WALK_SPEED} from '../../../outputs/sky-island-preview/rig/steering.mjs';
import {realmLayout} from '../../../outputs/sky-island-preview/rig/realmState.mjs';
import {caveLayout,CAVE_WALK_SPEED} from '../../../outputs/sky-island-preview/cave/caveEngine.mjs';
import {gearCatalog,syncRoomWeapon,normalizeBackpack} from '../../../outputs/sky-island-preview/equipment.mjs';
import {snowLayout,newSnowHallRun} from '../../../outputs/sky-island-preview/cave/snowIsland.mjs';
import {makeWorldDelta} from '../../../outputs/sky-island-preview/rig/worldDelta.mjs';

function packSceneRun({layout,discovered,guard,damageRoll,...run}){
 void layout;void guard;void damageRoll;
 return {...run,discovered:[...discovered]};
}
function unpackScene(cave){
 if(!cave)return null;
 const layout=cave.snow?(cave.hall?newSnowHallRun().layout:snowLayout()):cave.realm?realmLayout(cave.id):caveLayout(cave.id);
 return {...cave,run:{...cave.run,moveSpeed:cave.snow?ISLAND_WALK_SPEED:CAVE_WALK_SPEED,layout,discovered:new Set(cave.run.discovered)},
  ...(cave.outside?{outside:{...cave.outside,moveSpeed:ISLAND_WALK_SPEED,layout:snowLayout(),discovered:new Set(cave.outside.discovered)}}:{})};
}
export function packWorld(world){
 const {state,defense,cave,...meta}=world;
 const island=JSON.parse(encodeSave(state,defense,new Date(0)));
 // The legacy exporter intentionally removes transient combat actors. A live
 // authoritative checkpoint must retain those and reconnect projectile targets.
 island.world.objects=state.objects;island.defense.shots=defense.shots.map(shot=>({...shot,target:shot.target.id}));
 let savedCave=null;
 if(cave){const {run,outside,...scene}=cave;savedCave={...scene,run:packSceneRun(run),...(outside?{outside:packSceneRun(outside)}:{})};}
 return {...meta,island,cave:savedCave};
}
function worldWithCurrentHomes(world){
 if(!Object.values(world?.homestead?.homes||{}).some(home=>isFamilyRoom(home)&&home.roomFormat!==24))return world;
 return {...world,homestead:normalizeHomestead(world.homestead)};
}
export function unpackWorld(snapshot){
 if(snapshot?.version!==1)throw Error('unsupported_snapshot');
 const {version,last,nextStep,nextHit,island,cave}=snapshot;
 const {world:w,defense:d}=validateSaveSnapshot(JSON.stringify(island));
 const state={...worldWithCurrentHomes(w),tiles:new Map(w.tiles),freeParts:new Set(w.freeParts),gardenTimers:new Map(w.gardenTimers)};
 const actors=new Map(w.objects.map(o=>[o.id,o]));
 const defense={...d,cooldowns:new Map(d.cooldowns),damage:new Map(d.damage),shots:d.shots.map(p=>({...p,target:actors.get(p.target)})).filter(p=>p.target)};
 return {version,last,nextStep,nextHit,...(Array.isArray(snapshot.buildHistory)?{buildHistory:snapshot.buildHistory}:{}),...(snapshot.flight?{flight:snapshot.flight}:{}),...(snapshot.trailFinds?{trailFinds:structuredClone(snapshot.trailFinds)}:{}),combat:snapshot.combat??{immune:0,shots:[]},state,defense,cave:unpackScene(cave)};
}
export function bindWorldRoom(s,room){
 const previous=s.backpack,accessories=(room.unlockedAccessoryIds||[]).filter(id=>gearCatalog.has(id)).map(id=>({...gearCatalog.get(id),id}));
 const avatars=(room.unlockedAvatarIds||[]).filter(id=>gearCatalog.has(id)).map(id=>({...gearCatalog.get(id),id}));
 const backpack=normalizeBackpack({...previous,format:'cloudhaven-room-link',version:1,slot:'1',coins:previous?.coins??0,accessories,avatars,equippedWeapon:room.accessories?.hand||null});
 s.backpack=backpack;syncRoomWeapon(s,previous,backpack);
}
// Undo history stays private; the HUD only needs to know if a change exists.
export function visibleWorldSnapshot({buildHistory,live,...snapshot}){
 void live;
 const w=snapshot.island?.world;
 const updated=worldWithCurrentHomes(w);
 if(w!==updated)snapshot.island={...snapshot.island,world:updated};
 return {...snapshot,canUndoBuild:!!buildHistory?.length};
}
// io.load and io.commit are bound to a verified user and session outside this function.
export async function executeWorld(io,{requestId,revision,command},{delta=false}={}){
 const row=await io.load();if(row.error)return row;
 const commit=checkpoint=>io.commit(requestId,revision,row.roomRevision,command,checkpoint);
 if(revision!==row.revision)return commit(null); // ask DB about an earlier receipt before reporting conflict
 let world;
 try{
  if(row.snapshot)world=unpackWorld(row.snapshot);
  else{world=freshServerWorld(row.nowMs);
   if(row.seed){if(String(row.seed.slot)!=='1'||(row.seed.world?.backpack?.slot!=null&&String(row.seed.world.backpack.slot)!=='1'))return{error:'migration_review'};
    const restored=decodeSave(JSON.stringify(row.seed));world.state=restored.state;world.defense=restored.defense;
   }
  }
  bindWorldRoom(world.state,row.room);
 }catch{return {error:'migration_review'};}
 if(command?.kind==='enter_world'&&Object.keys(command).length===1){
  if(row.revision!==0)return {error:'already_initialized'};
 }else{
  if(!row.snapshot)return {error:'not_initialized'};
  const result=applyWorldIntent(world,command,row.nowMs);if(!result.ok)return {error:result.reason};world=result.next;
 }
 const snapshot=packWorld(world),receipt=await commit(snapshot);
 if(receipt.ok&&receipt.replayed===false&&receipt.revision===revision+1){
  // This exact checkpoint committed. No extra authenticated HTTP round trip.
  const visible=visibleWorldSnapshot(snapshot);
  if(delta&&row.snapshot){
   const patch=makeWorldDelta(visibleWorldSnapshot(row.snapshot),visible,revision);
   if(patch)return {...receipt,delta:patch};
  }
  return {...receipt,snapshot:visible};
 }
 return receipt; // A replay must read the latest state, not a newly simulated one.
}
