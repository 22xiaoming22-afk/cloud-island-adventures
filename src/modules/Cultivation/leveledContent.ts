import type {CultivationQuest,CultivationTurn} from './cultivationContent';
import {speakingGrade,type SpeakingLevel} from '@/modules/Speaking/speakingLevels';
import {reviewedChoiceId,reviewedChoices,reviewedOpening} from './questionRevisions';

type Starter=readonly [question:string,answer:string,other:string];
// Written against each scene, not guessed by truncating a sentence or word list.
import bridgeSpeaking from './bridgeSpeaking.json';
const bridgePrompts:Record<string,{prompt:string;example:string}>=bridgeSpeaking;
export const PALACE_STARTERS:Record<string,Starter>={
 'cultivation-cloud-fox-water':['What can I drink?','Water','Cake'],
 'cultivation-moon-bunny-lantern':['What can light the path?','Lantern','Box'],
 'cultivation-leaf-deer-rain':['What can cover the nest?','Leaf','Stone'],
 'cultivation-fire-bird-sunstone':['What can keep me warm?','Sunstone','Ice'],
 'cultivation-g1-leaf-deer-hungry':['What can the bird eat?','Berries','Stones'],
 'cultivation-g1-fire-bird-nest':['What can fix my nest?','Twigs','Ice'],
 'cultivation-g1-dew-frog-pond':['What do the flowers need?','Water','Fire'],
 'cultivation-g1-peach-panda-basket':['What fruit can we share?','Peaches','Stones'],
 'cultivation-g1-snow-lamb-scarf':['What can warm my neck?','Scarf','Stone'],
};
export const HELP_STARTERS:Record<string,Starter>={
 water:['What can I drink?','Water','Cake'],shade:['What makes me hot?','Sun','Moon'],home:['Where shall we go?','Home','Lake'],
 'mist-trail':['What color are our flower marks?','Blue','Red'],
 'waterfall-garden':['What do the flowers need?','Water','Fire'],
 'sky-seals':['Which picture goes first?','Sun','Star'],bridge:['What can fix the bridge?','Wood','Cake'],cub:['Where shall we take the pup?','Home','Lake'],garden:['What do the flowers need?','Water','Fire'],
 'care-snack':['What food do I want?','Apple','Stone'],'care-rest':['How do I feel?','Tired','Hungry'],'care-house':['Where can I sleep?','House','Lake'],
 'moment-map':['What is upside down?','Map','Cup'],'moment-mittens':['Where is the other mitten?','Bag','Tree'],
 'moment-parcel':['What color is the right door?','Blue','Red'],'moment-scarf':['What is caught on the twig?','Scarf','Boot'],
 'moment-boots':['Where can I wipe my boots?','Mat','Bed'],'moment-paint':['What color shall we use?','Yellow','Blue'],
 'moment-flag':['What fell down?','Flag','Tree'],'moment-cart':['What blocks the cart?','Stone','Leaf'],
 'moment-bridge':['What can we cross?','Bridge','Deep water'],'moment-basket':['What covers the basket inside?','Cloth','Stone'],
 'moment-seed':['What does the seed need?','Sunlight','Darkness'],'moment-kite':['What is on the branch?','Kite','Boat'],
 'moment-puddle':['What can keep our socks dry?','Stones','Puddle'],'moment-soup':['Is the soup hot or cold?','Hot','Cold'],
 'moment-book':['What must we keep dry?','Book','Stone'],'moment-ribbon':['What color ribbon do we need?','Red','Blue'],
 'moment-bell':['What animal is asleep?','Bird','Fish'],'moment-leaves':['What can sweep the path?','Broom','Cup'],
 'moment-cup':['What is in the dirty cup?','Mud','Milk'],'moment-shell':['What belongs to my friend?','Shell','Boot'],
 'moment-blanket':['What can keep my friend warm?','Blanket','Ice'],'moment-ladder':['What is too high?','Toy','Door'],
 'moment-gate':['What animal is in the garden?','Goat','Cat'],'moment-peach':['What fruit needs washing?','Peach','Banana'],
 'moment-shadow':['What makes the shade?','Tree','Cup'],'moment-boat':['What makes our boat heavy?','Water','Air'],
 'moment-pencil':['What can fix the pencil tip?','Sharpener','Bowl'],'moment-towel':['What can dry my paws?','Towel','Water'],
 'moment-picnic':['What blows the napkins away?','Wind','Sun'],'moment-lantern':['What can light the steps?','Lantern','Stone'],
 'moment-ticket':['What color is our train?','Green','Red'],'moment-button':['What is loose on my coat?','Button','Leaf'],
 'moment-nest':['What animals need space?','Birds','Fish'],'moment-bread':['What food can we share?','Bread','Stone'],
 'moment-clock':['What time do we meet?','Three','Two'],'moment-paintbrush':['What color is on the brush now?','Blue','Yellow'],
 'moment-snowball':['Where is it safe to aim?','Target','People'],'moment-bootshelf':['What color boot do we need?','Red','Blue'],
 'moment-rope':['What lies across the path?','Rope','Cup'],'moment-jar':['What can close the jar?','Lid','Stone'],
 'moment-music':['Is the music loud or quiet now?','Loud','Quiet'],'moment-trail':['Which way is the pond?','Left','Right'],
 'moment-cookie':['How many cookies for each friend?','Two','Four'],'moment-basketball':['What can fill the ball?','Pump','Cup'],
 'moment-glasses':['What can clean my glasses?','Cloth','Stone'],'moment-sand':['What can help dry sand stick?','Water','Fire'],
 'moment-appletree':['What fruit is on the ground?','Apple','Banana'],'moment-chess':['Where did the piece roll?','Table','Tree'],
 'moment-raincoat':['What can keep my clothes dry?','Raincoat','Cup'],'moment-wheel':['What is stuck in the wheel?','Twig','Cup'],
};
export const CAVE_STARTERS:Record<string,Starter>={
 'glow-grotto':['What can light the path?','Lantern','Stone'],
 'crystal-hollow':['Which path is safer?','Smooth stones','Sharp crystals'],
 'moss-den':['What can soften the vine?','Water','Stone'],
};
function starterTurn(id:string,starter:Starter,level:SpeakingLevel):CultivationTurn {
 const [question,answer,other]=starter;
 // Alternate the offered order; the right choice is not always first.
 const options:readonly [string,string]=id.length%2?[answer,other]:[other,answer];
 if(level===2.5){
  const {prompt,example}=bridgePrompts[question];
  return {id:id+'-level-2a',prompt,goal:`Communicate ${answer} in this scene. Model a two- or three-word phrase, such as "${example}". Accept a shorter answer with the same meaning. Reject ${other}, silence, or repeating the question.`,hints:{1:example,2:example,3:example}};
 }
 const prompt=level===1?question:`${question} ${options[0]} or ${options[1]}?`;
 return {id:`${id}-level-${level}`,prompt,goal:`Communicate ${answer} in this scene. Accept a relevant single word, synonyms, or a short understandable phrase. Reject ${other}, an unrelated answer, silence, or merely repeating the question without choosing.`,hints:{1:answer+'.',2:answer+'.',3:answer+'.'},beginnerChoices:options};
}
export function levelTurns(turns:CultivationTurn[],level:SpeakingLevel,starter?:Starter,opening=''):CultivationTurn[]{
 if(level<=2.5){if(!starter)throw Error('Missing authored beginner scene');return[starterTurn(turns[0].id,starter,level)];}
 if(level===3){const turn=turns[Math.min(1,turns.length-1)];return[{...turn,id:`${turn.id}-level-3`,hints:{1:turn.hints[1],2:turn.hints[1],3:turn.hints[1]}}];}
 if(level<10)return turns;
 if(turns.length===1){const turn=turns[0];return[{...turn,id:`${turn.id}-level-10`,prompt:turn.prompt+' Tell me how your idea helps.',goal:turn.goal+' Also give one helpful consequence grounded in the stated scene. A short connected answer is enough; no exact wording or perfect grammar is required.'}];}
 const a=turns[turns.length-2],b=turns[turns.length-1];
 const nextPrompt=opening&&a.prompt.startsWith(opening)&&b.prompt.startsWith(opening)?b.prompt.slice(opening.length).trim():b.prompt;
 return [...turns.slice(0,-2),{id:`${a.id}-level-10`,prompt:a.prompt+' '+nextPrompt,goal:`Communicate both ideas in this one scene: (1) ${a.goal}; (2) ${b.goal}. Accept short connected phrases, not necessarily full sentences.`,hints:{1:a.hints[1]+' '+b.hints[1],2:a.hints[2]+' '+b.hints[2],3:a.hints[3]+' '+b.hints[3]}}];
}
export function palaceQuestsForLevel(quests:CultivationQuest[],level:SpeakingLevel){
 return quests.filter(quest=>quest.grade===speakingGrade(level)&&(level>2.5||PALACE_STARTERS[quest.id])).map(quest=>{
  const turns=levelTurns(quest.turns,level,PALACE_STARTERS[quest.id],quest.opening);
  // These exact daily-action lessons enter the authored second step at Level
  // 3. Its question already describes the new state. Do not say the old
  // problem is still happening, or invent an unrecorded transition.
  const choiceId=reviewedChoiceId(quest.id,level<=2.5?1:level<=5?3:level<=7?6:8);
  const opening=level<=2.5?reviewedOpening(choiceId,quest.opening):quest.opening;
  const speakingOpening=level===3&&quest.id.startsWith('cultivation-g1-everyday-')?turns[0].prompt:level<=2.5?reviewedOpening(turns[0].id.replace(/-level-2a$/,'-level-1'),opening):opening;
  const choices=reviewedChoices(choiceId,quest.choices);
  return {...quest,turns,speakingOpening,opening,choices};
 });
}
