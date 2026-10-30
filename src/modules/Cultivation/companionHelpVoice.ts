import {CULTIVATION_QUESTS} from './cultivationContent';
import {CAVE_QUESTS} from './caveContent';
import {HELP_PLACES,helpQuest} from './companionHelp';
import {BUDDY_REQUESTS,speakingMomentFriend} from './buddyRequestContent';
import {ISLAND_TASKS} from './islandTaskContent';
import {REALM_FRIENDS} from './realmContent';
import {islandTaskFriend} from './islandTaskFriends';
import {GUIDED_LESSONS,GUIDED_FRIEND} from './guidedAdventure';
export function helpFriend(placeId:string,friendId:string,owned?:{id:string;name:string;image:string}[],preview=false){
 if(typeof placeId!=='string'||typeof friendId!=='string')return null;
 if(GUIDED_LESSONS.some(l=>l.id===placeId))return friendId===GUIDED_FRIEND.id?GUIDED_FRIEND:null;
 const momentFriend=speakingMomentFriend(placeId);
 if(momentFriend)return momentFriend.id===friendId?momentFriend:null;
 const npc=Object.hasOwn(REALM_FRIENDS,placeId)?REALM_FRIENDS[placeId]:null;
 if(npc)return npc.id===friendId?npc:null;
 const fixed=islandTaskFriend(placeId);
 if(fixed)return fixed.id===friendId?fixed:null;
 // Only care tasks follow the currently owned companion. A made-up place,
 // fixed NPC id or arbitrary query name cannot enter this dynamic branch.
 if(!BUDDY_REQUESTS.some(place=>place.id===placeId))return null;
 const quest=[...CULTIVATION_QUESTS,...CAVE_QUESTS].find(q=>'spirit-'+q.beastName.toLowerCase().replace(/[^a-z0-9]+/g,'-')===friendId);
 const isOwned=Array.isArray(owned)&&owned.some(f=>f?.id===friendId);
 if(!quest||(!preview&&friendId!=='spirit-cloud-fox'&&!isOwned))return null;
 return {id:friendId,name:quest.beastName,image:quest.beastImage};
}
// Resolve both the written task and speaker from local content, not arbitrary
// browser-provided names. No child history is sent with this descriptor.
export function companionHelpVoice(id:string){
 if(typeof id!=='string'||id.length>300)return null;
 const [questId,friendId,...extra]=id.split('--');if(extra.length||!friendId)return null;
 for(const p of [...HELP_PLACES,...ISLAND_TASKS,...BUDDY_REQUESTS,...GUIDED_LESSONS])for(const grade of [1,2,3]){const q=helpQuest(p.id,grade);if(q.id===questId){const friend=helpFriend(p.id,friendId,undefined,true);return friend?{...q,beastName:friend.name,beastImage:friend.image,location:p.name}:null;}}
 return null;
}
