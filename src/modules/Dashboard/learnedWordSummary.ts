import {normalizePhraseProgress} from '@/modules/PhraseAdventure/content.mjs';
import {storyLevels,storyWords} from '@/modules/PhraseAdventure/storyTrail.mjs';
import {trailExposure,validTrailScope} from '@/modules/PhraseAdventure/trailExposure';
import {spiritReviewWords} from '../../../outputs/sky-island-preview/rig/spiritVocabulary.mjs';
import {PLAY_WORDS,readPlayVocabulary} from '../../../outputs/sky-island-preview/rig/playVocabulary.mjs';
import {ROOM_WORDS} from '@/modules/Room/roomItemSpeech.mjs';

type StorageReader=Pick<Storage,'getItem'>;
const questions=storyLevels.flatMap(level=>level.questions);
const roomWords=Object.fromEntries(Object.entries(ROOM_WORDS).map(([word,[zh]])=>[word,{zh}]));
const dictionary:Readonly<Record<string,{zh:string}>>={...spiritReviewWords,...storyWords,...roomWords,...PLAY_WORDS};

export function learnedWordSummary(scope:string,progress:unknown,storage:StorageReader=localStorage){
 if(!validTrailScope(scope))return [];
 const saved=normalizePhraseProgress(progress).questions;
 const correct=new Set(questions.filter(q=>saved[q.id]?.correct).map(q=>q.beat.word));
 const heard=Object.keys(trailExposure(scope,progress,storage).words);
 const evidence=readPlayVocabulary(scope,storage);
 let review:Record<string,{right?:number;seen?:number;miss?:number}>={};
 if(scope.startsWith('online:')){
  try{
   const rows=JSON.parse(storage.getItem('skysprig.trail.review.v1:'+scope)||'null')?.rows;
   if(rows&&typeof rows==='object'&&!Array.isArray(rows))review=rows;
  }catch{/* The optional device record may be unavailable. */}
 }
 const count=(value:unknown)=>typeof value==='number'&&Number.isSafeInteger(value)?Math.min(1000,Math.max(0,value)):0;
 return [...new Set([...correct,...heard,...Object.keys(evidence),...Object.keys(review)])].sort().flatMap(word=>{
  if(!Object.hasOwn(dictionary,word))return [];
  const row=review[word],learned=correct.has(word)||count(evidence[word]?.right)>0||count(row?.right)>0;
  const miss=count(evidence[word]?.miss)+count(row?.miss);
  if(!learned&&!miss&&!heard.includes(word)&&!evidence[word]?.heard&&!count(row?.seen))return [];
  return [{word,zh:dictionary[word].zh,learned,miss}];
 });
}
