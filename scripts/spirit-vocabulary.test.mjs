import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {createSpiritEncounter,recordSpiritExposure,spiritReviewWords,spiritVocabulary,spiritWordCue,trailPreviewKey} from '../outputs/sky-island-preview/rig/spiritVocabulary.mjs';
import {TRAIL_REVIEW_CATALOG} from '../outputs/sky-island-preview/rig/trailReviewCatalog.mjs';
import {roomQuest} from '../src/modules/Room/roomQuest.ts';
import {storyById,storyWords} from '../src/modules/PhraseAdventure/storyTrail.mjs';
import audio from '../outputs/sky-island-preview/rig/spiritVocabularyAudio.mjs';
import lifeAudio from '../src/modules/PhraseAdventure/storyTrailLifeAudio.json' with {type:'json'};
import marin from '../src/modules/PhraseAdventure/storyTrailMarinAudio.json' with {type:'json'};
import curriculum from '../src/modules/PhraseAdventure/storyTrailCurriculumAudio.json' with {type:'json'};

test('categorized spirits use local audio; only approved words appear in review catalogs',()=>{
 assert.deepEqual([1,2,3].map(group=>Object.values(spiritVocabulary).filter(row=>row.group===group).length),[30,7,23]);
 for(const name of ['Jade Qilin','Ink Tanuki','Glowtail','Crystal Pip','Moss Puff'])assert.equal(spiritWordCue(name),null);
 for(const entry of Object.values(spiritVocabulary)){
  const clip=audio.words[entry.word];
  assert.ok(clip,entry.word);
  assert.ok(statSync(new URL('../public'+clip,import.meta.url)).size>3000);
  const row=TRAIL_REVIEW_CATALOG.words[entry.word];
  if(entry.group===3){
   assert.equal(spiritReviewWords[entry.word],undefined);
   assert.equal(row,undefined);
  }else{
   assert.ok(row?.image,entry.word);
   assert.ok(statSync(new URL('../public'+row.image,import.meta.url)).size>128);
   const [question]=roomQuest(1,[entry.word]);
   assert.equal(question.target,entry.word);
   assert.equal(question.options.filter(word=>word===entry.word).length,1);
  }
 }
 for(const word of ['fox','cat','duck','pig','horse','bird']){
  const reused=lifeAudio.words[word]??curriculum.words[word]??marin.words[word];
  assert.equal(audio.words[word],reused);
  assert.equal(TRAIL_REVIEW_CATALOG.words[word].image,storyWords[word].image);
 }
 assert.equal(spiritWordCue('Moon Bunny').word,'bunny');
 assert.equal(spiritWordCue('Moon Bunny').audio,curriculum.words.bunny);
 assert.equal(spiritReviewWords.rabbit.audio,audio.words.rabbit);
 assert.equal(spiritWordCue('Stone Cub').word,'bear');
 assert.equal(spiritWordCue('Stone Cub').group,2);
 assert.equal(spiritWordCue('Willow Pony').word,'horse');
});

test('a heard teaching word is recorded once; audio-only words and another scope remain untouched',async()=>{
 const data=new Map(),storage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
 let slot='1',nextTime=5000;
 const encounter=createSpiritEncounter({scope:()=>slot,storage:()=>storage,allowed:()=>true,now:()=>nextTime,
  makeAudio:()=>({ended:true,pause(){},play:()=>Promise.resolve()})});
 assert.equal(encounter.meet('Cloud Fox'),true);
 await Promise.resolve();
 assert.equal(encounter.meet('Cloud Fox'),false);
 nextTime+=2500;
 assert.equal(encounter.meet('Mist Otter'),true);
 await Promise.resolve();
 assert.deepEqual(JSON.parse(data.get(trailPreviewKey(slot))),['fox']);
 recordSpiritExposure(slot,'otter',storage);
 assert.deepEqual(JSON.parse(data.get(trailPreviewKey(slot))),['fox']);
 nextTime+=2500;
 assert.equal(encounter.meet('Moon Bunny'),true);
 slot='2';
 await Promise.resolve();
 assert.equal(data.get(trailPreviewKey('2')),undefined);
 nextTime+=2500;
 assert.equal(encounter.meet('Moon Bunny'),true);
 await Promise.resolve();
 assert.deepEqual(JSON.parse(data.get(trailPreviewKey('2'))),['bunny']);
 assert.deepEqual(JSON.parse(data.get(trailPreviewKey('1'))),['fox']);
});

test('the five listening choices match the approved visible order and use a separate recording for 38-17',()=>{
 const info=storyById.get('story-trail-38').questions.slice(15);
 assert.deepEqual(info.map(q=>q.choices.findIndex(choice=>choice.id===q.answer)),[0,2,1,0,2]);
 assert.deepEqual(info.filter(q=>q.beat.prompt==='What is first?').map(q=>q.id),['story-trail-38-17','story-trail-38-19']);
 assert.equal(info[1].choices.find(c=>c.id===info[1].answer).word,'door');
 assert.notEqual(audio.prompts['story-trail-38-17'],lifeAudio.lines['What is first?']);
 assert.ok(statSync(new URL('../public'+audio.prompts['story-trail-38-17'],import.meta.url)).size>3000);
});
