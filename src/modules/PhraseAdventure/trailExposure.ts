import {spiritReviewWords,trailPreviewKey} from '../../../outputs/sky-island-preview/rig/spiritVocabulary.mjs';
export {trailPreviewKey};
import { furnitureAudio } from '../Room/furnitureWords';
import {speakingStudyPictures} from './speakingStudyPictures.mjs';
import {firstStory,storyLevels} from './storyTrail.mjs';

type Exposure={words:Record<string,number>;sentences:string[]};
const known=new Set([...storyLevels.flatMap(level=>level.beats.map(beat=>beat.word)),...Object.keys(speakingStudyPictures),...Object.keys(furnitureAudio),...Object.keys(spiritReviewWords)]);
export const validTrailScope=(slot:string)=>['1','2','3','test'].includes(slot)||/^online:[a-f0-9-]{36}:1$/i.test(slot);
export const onlineTrailKey=(scope:string)=>'skysprig.online-trail.v1:'+scope;
const object=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
function read(storage:Pick<Storage,'getItem'>,slot:string){
 try{const words:unknown=JSON.parse(storage.getItem(trailPreviewKey(slot))||'[]');return Array.isArray(words)?words.filter((word):word is string=>typeof word==='string'&&known.has(word)):[];}
 catch{return [];}
}
export function noteTrailPreview(slot:string,words:string[],storage:Storage=localStorage){
 if(!validTrailScope(slot))return;
 try{const latest=new Set(words.filter(word=>known.has(word)));storage.setItem(trailPreviewKey(slot),JSON.stringify([...read(storage,slot).filter(word=>!latest.has(word)),...latest]));}catch{/* Progress and questions still work if storage is disabled. */}
}
export function trailExposure(slot:string,progress:unknown,storage:Pick<Storage,'getItem'>=localStorage):Exposure{
 const result:Exposure={words:{},sentences:[]};
 if(!validTrailScope(slot))return result;
 for(const word of read(storage,slot))result.words[word]=1;
 const rows=object(object(progress).questions);
 for(const level of storyLevels)for(const q of level.questions){
  const row=object(rows[q.id]),word=q.beat.word;
  if(!(row.correct===true||typeof row.attempts==='number'&&row.attempts>0))continue;
  result.words[word]=Math.min(2,(result.words[word]||0)+1);
  if(level.id===firstStory&&q.listeningSentence&&row.correct===true)result.sentences.push(word);
 }
 return result;
}

