import {connectedHomes,enclosedHome} from '../house-layout.mjs';
import {structureMax} from './fortifications.mjs';

export const homeStops={leaves:{x:17,y:14,name:'Big Tree'},stone:{x:27,y:22,name:'Old Gate'}};
export function normalizeHomeAdventure(raw){
 const started=raw?.started===true,leaves=started&&raw?.leaves===true,stone=leaves&&raw?.stone===true;
 return {started,leaves,stone,homeId:stone&&typeof raw?.homeId==='string'&&/^\d{1,2},\d{1,2}$/.test(raw.homeId)?raw.homeId:null,care:Math.min(20,Math.max(0,Number.isFinite(raw?.care)?raw.care:0)),gatherGrace:Math.min(20,Math.max(0,Number.isFinite(raw?.gatherGrace)?raw.gatherGrace:0)),provoked:raw?.provoked===true};
}
export const adventure=s=>s.homeAdventure??=normalizeHomeAdventure(null);
export function cozyHomes(s){return connectedHomes(s).filter(h=>h.group.length>=9&&enclosedHome(s,h.group)&&s.homestead?.homes[h.id]?.furniture.some(f=>f.kind==='nest'&&f.floor===0&&!f.free));}
export function homeStage(s){const q=adventure(s);return !q.started?'start':!q.leaves?'leaves':!q.stone?'stone':!s.fieldGuide?.includes('bramble-boar')?'guardian':q.homeId?'complete':'home';}
export function collectHomeGift(s,kind){
 if(s.creative||s.homestead?.location||homeStage(s)!==kind)return false;
 const p=homeStops[kind];if(!p||Math.hypot(s.hero.x-p.x,s.hero.y-p.y)>2)return false;
 adventure(s)[kind]=true;adventure(s).gatherGrace=20;return true;
}
export function welcomeFox(s,id){
 if(s.creative||homeStage(s)!=='home'||!cozyHomes(s).some(h=>h.id===id))return false;
 const h=cozyHomes(s).find(h=>h.id===id);
 if(s.homestead?.location?.id!==id&&Math.hypot(s.hero.x-h.x,s.hero.y-h.y)>2)return false;
 adventure(s).homeId=id;adventure(s).care=0;return true;
}
export function foxHome(s){const id=adventure(s).homeId;return id&&cozyHomes(s).find(h=>h.id===id)||null;}
export function homeGatheringSpot(s,d){
 const q=adventure(s);if(!q.started||q.provoked||s.creative||s.homestead?.location||d.phase!=='day')return null;
 const stage=homeStage(s),active=homeStops[stage];
 return Object.values(homeStops).find(p=>(p===active||q.gatherGrace>0)&&Math.hypot(s.hero.x-p.x,s.hero.y-p.y)<=2.5)||null;
}
export function stepGatheringGrace(s,dt){const q=adventure(s);q.gatherGrace=Math.max(0,(q.gatherGrace||0)-dt);if(!Object.values(homeStops).some(p=>Math.hypot(s.hero.x-p.x,s.hero.y-p.y)<=2.5))q.provoked=false;}
export function provokeGathering(s){adventure(s).provoked=true;adventure(s).gatherGrace=0;}
// A small utility reward, never shop coins or a speaking-rescue unlock.
// Do not resurrect broken walls around a creature or seal an escape route.
export function stepHomeCare(s,d,dt){
 const q=adventure(s);if(!q.homeId||s.creative||d.paused||!Number.isFinite(dt)||dt<=0)return;
 q.care=Math.min(20,q.care+Math.min(dt,1));if(q.care<20)return;
 q.care=0;const h=foxHome(s);if(!h)return;
 const key=h.group.find(k=>{const t=s.tiles.get(k),n=d.damage.get(k)||0;return (t.wall!==undefined||t.gate)&&n>0&&n<structureMax(s,k);});
 if(key){const n=d.damage.get(key)-1;if(n>0)d.damage.set(key,n);else d.damage.delete(key);return key;}
}
