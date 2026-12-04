import {CULTIVATION_QUESTS} from '@/modules/Cultivation/cultivationContent';
import {palaceQuestsForLevel} from '@/modules/Cultivation/leveledContent';
import {CAVES,leveledCaveQuest} from '@/modules/Cultivation/caveContent';
import {HELP_PLACES,leveledHelpQuest} from '@/modules/Cultivation/companionHelp';
import {ISLAND_TASKS} from '@/modules/Cultivation/islandTaskContent';
import {BUDDY_REQUESTS} from '@/modules/Cultivation/buddyRequestContent';
import {guidedLesson} from '@/modules/Cultivation/guidedAdventure';
import {isSpeakingLevel} from './speakingLevels';

const islandIds=new Set([...HELP_PLACES,...ISLAND_TASKS,...BUDDY_REQUESTS].map(scene=>scene.id));
const caveIds=new Set(CAVES.filter(cave=>!('dungeon' in cave)).map(cave=>cave.id));

/** Server resolves the authored problem before reading a wallet or grading. */
export function coinMission(id:string){
 if(id.length>128)return null;
 const match=/^(palace|cave|island|guided)-([a-z0-9][a-z0-9-]*)-level-(2a|10|[1-9])$/.exec(id);
 if(!match)return null;
 const [,world,scene,n]=match,level=n==='2a'?2.5:Number(n);
 if(!isSpeakingLevel(level))return null;
 const quest=world==='palace'?palaceQuestsForLevel(CULTIVATION_QUESTS,level).find(q=>q.id===scene)
  :world==='cave'?caveIds.has(scene)?leveledCaveQuest(level,scene):null
  :world==='guided'?guidedLesson(scene)?leveledHelpQuest(scene,level):null
  :islandIds.has(scene)?leveledHelpQuest(scene,level):null;
 if(!quest||!quest.turns.length||quest.turns.length>20)return null;
 return {id,turns:quest.turns};
}
