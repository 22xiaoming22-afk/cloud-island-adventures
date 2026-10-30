import {BUDDY_REQUESTS,SPEAKING_MOMENT_IDS,speakingMomentFriend} from '../cave/buddyRequestContent.mjs';
import {connectedHomes,enclosedHome} from '../house-layout.mjs';
import {chooseResident} from '../spirits.mjs';
const validFriend=id=>typeof id==='string'&&/^(spirit|island)-[a-z0-9-]{1,90}$/.test(id);
export function normalizeBuddyRequests(raw){
 const count=Number.isSafeInteger(raw?.count)?Math.max(0,Math.min(100000,raw.count)):0,homes={};
 for(const[id,home]of Object.entries(raw?.homes||{}).slice(0,300))if(validFriend(id)&&typeof home==='string'&&/^\d{1,3},\d{1,3}$/.test(home))homes[id]=home;
 const a=raw?.active,active=a&&BUDDY_REQUESTS.some(r=>r.id===a.id)&&validFriend(a.friend)&&['talk','work'].includes(a.phase)?{id:a.id,friend:a.friend,phase:a.phase}:null;
 // Keep pending answers/actions, but migrate the visitor identity consistently.
 if(active){const visitor=speakingMomentFriend(active.id);if(visitor)active.friend=visitor.id;}
 const momentsDone=[...new Set(Array.isArray(raw?.momentsDone)?raw.momentsDone.filter(id=>SPEAKING_MOMENT_IDS.includes(id)):[])];
 const recent=Array.isArray(raw?.momentRecent)?raw.momentRecent.filter(id=>SPEAKING_MOMENT_IDS.includes(id)).slice(-10):[];
 const cycle=Number.isSafeInteger(raw?.momentCycle)?Math.max(0,Math.min(100000,raw.momentCycle)):0;
 return{count,wait:Number.isFinite(raw?.wait)?Math.max(0,Math.min(300,raw.wait)):180,active,homes,...(momentsDone.length?{momentsDone}:{}),...(recent.length?{momentRecent:recent}:{}),...(cycle?{momentCycle:cycle}:{})};
}
export const buddyState=s=>s.buddyRequests??=normalizeBuddyRequests();
export function stepBuddyWait(s,dt,active){const q=buddyState(s);if(active&&!q.active&&Number.isFinite(dt)&&dt>0)q.wait=Math.max(0,q.wait-Math.min(dt,.1));return q.wait;}
export function requestForBuddy(s,friend){const q=buddyState(s);if(q.active||q.wait>0||!validFriend(friend))return null;let id=['care-snack','care-rest','care-house'][q.count%3];if(id==='care-house'&&(q.homes[friend]||friend!=='spirit-cloud-fox'&&(s.spiritParty?.residents?.length||0)>=3))id='care-snack';return BUDDY_REQUESTS.find(r=>r.id===id);}
export function beginBuddyRequest(s,id,friend){const q=buddyState(s);if(q.active||!BUDDY_REQUESTS.some(r=>r.id===id)||!validFriend(friend))return false;if(q.momentsDone?.length===SPEAKING_MOMENT_IDS.length){if(q.momentRecent?.includes(id))return false;q.momentsDone=[];q.momentCycle=(q.momentCycle||0)+1;}if(q.momentsDone?.includes(id))return false;q.active={id,friend,phase:'talk'};return true;}
export function answerBuddyRequest(s,id,friend){const q=buddyState(s),a=q.active;if(!a||a.phase!=='talk'||a.id!==id||a.friend!==friend)return false;a.phase='work';if(SPEAKING_MOMENT_IDS.includes(id)){q.momentsDone=[...new Set([...(q.momentsDone||[]),id])];q.momentRecent=[...(q.momentRecent||[]),id].slice(-10);}return true;}
export function skipBuddyRequest(s){const q=buddyState(s);q.active=null;q.wait=180;}
export function finishBuddyRequest(s){const q=buddyState(s),a=q.active;if(!a||a.phase!=='work')return false;
 if(a.id==='care-house')return false;if(SPEAKING_MOMENT_IDS.includes(a.id)&&s.materials){s.materials.wood+=2;s.materials.crystal+=1;}q.count++;q.wait=[180,240,300][q.count%3];q.active=null;return a.id;
}
export function buddyHomes(s){return connectedHomes(s).filter(h=>h.group.length>=9&&enclosedHome(s,h.group));}
export function finishBuddyHouse(s,homeId){const q=buddyState(s),a=q.active;if(!a||a.id!=='care-house'||a.phase!=='work'||q.homes[a.friend])return false;
 const home=buddyHomes(s).find(h=>h.id===homeId);if(!home||s.homestead?.location?.id!==home.id&&Math.hypot(s.hero.x-home.x,s.hero.y-home.y)>2)return false;
 if(a.friend!=='spirit-cloud-fox'&&!chooseResident(s,a.friend,home.id))return false;
 q.homes[a.friend]=home.id;q.count++;q.wait=[180,240,300][q.count%3];q.active=null;return true;
}
