import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {spiritReviewWords} from '../outputs/sky-island-preview/rig/spiritVocabulary.mjs';
import {firstStory,storyById,storyLevels,storyWords} from '../src/modules/PhraseAdventure/storyTrail.mjs';
import life from '../src/modules/PhraseAdventure/storyTrailLifeAudio.json' with {type:'json'};
import curriculum from '../src/modules/PhraseAdventure/storyTrailCurriculumAudio.json' with {type:'json'};
import marin from '../src/modules/PhraseAdventure/storyTrailMarinAudio.json' with {type:'json'};
import clips from '../src/modules/PhraseAdventure/phraseLineAudio.json' with {type:'json'};
import existing from '../src/modules/PhraseAdventure/storyTrailExistingAudio.json' with {type:'json'};
import reviewed from '../src/modules/PhraseAdventure/storyTrailReviewedAudio.json' with {type:'json'};
import cues from '../src/modules/PhraseAdventure/trailWordAudio.json' with {type:'json'};
import extra from '../src/modules/PhraseAdventure/trailExtraAudio.json' with {type:'json'};

import {speakingStudyPictures} from '../src/modules/PhraseAdventure/speakingStudyPictures.mjs';
import bank from '../public/assets/cultivation/speech-mini-v1/manifest.json' with {type:'json'};
export function reviewCatalog(){
 const first=storyById.get(firstStory),starter=first.beats.map(row=>row.word);
 const groups=storyLevels.map(level=>level.beats.map(row=>row.word));
 const words=Object.fromEntries([...new Set(groups.flat())].flatMap(word=>{
  const art=storyWords[word],clip=life.words[word]??curriculum.words[word]??marin.words[word]??reviewed[word]??clips[word]??existing[word];
  const cue=cues[word]??extra[word],audio=clip?{url:clip}:cue&&{url:cue.url,start:cue.start,end:cue.end};
  return art?.image&&audio?[[word,{...art,audio}]]:[];
 }));
 // Use only the same, short sentence pattern taught by the first Trail story.
 // Each line explicitly declares its content vocabulary; the fixed carrier
 // phrase is taught by that story's sentence listening question.
 const sentences=Object.fromEntries(first.questions.filter(q=>q.listeningSentence).flatMap(q=>{
  const {text}=q.listeningSentence,url=marin.lines[text]??reviewed[text]??clips[text]??existing[text];
  return url?[[q.beat.word,{text,audio:{url},words:[q.beat.word],lesson:q.id}]]:[];
 }));
 for(const [word,image] of Object.entries(speakingStudyPictures)){
  if(words[word])continue;
  const clip=Object.values(bank.entries).find(row=>row.text.toLowerCase()===word);
  if(!clip)throw Error('Missing recording for '+word);
  words[word]={image,audio:{url:clip.url}};
 }
 for(const [word,row] of Object.entries(spiritReviewWords))if(!words[word]&&row.audio)words[word]={zh:row.zh,image:row.image,audio:{url:row.audio}};
 return {starter,groups,words,sentences};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 writeFileSync(new URL('../outputs/sky-island-preview/rig/trailReviewCatalog.mjs',import.meta.url),
  '// Generated from Lantern Trail. Run node scripts/generate-trail-review-catalog.mjs.\nexport const TRAIL_REVIEW_CATALOG='+JSON.stringify(reviewCatalog())+';\n');
}
