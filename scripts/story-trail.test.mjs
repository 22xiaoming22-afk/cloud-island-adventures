import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {storyCheckpointAfter,storyLevels,storyById,originalStoryOrder,storyQuestionMode,storyWords} from '../src/modules/PhraseAdventure/storyTrail.mjs';
import {storyGloss} from '../src/modules/PhraseAdventure/storyTrailGloss.mjs';
import {normalizePhraseProgress,recordPhraseAnswer,phraseLessonProgress,allPhraseProgress} from '../src/modules/PhraseAdventure/content.mjs';
import life from '../src/modules/PhraseAdventure/storyTrailLife.json' with {type:'json'};
import audio from '../src/modules/PhraseAdventure/storyTrailExistingAudio.json' with {type:'json'};
const root=new URL('../',import.meta.url);
const read=path=>fs.readFileSync(new URL(path,root),'utf8');

test('50 unique stories, five illustrated beats per story, four passes and 1000 stable answers',()=>{
 assert.equal(storyLevels.length,50);
 assert.equal(new Set(storyLevels.map(l=>l.title)).size,50);
 assert.deepEqual(storyLevels[0].beats.map(b=>b.word),['apple','car','cat','dog','basket']);
 const ids=new Set(),tokens=new Set(),familiar=new Set();
 for(const [i,l] of storyLevels.entries()){
  assert.equal(l.level,i+1);assert.equal(l.beats.length,5);assert.equal(l.questions.length,20);
  assert.equal(new Set(l.beats.map(b=>b.word)).size,5);assert.ok(l.intro&&l.zh&&l.opening);
  for(const word of l.opening.toLowerCase().match(/[a-z]+(?:'[a-z]+)*/g))tokens.add(word);
  assert.ok(fs.statSync(new URL('public'+l.image,root)).size>128);
  for(const b of l.beats){
   assert.ok(b.zh);if(!life.chapters.some(chapter=>chapter.id===l.id))assert.equal(b.gap.split('___').length,2);
   const words=b.text.toLowerCase().match(/[a-z]+(?:'[a-z]+)*/g);assert.ok(words.some(word=>word===b.word||word===b.word+'s'));
   for(const word of words)tokens.add(word);
   for(const word of b.prompt?.toLowerCase().match(/[a-z]+(?:'[a-z]+)*/g)??[])tokens.add(word);
   if(l.bridge)assert.ok(familiar.has(b.word),l.title+': '+b.word);
   if(storyQuestionMode(l.id,3)===4){assert.ok(b.prompt?.endsWith('?'));assert.equal(b.text.match(/\./g)?.length,2);}
  }
  l.beats.forEach(b=>familiar.add(b.word));
  for(const [j,q] of l.questions.entries()){
   assert.equal(q.id,`${l.id}-${j+1}`);ids.add(q.id);
   assert.equal(q.stage,Math.floor(j/5));
   assert.equal(new Set(q.choices.map(c=>c.word)).size,3);
   assert.equal(q.choices.filter(c=>c.id===q.answer).length,1);
   const answer=q.choices.find(c=>c.id===q.answer);
   assert.ok([q.beat.word,q.beat.word+'s'].includes(answer.word),q.id);
   for(const choice of q.choices)if(choice.image)assert.ok(fs.statSync(new URL('public'+choice.image,root)).size>1000,q.id);
  }
 }
 assert.equal(ids.size,1000);
 for(const word of tokens){assert.ok(storyGloss[word]?.zh,word);assert.ok(storyGloss[word]?.en,word);}
 for(const [word,entry] of Object.entries(storyWords))assert.ok(fs.statSync(new URL('public'+entry.image,root)).size>128,word);
 for(const [word,url] of Object.entries(audio))assert.ok(fs.statSync(new URL('public'+url,root)).size>1000,word);
});

test('bridge chapters occupy the three requested gaps and the original stories keep their order',()=>{
 const added=storyLevels.filter(l=>l.bridge);
 assert.deepEqual(added.map(l=>l.level),[4,5,6,18,19,20,21,40,41,42]);
 const newIds=new Set(life.chapters.map(chapter=>chapter.id));
 assert.deepEqual(storyLevels.filter(l=>!newIds.has(l.id)).map(l=>l.id),originalStoryOrder);
 assert.deepEqual(storyLevels.filter(l=>newIds.has(l.id)).map(l=>l.level),[7,8,11,14,17,22,25,31,36,43]);
 assert.equal(storyById.get('story-trail-27').level,47);
 assert.equal(storyLevels.at(-1).id,'story-trail-30');
});

test('beginner levels keep ten listen-and-pick rounds and end with five sentence listening rounds',()=>{
 const id=level=>'story-trail-'+level;
 const modes=level=>storyById.get(id(level)).questions.map(q=>storyQuestionMode(id(level),q.stage));
 const range=mode=>Array(5).fill(mode);
 const stops=level=>Array.from({length:21},(_,i)=>i).filter(i=>storyCheckpointAfter(id(level),i));
 for(const level of [1,2,3,31,32,33,41,42]){
  assert.deepEqual(modes(level),[...range(0),...range(0),...range(1),...range(5)]);
  assert.deepEqual(stops(level),[10]);
 }
 assert.deepEqual(modes(4),[...range(0),...range(1),...range(2),...range(3)]);
 assert.deepEqual(modes(38),[...range(0),...range(1),...range(3),...range(4)]);
 for(const level of [43,44,45,46,47,48,49,50])assert.deepEqual(modes(level),modes(4));
 assert.deepEqual(stops(4),[5,10,15]);
 for(const word of ['car','cat','dog']){
  assert.equal(audio[word],'/assets/cultivation/lantern-level1-voice-v1/'+word+'.wav');
  const wav=fs.readFileSync(new URL('public'+audio[word],root));
  assert.equal(wav.toString('ascii',0,4),'RIFF');assert.equal(wav.toString('ascii',8,12),'WAVE');
  assert.equal(wav.readUInt32LE(24),24000);assert.ok(wav.length>16000);
 }
});

test('new answers do not replace Glowtail or earlier chapter progress',()=>{
 const previous={version:1,questions:{'cave-dark-listen':{correct:true,attempts:2},'lantern-1-1':{correct:true,attempts:3},'story-trail-27-1':{correct:true,attempts:1}}};
 const q=storyLevels[3].questions[0];
 const wrong=recordPhraseAnswer(previous,q.id,q.choices.find(c=>c.id!==q.answer).id);
 const next=recordPhraseAnswer(wrong,q.id,q.answer);
 assert.deepEqual(normalizePhraseProgress(next),{version:1,questions:{...previous.questions,[q.id]:{attempts:2,correct:true}}});
 assert.deepEqual(phraseLessonProgress(next),{correct:1,total:30,complete:false});
 assert.deepEqual(allPhraseProgress(next),{correct:4,total:1080});
});

test('additive catalog gives the server all 1000 exact keys and preserves the old catalog',async()=>{
 const db=new PGlite();
 try{
  const schema=read('supabase/migrations/20261102014711_server_progress_authority.sql').match(/create table private\.online_questions \([\s\S]*?\n\);/)[0];
  await db.exec('create schema private;'+schema);
  await db.exec("insert into private.online_questions values ('cave-dark-listen','1','[\"1\",\"2\",\"3\"]',null);");
  await db.exec(read('supabase/migrations/20261103065506_lantern_trail_levels.sql'));
  await db.exec(read('supabase/migrations/20261112042905_story_trail_questions.sql'));
  const previous=(await db.query('select * from private.online_questions order by question_id')).rows;
  await db.exec(read('supabase/migrations/20261112080232_story_trail_bridge_levels.sql'));
  const migration=read('supabase/migrations/20261124122135_lantern_trail_fifty.sql');
  const original=(await db.query('select * from private.online_questions order by question_id')).rows;
  await db.exec(migration.split('-- Old clients send')[0]);
  const {rows}=await db.query('select * from private.online_questions order by question_id');
  const addedIds=new Set(life.chapters.flatMap(l=>l.questions.map(q=>q.id)));
  assert.deepEqual(rows.filter(row=>!addedIds.has(row.question_id)),original);
  assert.equal(rows.length,1051);
  assert.deepEqual(original.filter(r=>!/^story-trail-(3[1-9]|40)-/.test(r.question_id)),previous);
  const byId=new Map(rows.map(row=>[row.question_id,row]));
  assert.equal(byId.get('cave-dark-listen').answer_id,'1');
  assert.equal(byId.get('lantern-1-1').answer_id,'1');
  for(const l of storyLevels)for(const [i,q] of l.questions.entries()){
   assert.deepEqual(byId.get(q.id),{question_id:q.id,answer_id:q.answer,choices:q.choices.map(c=>c.id).sort(),previous_id:i?l.questions[i-1].id:null});
  }
 }finally{await db.close();}
});

test('approved edits for the river, shelter and First Then stories keep all question IDs and historical answer keys',()=>{
 const chapter=id=>storyById.get('story-trail-'+id);
 const simplified=[
  [13,11,'I see the river.','I see the ___.'],
  [13,14,'The deer is by the river.','The ___ is by the river.'],
  [13,15,'The deer has a little ear.','The deer has a little ___.'],
  [15,12,'Take the umbrella.','Take the ___.'],
  [15,13,'Look at the roof.','Look at the ___.'],
 ];
 for(const [id,step,full,gap] of simplified){
  assert.equal(chapter(id).questions[step-1].beat.gap,gap);
  assert.equal(chapter(id).questions[step+4].beat.text,full);
 }
 const expected=[
  ['First, the map. Then, the gate.','What comes after the map?','gate map bag','gate'],
  ['First, the door. Then, the bag.','What is first?','bag book door','door'],
  ['First, take the pencil. Then, pick up the book.','What is next?','pencil book bag','book'],
  ['First, look at the tree. Then, walk to the bridge.','What is first?','tree bridge basket','tree'],
  ['First, take the apple. Then, get the basket.','What do you get after the apple?','apple bridge basket','basket'],
 ];
 const firstThen=chapter(38);
 assert.equal(firstThen.level,40);
 for(const [index,[sentence,prompt,words,answer]] of expected.entries()){
  const question=firstThen.questions[15+index];
  assert.equal(question.beat.text,sentence);
  assert.equal(question.beat.prompt,prompt);
  assert.deepEqual(question.choices.map(choice=>choice.word),words.split(' '));
  assert.equal(question.choices.find(choice=>choice.id===question.answer).word,answer);
  assert.ok(firstThen.questions[10+index].choices.some(choice=>choice.word===['map','door','pencil','tree','apple'][index]));
 }
});
