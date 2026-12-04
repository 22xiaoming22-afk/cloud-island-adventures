import type {CultivationTurn} from './cultivationContent';
import {ISLAND_TASKS} from './islandTaskContent';
import {HELP_FOLLOWUPS} from './helpConversation';
import {BUDDY_REQUESTS} from './buddyRequestContent';
import {speakingGrade,type SpeakingLevel} from '@/modules/Speaking/speakingLevels';
import {HELP_STARTERS,levelTurns} from './leveledContent';
import {GUIDED_LESSONS,guidedHelpQuest} from './guidedAdventure';
import {reviewedLine,reviewedOpening,reviewedTurn} from './questionRevisions';
export const HELP_PLACES=[
 {id:'water',name:'Moon Lake',x:11,y:25,to:{x:11,y:24},opening:"I'm thirsty. A jug of clean drinking water is beside Moon Lake. Let us stay on land.",action:'Lead your friend to the water.',thanks:'Cool water! Thank you!',words:['thirsty','water','drink','lake','safe'],prompts:[['Offer to help me get a drink.','offer water or suggest finding water',"Let's get some water."],['There is clean drinking water in the jug beside Moon Lake. Where can we get a drink?','suggest clean water from the jug; accept from the jug or beside the lake','From the jug.'],['The lake is deep. Clean drinking water is in the jug on land. How can we get a drink safely?','use clean jug water while staying on land; accept short meaningful plan','Use the jug and stay out of the lake.']]},
 {id:'shade',name:'Big Tree',x:18,y:12,to:{x:17,y:11},opening:"I'm hot. The sun is bright. Can we rest in the shade?",action:'Lead your friend into the shade.',thanks:'This shade feels nice. Thank you!',words:['hot','sun','shade','tree','rest'],prompts:[['I am hot. Where can we rest?','suggest resting under a tree or in shade','Under the tree.'],['Why is the tree a good place to rest?','tree shade keeps friend cool or blocks sun','The shade keeps you cool.'],['How will you help me cool down, and why will that help?','plan resting in tree shade because it blocks hot sun','Rest in the shade because it blocks the hot sun.']]},
 {id:'home',name:'Home Field',x:9,y:11,to:{x:7,y:9},opening:"I'm tired. Can you walk home with me?",action:'Walk home with your friend.',thanks:'We are home! Thank you for staying with me.',words:['tired','home','walk','slowly','together'],prompts:[['I am tired. Invite me to walk home with you.','invite the friend to come home together','Come home with me.'],['Tell me how we should walk home.','walk slowly together or stay close going home','We can walk home slowly together.'],['Why should we stay together instead of running ahead?','explain tired friend needs help or avoids being left behind or lost','Stay together so you are not left behind.']]},
];
export function helpPlace(id:string){return [...HELP_PLACES,...ISLAND_TASKS,...BUDDY_REQUESTS,...GUIDED_LESSONS].find(p=>p.id===id)||null;}
export function helpQuest(id:string,grade:number){const guided=guidedHelpQuest(id,grade);if(guided)return guided;const p=[...HELP_PLACES,...ISLAND_TASKS,...BUDDY_REQUESTS].find(p=>p.id===id);if(!p||![1,2,3].includes(grade))throw Error('Unknown help mission');const questions=[p.prompts[grade-1],...(HELP_FOLLOWUPS[id]?.[grade]||[])];const turns:CultivationTurn[]=questions.map(([prompt,goal,hint],i)=>reviewedTurn({id:`help-${id}-g${grade}-${i+1}`,prompt,goal,hints:{1:hint,2:hint,3:hint}}));return{id:`cultivation-help-${id}-g${grade}`,opening:reviewedLine(p.opening),targetWords:[...p.words],recordingPolicy:'hybrid' as const,turns};}
export const HELP_QUEST_IDS=[...HELP_PLACES,...ISLAND_TASKS,...BUDDY_REQUESTS,...GUIDED_LESSONS].flatMap(p=>[1,2,3].map(g=>helpQuest(p.id,g).id));
export function leveledHelpQuest(id:string,level:SpeakingLevel){
 const quest=helpQuest(id,speakingGrade(level));if(guidedHelpQuest(id,speakingGrade(level)))return quest;
 const base=level===10?[helpQuest(id,2).turns[0],...quest.turns]:quest.turns;
 const turns=levelTurns(base,level,level===1&&id==='moment-puddle'?['What can we step on to keep our socks dry?','Stones','Puddle']:HELP_STARTERS[id],quest.opening);
 const opening=level<=2.5?reviewedOpening(turns[0].id.replace(/-level-2a$/,'-level-1'),id==='bridge'?'The wooden bridge is broken. New wood can fix it.':quest.opening):quest.opening;
 return {...quest,opening,turns};
}
