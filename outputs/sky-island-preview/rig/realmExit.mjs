import {REALMS,REALM_GEAR,normalizeRealmProgress,claimRealm} from './realmState.mjs';
import {realmGuidance} from './realmGuidance.mjs';

// Both exits use the same earned-reward rule. Never grant gear merely for leaving.
export function realmExitResult(state,id,hero){
 const realm=REALMS.find(r=>r.id===id);if(!realm)return {kind:'invalid'};
 const progress=normalizeRealmProgress(state.realmProgress);
 if(progress.done.includes(id))return {kind:'collected',message:'Back on your island. Your treasure is in Backpack → Rare gear.'};
 if(progress.runs[id]?.phase!=='ready')return {kind:'unfinished',message:realmGuidance(state,id,hero).message+' Your progress is saved.'};
 if(Math.hypot(hero.x-3,hero.y-17)>1.8)return {kind:'return',target:{x:3,y:17},message:'Walk back to the entrance to claim your treasure.'};
 if(!claimRealm(state,id,hero))return {kind:'invalid'};
 const gear=REALM_GEAR.find(g=>g.id===realm.reward);
 return {kind:'claimed',reward:gear.id,message:'Treasure received: '+gear.name+'! Backpack → Rare gear → Equip.'};
}
