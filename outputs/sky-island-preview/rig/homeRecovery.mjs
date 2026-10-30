import {maxHeroHp} from './speakingHealth.mjs';
import {indoorLayout} from '../house-layout.mjs';

export const HOME_HEAL_SECONDS=3;
export function createHomeRecovery(){
 let elapsed=0,owner=null,homeId=null;
 const reset=()=>{elapsed=0;owner=null;homeId=null;};
 return {reset,inspect:()=>({elapsed,homeId}),step(s,dt,{open=false,paused=false,hidden=false,blocked=false}={}){
  const l=s?.homestead?.location,home=l?.kind==='house'&&s.homestead.homes?.[l.id];
  const inside=home&&Number.isInteger(l.floor)&&l.floor>=0&&l.floor<home.floors&&indoorLayout(home).cells.some(p=>Math.abs(p.x-l.x)<=.5&&Math.abs(p.y-l.y)<=.5);
  if(!open||!inside||paused||hidden||blocked||!Number.isInteger(s.hp)||s.hp<=0||s.hp>=maxHeroHp(s)||!Number.isFinite(dt)||dt<=0){reset();return 0;}
  if(owner!==s||homeId!==l.id){reset();owner=s;homeId=l.id;}
  // Hidden tabs and long frame gaps never grant catch-up healing.
  elapsed+=Math.min(.1,dt);
  if(elapsed+1e-8<HOME_HEAL_SECONDS)return 0;
  elapsed=0;s.hp=Math.min(maxHeroHp(s),s.hp+1);return 1;
 }};
}
