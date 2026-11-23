import type {FurnitureWord} from './furnitureWords';
import {roomToyQuizCue,ROOM_TOY_QUIZ_WORDS} from './roomItemSpeech.mjs';

type FindPrompt={kind:'find';target:FurnitureWord;text:string;audio:string};
type PlacePrompt={kind:'place';item:'lamp';target:'table'|'bed'|'chair';text:string;audio:string};
type Prompt=FindPrompt|PlacePrompt;
type Question=Prompt&{options:FurnitureWord[]};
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
 {kind:'place',item:'lamp',target:'table',text:'Put the lamp on the table.',audio:'/assets/room/room-item-audio-marin-v1/lamp-on-table.wav'},
 {kind:'place',item:'lamp',target:'bed',text:'Put the lamp beside the bed.',audio:'/assets/room/room-item-audio-marin-v1/lamp-beside-bed.wav'},
 {kind:'place',item:'lamp',target:'chair',text:'Put the lamp beside the chair.',audio:'/assets/room/room-item-audio-marin-v1/lamp-beside-chair.wav'},
];

export const roomQuestAudio=[...find,...place].map(prompt=>prompt.audio);
// Table/bed/chair, rotated without repeating the previous visit's destination
// or matching the first question's target.
const moveOrder=[0,2,1];

export function roomQuest(visit:number):[Question,Question]{
 const identify=find[visit%find.length];
 const move=place[moveOrder[visit%moveOrder.length]];
 const question=(prompt:Prompt,offset:number):Question=>{
  const options:FurnitureWord[]=[prompt.target];
  if(prompt.kind==='place')options.push(prompt.item);
  const distractors=(prompt.kind==='find'?words:classic).filter(word=>!options.includes(word));
  while(options.length<3){options.push(...distractors.splice((visit+offset)%distractors.length,1));}
  const shift=(visit+offset+Math.floor(visit/find.length))%options.length;
  return {...prompt,options:[...options.slice(shift),...options.slice(0,shift)]};
 };
 return [question(identify,0),question(move,1)];
}

// Keep the rotation when navigating away and back, without storing progress.
let visitCount:number|undefined;
export function nextRoomQuest(){
 visitCount??=Math.floor(Math.random()*find.length);
 return roomQuest(visitCount++);
}
