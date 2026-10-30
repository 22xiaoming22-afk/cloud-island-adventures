import {ISLAND_TASKS} from '../cave/islandTaskContent.mjs';
export {ISLAND_TASKS};
// Reserve small natural clearings; player buildings, monsters and progression stay intact.
export function prepareOutdoorSites(s){s.objects=s.objects.filter(o=>!['tree','rock'].includes(o.type)||!ISLAND_TASKS.some(t=>t.art&&(Math.hypot(o.x-t.x,o.y-t.y)<3.4||t.checkpoints.some(p=>Math.hypot(o.x-p.x,o.y-p.y)<1))));}
const phases=['talk','work','return','ready'];
export function normalizeIslandTasks(raw){const done=ISLAND_TASKS.filter(t=>Array.isArray(raw?.done)&&raw.done.includes(t.id)).map(t=>t.id),task=ISLAND_TASKS.find(t=>t.id===raw?.active?.id&&!done.includes(t.id));return{done,active:task?{id:task.id,phase:phases.includes(raw.active.phase)?raw.active.phase:'talk',...(task.checkpoints?{step:Math.max(0,Math.min(task.checkpoints.length-1,Math.floor(Number(raw.active.step)||0)))}:{})}:null};}
export const taskDefinition=id=>ISLAND_TASKS.find(t=>t.id===id);
export function taskTarget(progress){const a=progress.active,t=taskDefinition(a?.id);if(!t)return null;if(a.phase==='talk'||a.phase==='ready'||a.phase==='return')return {x:t.x,y:t.y};return t.checkpoints?.[a.step||0]||t.to;}
export function acceptTask(s,id){s.islandTasks=normalizeIslandTasks(s.islandTasks);if(s.islandTasks.active||s.islandTasks.done.includes(id)||!taskDefinition(id))return false;s.islandTasks.active={id,phase:'talk'};return true;}
export function speakTask(s,id){const a=s.islandTasks?.active;if(!a||a.id!==id||a.phase!=='talk')return false;a.phase='work';return true;}
export function workTask(s){const a=s.islandTasks?.active,t=taskDefinition(a?.id);if(!t||a.phase==='talk'||a.phase==='ready')return 'Talk to your friend first.';const p=taskTarget(s.islandTasks);if(Math.hypot(s.hero.x-p.x,s.hero.y-p.y)>1.8)return 'Walk closer first.';
 if(a.id==='bridge'){if((s.materials.wood||0)<3&&!s.creative)return 'Bring 3 wood to fix the bridge.';const keys=['13,25','14,25','15,25','16,25','17,25'];if(keys.some(k=>{const v=s.tiles.get(k);return v&&Object.keys(v).some(n=>n!=='floor');}))return 'Clear the bridge path first. Your materials are safe.';if(!s.creative)s.materials.wood-=3;for(const k of keys){if(!s.tiles.get(k)?.floor)s.freeParts.add(k+':floor');s.tiles.set(k,{...(s.tiles.get(k)||{}),floor:true});}a.phase='ready';return 'Bridge repaired! Return for your reward.';}
 if(t.checkpoints){if(a.phase==='return'){a.phase='ready';return t.thanks;}a.step=a.step||0;if(a.step<t.checkpoints.length-1){a.step++;return t.steps[a.step];}a.phase='return';return t.returnText;}
 if(a.phase==='work'){a.phase='return';return a.id==='cub'?'Cloud Pup is following. Walk home together.':'Water collected! Bring it to the flowers.';}
 a.phase='ready';return a.id==='cub'?'Cloud Pup is safely home!':'The flowers are blooming!';
}
export function claimTask(s){const a=s.islandTasks?.active,t=taskDefinition(a?.id);if(!t||a.phase!=='ready'||Math.hypot(s.hero.x-t.x,s.hero.y-t.y)>1.8)return false;s.islandTasks.done.push(a.id);s.islandTasks.active=null;s.materials.wood+=4;s.materials.crystal+=1;return true;}
export function taskWorldDone(s,id){const q=normalizeIslandTasks(s.islandTasks);return q.done.includes(id)||q.active?.id===id&&q.active.phase==='ready';}
