import { CULTIVATION_QUESTS } from "@/modules/Cultivation/cultivationContent";
import {CAVE_QUESTS,CAVES} from '@/modules/Cultivation/caveContent';
import { withRoomMotion } from "./roomCompanionMotion";

// Export only an aggregate reward counter, never learning history or transcripts.
export function rescuedSpiritReturnVisits(completed: Record<string, number> = {}) {
  return CULTIVATION_QUESTS.reduce((total, quest) => {
    const count=Number(completed[quest.id]);
    return total+(Number.isSafeInteger(count)&&count>1?Math.min(1000,count-1):0);
  },0)+CAVES.reduce((total,c)=>total+Math.max(0,CAVE_QUESTS.filter(q=>q.beastName===c.spirit.name).reduce((n,q)=>n+(Number.isSafeInteger(completed[q.id])?Math.max(0,completed[q.id]):0),0)-1),0);
}

// Neutral composition surface: export only already rescued companions, never
// transcripts, questions, learning records, or the room's unearned fox guest.
export function rescuedSpirits(completed: Record<string, number> = {}) {
  const seen = new Set<string>();
  return [...CULTIVATION_QUESTS,...CAVE_QUESTS].filter(q => Number(completed[q.id]) > 0)
    .filter(q => { if(seen.has(q.beastName))return false;seen.add(q.beastName);return true; })
    .map(q => {
      const friend=withRoomMotion({id:`spirit-${q.beastName.toLowerCase().replace(/[^a-z0-9]+/g,"-")}`,name:q.beastName,image:q.beastImage,world:"Immortal"});
      return {id:friend.id,name:friend.name,image:friend.image,motionSheet:friend.motionSheet,
        motion:{kind:friend.motion?.kind??"walk",columns:friend.motion?.columns??2,rows:friend.motion?.rows??2,frames:friend.motion?.frames??4,idleFrame:friend.motion?.idleFrame??1,frameMs:friend.motion?.frameMs??180,facesRight:friend.motion?.facesRight??false,frameLeftInsets:friend.motion?.frameLeftInsets??[]}};
    });
}
