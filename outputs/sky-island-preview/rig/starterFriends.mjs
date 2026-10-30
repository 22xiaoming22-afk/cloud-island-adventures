import {inStarterClearing} from './homeSafety.mjs';
// Presentation only: no completed quests, owned friends or rewards are removed.
export function starterFriendFocus(state,held=null){
 if(!state?.hero||!inStarterClearing(state.hero.x,state.hero.y))return null;
 if(state.islandTasks?.active?.id)return state.islandTasks.active.id;
 if(held)return held;
 const tasks=state.islandTasks?.done||[],help=state.companionHelp?.done||[];
 return ['cub','bridge','garden'].find(id=>!tasks.includes(id))||['home','water','shade'].find(id=>!help.includes(id))||'none';
}
// Simplify the active objective, never remove a friend's body when the child
// crosses an invisible radius. Visibility is decided by actual painted bounds.
export function starterFriendVisible(){return true;}
export function starterSkyPatrols(flight){return flight.foes;}
