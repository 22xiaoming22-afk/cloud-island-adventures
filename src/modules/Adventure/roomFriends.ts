import {CULTIVATION_QUESTS} from '@/modules/Cultivation';
import {CAVE_QUESTS} from '@/modules/Cultivation/caveContent';
import type {RoomCompanion} from '@/modules/Room/SharedRoom';
import {withRoomMotion} from './roomCompanionMotion';

const images:Record<string,string>={
 'Cloud Fox':'/assets/room/companions/cloud-fox-v2.png','Moon Bunny':'/assets/room/companions/moon-bunny-v2.png',
 'Leaf Deer':'/assets/room/companions/leaf-deer-v2.png','Fire Bird':'/assets/room/companions/fire-bird-v2.png','Bamboo Panda':'/assets/room/companions/bamboo-panda-v2.png',
 'Lantern Lynx':'/assets/room/companions/lantern-lynx-v2.png','River Turtle':'/assets/room/companions/river-turtle-v2.png','Cloud Pup':'/assets/room/companions/cloud-pup-v2.png',
 'Stone Cub':'/assets/room/companions/stone-cub-v2.png','Dew Frog':'/assets/room/companions/dew-frog-v2.png','Star Cat':'/assets/room/companions/star-cat-v2.png',
 'Wind Crane':'/assets/room/companions/wind-crane-v2.png','Peach Panda':'/assets/room/companions/peach-panda-v2.png','Pearl Koi':'/assets/room/companions/pearl-koi-v2.png',
 'Snow Lamb':'/assets/room/companions/snow-lamb-v2.png','Amber Beetle':'/assets/room/companions/amber-beetle-v2.png','Plum Turtle':'/assets/room/companions/plum-turtle-v2.png',
 'Mist Otter':'/assets/room/companions/mist-otter-v2.png','Jade Owl':'/assets/room/companions/jade-owl-v2.png',
};
export function roomFriends(completed:Record<string,number>,caveFriends:readonly string[]=[]):RoomCompanion[]{
 const friends=[...CULTIVATION_QUESTS,...CAVE_QUESTS].filter(q=>(completed[q.id]??0)>0||(CAVE_QUESTS.includes(q)&&q.grade===1&&caveFriends.includes(q.beastName==='Glowtail'?'spirit:glowtail':`spirit:${q.id}`)))
  .filter((q,index,list)=>list.findIndex(other=>other.beastName===q.beastName)===index)
  .map(q=>({id:q.beastName==='Glowtail'?'spirit:glowtail':`spirit:${q.id}`,name:q.beastName,image:images[q.beastName]??q.beastImage,world:'Immortal' as const,blendDarkBackground:q.beastName==='Snow Lamb'}));
 const guest:RoomCompanion[]=friends.some(friend=>friend.name==='Cloud Fox')?[]:[{id:'guest:cloud-fox',name:'Cloud Fox',image:'/assets/room/companions/cloud-fox-v2.png',world:'Immortal'}];
 return [...friends,...guest].map(withRoomMotion);
}
