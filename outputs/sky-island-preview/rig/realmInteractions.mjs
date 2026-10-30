import {ISLAND_TASKS} from './islandTasks.mjs';
import {REALM_FRIENDS} from '../cave/realmContent.mjs';
import {pictureSealHit} from './sealPuzzle.mjs';
import {realmGardenHit,realmGardenPosition} from './realmGarden.mjs';
import {levelRealmQuestions} from '../cave/levelRealmQuestions.mjs';
export {REALM_FRIENDS};
export function realmBuddy(s){return s.backpack?.spirits?.find(f=>f.id===s.spiritParty?.follower)||{id:'spirit-cloud-fox',name:'Cloud Fox'};}
export function realmQuestion(id,grade=1,level){const task=ISLAND_TASKS.find(t=>t.id===id),g=Math.max(1,Math.min(3,Math.floor(Number(grade)||1)));if(!task)return null;const authored=Number.isInteger(level)&&level>=1&&level<=10?levelRealmQuestions[id]?.[level-1]:null;return {...(authored||{opening:task.opening,prompt:task.prompts[g-1][0],clue:task.prompts[g-1][2]}),friend:REALM_FRIENDS[id].name};}
export function realmFriendPosition(realm,progress,hero,followingPosition){const phase=progress.done?.includes(realm.id)?'done':progress.runs[realm.id]?.phase,first=realm.goals[0];if(realm.id==='mist-trail'&&phase!=='talk'&&hero){if(Number.isFinite(followingPosition?.x)&&Number.isFinite(followingPosition?.y))return{x:followingPosition.x,y:followingPosition.y};return{x:hero.x+1,y:hero.y};}return{x:first.x+.5,y:first.y-.5};}
export function realmClickTarget(mx,my,point,scale,realm,progress,visible,hero,followingPosition){const phase=progress.done?.includes(realm.id)?'done':progress.runs[realm.id]?.phase,first=realm.goals[0],goal=phase==='talk'?first:phase==='work'?realm.goals[progress.runs[realm.id].step]:{x:3,y:17},friend=realmFriendPosition(realm,progress,hero,followingPosition);
 const friendTarget=()=>{if(!(['talk','work','ready'].includes(phase)||progress.done?.includes(realm.id))||!visible(friend))return null;const p=point(friend.x,friend.y);return Math.abs(mx-p.x)<48*scale&&my>p.y-90*scale&&my<p.y+18*scale?{kind:'friend',...friend}:null;};
 const friendHit=friendTarget();
 // A following friend's upper body can project over an earlier ground goal.
 // Treat that as the friend; reserve the shared feet area for ground actions.
 if(friendHit&&(phase==='talk'||my<point(friend.x,friend.y).y-22*scale))return friendHit;
 if(realm.id==='sky-seals'&&phase==='work')for(const[index,g]of realm.goals.entries()){if(!visible(g))continue;const p=point(g.x,g.y);if(pictureSealHit(mx,my,p,scale))return{kind:'seal',index,...g};}
 const garden=realmGardenPosition(realm);if(garden&&visible(garden)){const bed=realmGardenHit(mx,my,point,scale,realm,progress);if(bed)return bed;}
 if(visible(goal)){const p=point(goal.x,goal.y);if(Math.abs(mx-p.x)<35*scale&&Math.abs(my-p.y)<22*scale)return{kind:phase==='ready'?'exit':'goal',...goal};}
 if(friendHit)return friendHit;
 const exit={x:3,y:17},p=point(exit.x,exit.y);if(visible(exit)&&Math.abs(mx-p.x)<40*scale&&my>p.y-15*scale&&my<p.y+40*scale)return{kind:'exit',...exit};return null;
}
