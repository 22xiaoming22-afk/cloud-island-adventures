import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {originalStoryOrder,storyLevels} from '../src/modules/PhraseAdventure/storyTrail.mjs';
import life from '../src/modules/PhraseAdventure/storyTrailLifeAudio.json' with {type:'json'};
import marin from '../src/modules/PhraseAdventure/storyTrailMarinAudio.json' with {type:'json'};
import existing from '../src/modules/PhraseAdventure/storyTrailExistingAudio.json' with {type:'json'};
import lines from '../src/modules/PhraseAdventure/phraseLineAudio.json' with {type:'json'};
import reviewed from '../src/modules/PhraseAdventure/storyTrailReviewedAudio.json' with {type:'json'};
import wordCues from '../src/modules/PhraseAdventure/trailWordAudio.json' with {type:'json'};
import extraCues from '../src/modules/PhraseAdventure/trailExtraAudio.json' with {type:'json'};

const file=url=>new URL('../public'+url,import.meta.url);
const read=url=>fs.readFileSync(file(url));
const priorStories=storyLevels.filter(story=>originalStoryOrder.includes(story.id));
const phrases=[...new Set(priorStories.flatMap(l=>[l.opening,...l.beats.flatMap(b=>[b.text,b.prompt].filter(Boolean))]))];
const words=[...new Set([...phrases.flatMap(l=>l.toLowerCase().match(/[a-z]+(?:['’][a-z]+)*/g)??[]).map(w=>w.replaceAll('’',"'")),...priorStories.flatMap(l=>l.questions.flatMap(q=>q.choices.map(c=>c.word)))])];

test('the eight beginner stories use exact sentence audio on questions 16–20 and one matching picture',()=>{
 assert.equal(storyLevels.flatMap(l=>l.questions).filter(q=>q.listeningSentence).length,40);
 const exact={...lines,...existing,...marin.lines,...life.lines};
 for(const l of storyLevels.filter(chapter=>!chapter.readingHelp))for(const [i,q] of l.questions.entries()){
  if(i<15){assert.equal(q.listeningSentence,undefined);continue;}
  const sentence=q.listeningSentence;
  assert.ok(sentence?.zh,q.id);
  const tokens=sentence.text.toLowerCase().match(/[a-z]+/g);
  assert.ok(tokens.length>=4&&tokens.length<=7,q.id);
  assert.match(sentence.text,/[.?]$/);
  assert.deepEqual(q.choices.filter(c=>tokens.includes(c.word)).map(c=>c.id),[q.answer],q.id);
  const wav=exact[sentence.text]&&read(exact[sentence.text]);
  assert.ok(wav&&wav.length>1000,sentence.text);
  assert.equal(wav.toString('ascii',0,4),'RIFF');
  assert.equal(wav.toString('ascii',8,12),'WAVE');
 }
});

test('every story line and clickable word across 40 levels has local, fixed playback',()=>{
 assert.equal(priorStories.length,40);
 assert.ok(words.length>=310);
 const direct={...existing,...lines,...reviewed};
 const cues={...extraCues,...wordCues};
 for(const text of phrases){
  const url=marin.lines[text]??direct[text];
  assert.ok(url?.startsWith('/assets/'),text);
  assert.ok(fs.statSync(file(url)).size>1000,text);
 }
 for(const word of words){
  const url=life.words[word]??marin.words[word]??direct[word]??cues[word]?.url;
  assert.ok(url?.startsWith('/assets/'),word);
  assert.ok(fs.statSync(file(url)).size>1000,word);
  if(!life.words[word]&&!marin.words[word]&&!direct[word])assert.ok(cues[word].end>cues[word].start,word);
 }
 const source=fs.readFileSync(new URL('../src/modules/PhraseAdventure/StoryTrailAdventure.tsx',import.meta.url),'utf8');
 assert.doesNotMatch(source,/speechSynthesis|SpeechSynthesisUtterance/);
 assert.match(source,/marinWords\[key\]/);
 assert.match(source,/marinLines\[text\]/);
 assert.match(source,/speaker\(beat.word,true\)/);
});

test('all 349 newly recorded or reused Marin samples are separate valid local PCM clips',()=>{
 assert.equal(Object.keys(marin.words).length,103);
 assert.equal(Object.keys(marin.lines).length,246);
 for(const word of ['banana','pencil'])assert.ok(marin.words[word]);
 for(const line of ['Cloud Fox has a picnic.','What do we open next?'])assert.ok(marin.lines[line]);
 const urls=[...Object.values(marin.words),...Object.values(marin.lines)];
 assert.equal(new Set(urls).size,349);
 for(const url of urls){
  assert.match(url,/^\/assets\/cultivation\/story-trail-marin-v1\/[a-f0-9]{24}\.wav$/);
  const wav=read(url);
  assert.equal(wav.toString('ascii',0,4),'RIFF',url);
  assert.equal(wav.toString('ascii',8,12),'WAVE',url);
  assert.equal(wav.readUInt32LE(24),24000,url);
  assert.equal(wav.readUInt32LE(40),wav.length-44,url);
  assert.ok(wav.length>=9600,url);
 }
});

test('every story sentence and tappable word reuses or plays the verified Marin bank',()=>{
 const extraAudio=JSON.parse(fs.readFileSync(new URL('../src/modules/PhraseAdventure/storyTrailCurriculumAudio.json',import.meta.url),'utf8'));
 const bank=Object.values(JSON.parse(fs.readFileSync(new URL('../public/assets/cultivation/speech-mini-v1/manifest.json',import.meta.url),'utf8')).entries);
 const valid=url=>url.startsWith('/assets/cultivation/story-trail-curriculum-marin-v1/')||bank.some(row=>row.url===url&&row.voice==='marin'&&row.model?.startsWith('gpt-'));
 for(const url of [...Object.values(extraAudio.lines),...Object.values(extraAudio.words)]){assert.ok(valid(url),url);assert.ok(fs.statSync(file(url)).size>1000,url);}
 for(const text of phrases)assert.ok(marin.lines[text]||reviewed[text]||extraAudio.lines[text],text);
 for(const word of words)assert.ok(life.words[word]||marin.words[word]||reviewed[word]||extraAudio.words[word],word);
});

test('story-time highlights use word timing from the actual narration file',()=>{
 const marks=JSON.parse(fs.readFileSync(new URL('../src/modules/PhraseAdventure/storyTrailWordTimings.json',import.meta.url),'utf8'));
 const curriculum=JSON.parse(fs.readFileSync(new URL('../src/modules/PhraseAdventure/storyTrailCurriculumAudio.json',import.meta.url),'utf8'));
 for(const text of new Set(storyLevels.flatMap(level=>level.beats.map(beat=>beat.text)))){
  const row=marks[text];
  assert.equal(row.url,life.lines[text]??curriculum.lines[text]??marin.lines[text]??reviewed[text]);
  assert.equal(row.times.length,text.match(/[A-Za-z]+(?:['’][A-Za-z]+)*/g).length,text);
  const wav=read(row.url),duration=(wav.length-44)/48000;
  for(const [i,[start,end]] of row.times.entries()){
   assert.ok(start>=0&&end>start&&end<=duration+.12,text);
   if(i)assert.ok(start>=row.times[i-1][1]-.011,text);
  }
 }
});

test('new and revised content has local verified audio for all prompts and vocabulary',()=>{
 const newOrRevised=storyLevels.filter(story=>!originalStoryOrder.includes(story.id)||['story-trail-13','story-trail-15','story-trail-38'].includes(story.id));
 const check=(kind,text)=>{const url=life[kind][text];assert.ok(url,text);const clip=read(url);assert.ok(clip.length>3000,text);assert.equal(clip.toString('ascii',0,4),'RIFF',text);};
 for(const chapter of newOrRevised){
  const isNew=!originalStoryOrder.includes(chapter.id);
  if(isNew){
   check('lines',chapter.opening);
   for(const beat of chapter.beats){check('words',beat.word);check('lines',beat.text);}
  }
  for(const row of chapter.questions.filter(q=>isNew||q.stage>=2)){
   if(row.listeningSentence)check('lines',row.listeningSentence.text);
   if(row.stage>=2&&!row.listeningSentence)check('lines',row.beat.text);
   if(row.stage>=2&&row.beat.prompt)check('lines',row.beat.prompt);
   for(const choice of row.choices)check('words',choice.word);
  }
 }
});
