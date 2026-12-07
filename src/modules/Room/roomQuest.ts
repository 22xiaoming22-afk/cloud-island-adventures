import {spiritReviewWords} from '../../../outputs/sky-island-preview/rig/spiritVocabulary.mjs';
import {lifeStoryWords} from '../PhraseAdventure/storyTrail.mjs';
import lifeAudio from '../PhraseAdventure/storyTrailLifeAudio.json' with {type:'json'};
import {roomToyQuizCue,ROOM_TOY_QUIZ_WORDS} from './roomItemSpeech.mjs';

type FindPrompt={kind:'find';target:string;text:string;audio:string;trail?:true};
type PlacePrompt={kind:'place';item:'lamp';target:'table'|'bed'|'chair';text:string;audio:string;result:readonly [string,string]};
type Prompt=FindPrompt|PlacePrompt;
type Question=Prompt&{options:string[]};
const classic=['chair','bed','table','lamp'] as const;
const words=[...classic,...ROOM_TOY_QUIZ_WORDS];
const findAudio={
 chair:'/assets/room/room-item-audio-marin-v1/find-chair.wav',bed:'/assets/room/room-item-audio-marin-v1/find-bed.wav',
 table:'/assets/room/room-item-audio-marin-v1/find-table.wav',lamp:'/assets/room/room-item-audio-marin-v1/find-lamp.wav',
};
const find:FindPrompt[]=[
 ...classic.map<FindPrompt>(word=>({kind:'find',target:word,text:`Where is the ${word}?`,audio:findAudio[word]})),
 ...ROOM_TOY_QUIZ_WORDS.map<FindPrompt>(word=>{const cue=roomToyQuizCue(word);return {kind:'find',target:word,text:cue.text,audio:cue.url};}),
];
const place:PlacePrompt[]=[
 {kind:'place',item:'lamp',target:'table',text:'Put the lamp on the table.',audio:'/assets/room/room-item-audio-marin-v1/lamp-on-table.wav',result:['The lamp goes on the table.','桌燈要放在桌上。']},
 {kind:'place',item:'lamp',target:'bed',text:'Put the lamp beside the bed.',audio:'/assets/room/room-item-audio-marin-v1/lamp-beside-bed.wav',result:['The lamp goes beside the bed.','桌燈要放在床邊。']},
 {kind:'place',item:'lamp',target:'chair',text:'Put the lamp beside the chair.',audio:'/assets/room/room-item-audio-marin-v1/lamp-beside-chair.wav',result:['The lamp goes beside the chair.','桌燈要放在椅子旁。']},
];

export const roomQuestAudio=[...find,...place].map(prompt=>prompt.audio);
// Table/bed/chair, rotated without repeating the previous visit's destination
// or matching the first question's target.
const moveOrder=[0,2,1];

const lifeClips:Record<string,string>=lifeAudio.words;
export function roomQuest(visit:number,learned:readonly string[]=[]):[Question,Question]{
 const reviewWords=[...new Set([...lifeStoryWords,...Object.keys(spiritReviewWords)])].filter(word=>learned.includes(word)&&(lifeClips[word]||spiritReviewWords[word]?.audio));
 const review=reviewWords.length&&visit%2===1?reviewWords[Math.floor(visit/2)%reviewWords.length]:undefined;
 const identify:FindPrompt=review
  ?{kind:'find',target:review,text:review,trail:true,audio:lifeClips[review]??spiritReviewWords[review].audio!}
  :find[visit%find.length];
 const move=place[moveOrder[visit%moveOrder.length]];
 const question=(prompt:Prompt,offset:number):Question=>{
  const options:string[]=[prompt.target];
  const distractors=(prompt.kind==='place'?classic.filter(word=>word!==prompt.item):review?[...new Set([...reviewWords,...words])]:words).filter(word=>word!==prompt.target);
  while(options.length<3){options.push(...distractors.splice((visit+offset)%distractors.length,1));}
  const shift=(visit+offset+Math.floor(visit/find.length))%options.length;
  return {...prompt,options:[...options.slice(shift),...options.slice(0,shift)]};
 };
 return [question(identify,0),question(move,1)];
}

// Keep the rotation when navigating away and back, without storing progress.
let visitCount:number|undefined;
export function nextRoomQuest(learned:readonly string[]=[]){
 visitCount??=Math.floor(Math.random()*find.length);
 return roomQuest(visitCount++,learned);
}
