import {CAVE_QUESTS,CAVE_ID,caveQuest,CAVES} from '@/modules/Cultivation/caveContent';
import {completeCultivationQuest,type SaveData} from '@/modules/Save/storage';
import {HELP_QUEST_IDS} from '@/modules/Cultivation/companionHelp';
export function completeCaveRescue(save:SaveData,grade:number,cave=CAVE_ID){if(![1,2,3].includes(grade)||!CAVES.some(c=>c.id===cave&&!('dungeon' in c)))throw Error('Unknown cave story');const quest=caveQuest(grade,cave);const already=CAVE_QUESTS.some(q=>q.beastName===quest.beastName&&(save.cultivation.completed[q.id]||0)>0),coins=already?4:8,next=completeCultivationQuest(save,quest.id,quest.reward.name);return{save:{...next,missions:{...next.missions,inventory:{...next.missions.inventory,'Poké Coin':(next.missions.inventory['Poké Coin']||0)+coins}}},coins};}
const caveCount=(s:SaveData)=>CAVE_QUESTS.reduce((n,q)=>n+(Number.isSafeInteger(s.cultivation?.completed?.[q.id])?Math.max(0,Math.min(100000,s.cultivation.completed[q.id])):0),0);
const caveCredit=(s:SaveData)=>CAVES.reduce((total,c)=>{const n=CAVE_QUESTS.filter(q=>q.beastName===c.spirit.name).reduce((n,q)=>n+Math.max(0,Math.min(100000,s.cultivation.completed[q.id]||0)),0);return total+(n?4+n*4:0);},0);
// Composition-level merge: protect a rescue made in another local window,
// while keeping a room edit, purchase or settings change from this window.
export function mergeCaveExternalProgress(current:SaveData,latest:SaveData|null):SaveData{
 if(!latest)return current;const oldCount=caveCount(current),newCount=caveCount(latest),ids=new Set([...CAVE_QUESTS.map(q=>q.id),...HELP_QUEST_IDS]);
 const newSpeech=latest.cultivation?.recentQuestIds?.some(id=>ids.has(id))&&(latest.learning?.attempts||0)>(current.learning?.attempts||0);
 if(newCount<=oldCount&&!newSpeech)return current;
 const completed={...current.cultivation.completed};for(const q of CAVE_QUESTS)if((latest.cultivation.completed[q.id]||0)>(completed[q.id]||0))completed[q.id]=latest.cultivation.completed[q.id];
 const inventory={...current.cultivation.inventory};for(const quest of CAVE_QUESTS){const reward=quest.reward.name;if((latest.cultivation.inventory[reward]||0)>(inventory[reward]||0))inventory[reward]=latest.cultivation.inventory[reward];}
 const words={...current.cultivation.targetWordEncounters};for(const word of Object.keys(latest.cultivation.targetWordEncounters))words[word]=Math.max(words[word]||0,latest.cultivation.targetWordEncounters[word]||0);
 const delta=Math.max(0,caveCredit(latest)-caveCredit(current));
 return{...current,learning:latest.learning,learner:latest.learner,cultivation:{...current.cultivation,completed,inventory,targetWordEncounters:words,recentQuestIds:[...new Set([...latest.cultivation.recentQuestIds,...current.cultivation.recentQuestIds])].slice(0,12)},missions:{...current.missions,inventory:{...current.missions.inventory,'Poké Coin':(current.missions.inventory['Poké Coin']||0)+delta}}};
}
