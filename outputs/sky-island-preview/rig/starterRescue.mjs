import {normalizeStarter,reduceStarter} from '../cave/starterJourney.mjs';
import {normalizeGuided,GUIDED_LESSONS} from '../cave/guidedAdventure.mjs';
import {acceptTask,speakTask,workTask,claimTask} from './islandTasks.mjs';
function withHero(state,at,work){const before=state.hero;state.hero={...at};try{return work();}finally{state.hero=before;}}
export function beginStarterRescue(state){const p=normalizeStarter(state.starterJourney);if(p.phase!=='results')return false;const practice=state.islandTasks?.done?.includes('cub')||!!state.islandTasks?.active&&state.islandTasks.active.id!=='cub';state.starterJourney=reduceStarter(p,{type:'startRescue',practice});return true;}
export function prepareStarterPlan(state){const p=normalizeStarter(state.starterJourney);if(p.phase!=='plan')throw Error('Follow the footprints first.');if(state.islandTasks?.done?.includes('cub')||state.islandTasks?.active&&state.islandTasks.active.id!=='cub'){state.starterJourney={...p,rescuePractice:true};return true;}if(p.rescuePractice)return true;if(!state.islandTasks?.active&&!acceptTask(state,'cub'))throw Error('Your current task is safe. Please try again.');return state.islandTasks.active.phase==='talk';}
// Caller must first verify the real speaking frame's origin/source/nonce/slot.
export function recordStarterPlan(state){const p=normalizeStarter(state.starterJourney);if(p.phase!=='plan')return false;if(!p.rescuePractice){if(state.islandTasks?.active?.id==='cub'){if(state.islandTasks.active.phase==='talk')speakTask(state,'cub');}else p.rescuePractice=true;}state.starterJourney=reduceStarter(p,{type:'planSpoken'});return true;}
export function finishStarterLesson(state,id){const p=normalizeStarter(state.starterJourney),lesson=GUIDED_LESSONS[p.lessonIndex];if(p.phase!=='guided'||lesson.id!==id||!p.spoken[id])return false;state.starterJourney=reduceStarter(p,{type:'nextLesson'});const g=normalizeGuided(state.guidedAdventure);g.chosen=true;if(!g.done.includes(id))g.done.push(id);state.guidedAdventure=g;return true;}
export function starterRescueStep(state,type){const p=normalizeStarter(state.starterJourney);if(p.phase!==({found:'find',home:'return',gift:'gift'})[type])return false;
 if(!p.rescuePractice){const task=state.islandTasks?.active;if(state.islandTasks?.done?.includes('cub'))p.rescuePractice=true;
  else if(task?.id!=='cub')throw Error('Your island task changed. Return to your island to continue it.');
  else if(type==='found'){if(task.phase==='talk')throw Error('Talk to Moon Bunny first.');if(task.phase==='work')withHero(state,{x:20,y:14},()=>workTask(state));}
  else if(type==='home'){if(!['return','ready'].includes(task.phase))throw Error('Find the pup first.');if(task.phase==='return')withHero(state,{x:9,y:12},()=>workTask(state));}
  else if(type==='gift'&&(task.phase!=='ready'||!withHero(state,{x:9,y:12},()=>claimTask(state))))throw Error('Bring your friend home first.');
 }
 state.starterJourney=reduceStarter(p,{type});if(type==='gift'){state.hero={x:7,y:9};state.fox={x:6,y:10};}return true;
}
