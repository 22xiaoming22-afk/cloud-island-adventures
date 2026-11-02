import {CAVES,normalizeCaveProgress} from '../cave/caveContent.mjs';
import {REALMS,REALM_FRIENDS,REALM_GEAR} from '../cave/realmContent.mjs';
import {ISLAND_TASKS,normalizeIslandTasks,taskTarget} from './islandTasks.mjs';
import {normalizeRealmProgress} from './realmState.mjs';
import {BUDDY_REQUESTS} from '../cave/buddyRequestContent.mjs';
import {normalizeBuddyRequests} from './buddyRequests.mjs';
import {islandTaskFriend} from '../cave/islandTaskFriends.mjs';
import {normalizeSnowProgress,SNOW_GATE} from '../cave/snowIsland.mjs';

const shortTasks={
 cub:{name:'Find Cloud Pup',description:'Moon Bunny asks you to bring the lost pup home.'},
 bridge:{name:'Fix the bridge',description:'Help Stone Cub repair the little bridge.'},
 garden:{name:'Water the flowers',description:'Help Leaf Deer water the dry flowers.'},
};
const realmNames={
 'mist-trail':'Help Cloud Pup',
 'waterfall-garden':'Help Moss Raccoon',
 'sky-seals':'Open the star chest',
};
const realmStarts={
 'mist-trail':'Follow the blue flowers through the forest.',
 'waterfall-garden':'Find the garden behind the waterfall.',
 'sky-seals':'Find Sun, Moon, and Star in the stone room.',
};
const labels={new:'Go help',doing:'Keep going',reward:'Get my gift',done:'Visit'};
const position=p=>({x:p.x,y:p.y});
const cultivationPicture=image=>typeof image==='string'&&/^\/assets\/cultivation\/[a-zA-Z0-9_/-]+\.(png|webp)$/.test(image)?image:null;

function activeBuddyEntry(state){
 const active=normalizeBuddyRequests(state?.buddyRequests).active;
 if(!active)return null;
 const request=BUDDY_REQUESTS.find(value=>value.id===active.id);
 const roster=Array.isArray(state?.backpack?.spirits)?state.backpack.spirits:[];
 const friend=roster.find(value=>value?.id===active.friend)||(active.friend==='spirit-cloud-fox'?{id:active.friend,name:'Cloud Fox',image:'/assets/cultivation/cloud-fox.png'}:null);
 if(!friend)return null;
 const name=typeof friend.name==='string'&&friend.name.trim()?friend.name:'Your friend';
 const image=cultivationPicture(friend.image)||CAVES.find(cave=>cave.spirit.id===friend.id)?.spirit.image||(friend.id==='spirit-cloud-fox'?'/assets/cultivation/cloud-fox.png':null),goal=[state?.fox,state?.hero].find(value=>Number.isFinite(value?.x)&&Number.isFinite(value?.y))||{x:0,y:0};
 return {
  id:active.id,kind:'buddy',name:request.name,
  description:name+': '+(active.phase==='talk'?request.opening:request.action),
  friend:{id:friend.id,name},image,...(image?{}:{picture:'friend'}),
  status:'doing',action:'buddy',label:'See my friend',target:position(goal),
 };
}

function taskDescription(task,active,status){
 const friend=islandTaskFriend(task.id);
 if(status==='done')return task.id==='cub'?'Cloud Pup is home and safe.':task.thanks;
 if(status==='reward')return 'Go back to '+friend.name+' for your gift.';
 if(!active)return shortTasks[task.id].description;
 if(active.phase==='talk')return 'Tell '+friend.name+' your plan.';
 if(active.phase==='return')return task.id==='cub'?'Walk home with Cloud Pup.':task.id==='garden'?'Bring water back to the flowers.':'Return to the bridge.';
 return task.action;
}

// A read-only view of this island's existing records. Browsing never accepts,
// completes, rewards, or writes a mission, and never reads another save slot.
export function questEntries(state={},{speaking=true}={}){
 const tasks=normalizeIslandTasks(state?.islandTasks);
 const caves=normalizeCaveProgress(state?.caveAdventure);
 const realms=normalizeRealmProgress(state?.realmProgress);
 const friends=new Set(Array.isArray(state?.backpack?.spirits)?state.backpack.spirits.map(friend=>friend?.id):[]);
 const entries=[];
 const snow=normalizeSnowProgress(state?.snowIsland);
 for(const id of Object.keys(shortTasks)){
  const task=ISLAND_TASKS.find(value=>value.id===id),copy=shortTasks[id],friend=islandTaskFriend(id);
  const active=tasks.active?.id===id?tasks.active:null;
  const status=tasks.done.includes(id)?'done':active?.phase==='ready'?'reward':active?'doing':'new';
  entries.push({
   id,kind:'task',name:copy.name,description:taskDescription(task,active,status),
   image:friend.image,friend:{id:friend.id,name:friend.name},
   status,action:'task',label:labels[status],target:position(active?taskTarget(tasks):task),
   reward:{type:'materials',name:'4 wood + 1 crystal',wood:4,crystal:1},
  });
 }
 for(const cave of CAVES){
  if(cave.dungeon){const done=caves.clearedDungeons?.includes(cave.id);entries.push({id:cave.id,kind:'cave',name:cave.name,description:done?'You beat the boss! Play again.':'Fight 3 monsters. Then meet Crystal King.',image:cave.spirit.image,status:done?'done':'new',action:'cave',label:done?'Replay':'Enter cave',target:position(cave),reward:{type:'materials',name:'8 stone + 12 crystal',stone:8,crystal:12}});continue;}
  const done=caves.rescued.includes(cave.id)||friends.has(cave.spirit.id),status=done?'done':'new';
  entries.push({
   id:cave.id,kind:'cave',name:'Save '+cave.spirit.name,
   description:done?cave.spirit.name+' is safe with your friends.':'Find '+cave.spirit.name+' in '+cave.name+'.',
   image:cave.spirit.image,status,action:'cave',label:labels[status],target:position(cave),
   reward:{id:cave.spirit.id,type:'friend',name:cave.spirit.name+' joins you',image:cave.spirit.image},
  });
 }
 for(const realm of REALMS){
  const run=realms.runs[realm.id],friend=REALM_FRIENDS[realm.id];
  // Visiting an entrance or completing the old outdoor task is not the same
  // as finishing the maze and claiming its rare gear at the maze's exit.
  const status=realms.done.includes(realm.id)?'done':run?.phase==='ready'?'reward':run?'doing':'new';
  const entrance=ISLAND_TASKS.find(task=>task.id===realm.id),gear=REALM_GEAR.find(item=>item.id===realm.reward);
  const description=status==='done'?'Your special gift is already yours.':status==='reward'?'Go to the maze exit to get your special gift.':run?.phase==='work'?realm.steps[run.step]:realmStarts[realm.id];
  entries.push({
   id:realm.id,kind:'realm',name:realmNames[realm.id],description,
   image:friend.image,scene:realm.scene,status,action:'realm',label:labels[status],target:position(entrance),
   reward:{id:gear.id,type:gear.type,name:gear.name,image:gear.image},
  });
 }
 entries.push({id:'snow-island',kind:'realm',name:'Snow Island',description:snow.bossCleared?'Visit the snowy island again.':'Explore the snow. Find Ice Wolf and Snow King.',image:'/assets/cultivation/snow-island/snow-king-v1.png',crop:{columns:2,rows:2,column:0,row:0},status:snow.bossCleared?'done':snow.visited?'doing':'new',action:'realm',label:'Visit Snow Island',target:{...SNOW_GATE},reward:{type:'materials',name:'20 crystal + 10 stone',stone:10,crystal:20}});
 const buddy=activeBuddyEntry(state);
 if(buddy)entries.push(buddy);
 return speaking?entries:entries.filter(entry=>entry.id==='snow-island'||entry.kind==='cave'&&CAVES.some(cave=>cave.id===entry.id&&cave.dungeon));
}

export function questCounts(entries=[]){
 const counts={new:0,doing:0,reward:0,done:0,total:0};
 for(const entry of entries)if(Object.hasOwn(labels,entry?.status)){counts[entry.status]++;counts.total++;}
 return counts;
}

// Give a first-time player one useful next step, not nine competing goals.
export function recommendedQuest(entries=[]){
 return entries.find(entry=>entry.status==='reward')
  ||entries.find(entry=>entry.kind==='buddy'&&entry.status==='doing')
  ||entries.find(entry=>entry.status==='doing')
  ||entries.find(entry=>entry.kind==='task'&&entry.id==='cub'&&entry.status==='new')
  ||entries.find(entry=>entry.status==='new')||null;
}
