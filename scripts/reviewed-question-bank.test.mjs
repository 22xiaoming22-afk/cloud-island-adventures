import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {storyLevels} from '../src/modules/PhraseAdventure/storyTrail.mjs';
import {levelRealmQuestions} from '../outputs/sky-island-preview/cave/levelRealmQuestions.mjs';
import revisions from '../src/modules/Cultivation/questionRevisions.json' with {type:'json'};
import reviewSource from '../src/modules/Cultivation/questionReview.generated.json' with {type:'json'};
import manifest from '../public/assets/cultivation/speech-mini-v1/manifest.json' with {type:'json'};
const require=createRequire(import.meta.url),ts=require('typescript');
const root=fileURLToPath(new URL('../',import.meta.url));
const memo=new Map();
function load(file){
 const full=resolve(root,file);
 if(memo.has(full))return memo.get(full);
 if(full.endsWith('.json'))return JSON.parse(readFileSync(full,'utf8'));
 const raw=readFileSync(full,'utf8'),mod={exports:{}};
 memo.set(full,mod.exports);
 const js=ts.transpileModule(raw,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 new Function('require','module','exports',js)(specifier=>{
  if(!specifier.startsWith('.')&&!specifier.startsWith('@/'))return require(specifier);
  const base=specifier.startsWith('@/')?resolve(root,'src',specifier.slice(2)):resolve(dirname(full),specifier);
  const input=[base,base+'.ts',base+'.mjs'].find(existsSync);
  return load(input);
 },mod,mod.exports);
 memo.set(full,mod.exports);
 return mod.exports;
}
const directory='src/modules/Cultivation/';
const {CULTIVATION_QUESTS}=load(directory+'cultivationContent.ts');
const {palaceQuestsForLevel}=load(directory+'leveledContent.ts');
const {leveledCaveQuest}=load(directory+'caveContent.ts');
const {leveledHelpQuest}=load(directory+'companionHelp.ts');
const {orderChoices}=load('src/modules/UI/orderChoices.ts');
const {normalizeSpeech,matchFixedSpeech}=load('src/modules/Speaking/fixedSpeech.ts');
const bank=Object.values(manifest.entries).sort((a,b)=>normalizeSpeech(b.text).length-normalizeSpeech(a.text).length);
const sourceChoices=reviewSource.scenes.flatMap(s=>s.choices);
const sourceTurns=reviewSource.scenes.flatMap(s=>s.turns.map(t=>({scene:s.id,...t})));
const usedLines=new Set();
function spokenLines(id){
 const row=sourceTurns.find(t=>t.id===id);
 assert.ok(row,id);
 const level=row.levels[0];
 const cave=['crystal-hollow','moss-den','glow-grotto'].includes(row.scene);
 const quest=cave?leveledCaveQuest(level,row.scene):row.scene.startsWith('cultivation-')?palaceQuestsForLevel(CULTIVATION_QUESTS,level).find(q=>q.id===row.scene):leveledHelpQuest(row.scene,level);
 assert.ok(quest,row.scene);
 return {opening:quest.speakingOpening??quest.opening,turn:quest.turns.find(t=>t.id===id)};
}
test('all 93 spreadsheet choices keep their written order and one correct answer at each applicable level',()=>{
 assert.equal(Object.keys(revisions.options).length,93);
 for(const choice of sourceChoices){
  const plan=revisions.options[choice.id];assert.ok(plan,choice.id);
  for(const level of choice.levels){
   const quest=choice.scene.startsWith('cultivation-')?palaceQuestsForLevel(CULTIVATION_QUESTS,level).find(q=>q.id===choice.scene):leveledCaveQuest(level,choice.scene);
   assert.ok(quest,choice.id);
   const order=orderChoices(quest.id,quest.choices);
   assert.deepEqual(order.map(c=>c.label),plan[0],choice.id+' Level '+level);
   assert.deepEqual(order.flatMap((c,index)=>c.correct?[index]:[]),[plan[1]],choice.id);
  }
 }
});
test('revised Level 1–2 scenes appear in their real missions without changing turn IDs',()=>{
 for(const [id,opening] of Object.entries(revisions.openings)){
  if(id.startsWith('choice-'))continue;
  const result=spokenLines(id);
  assert.ok(result.turn,id);assert.equal(result.opening,opening,id);
  assert.ok(opening.trim().split(/\s+/).length<=10,id);
  usedLines.add(opening);
 }
 for(const id of Object.keys(levelRealmQuestions))for(const [index,level] of [1,2].entries()){
  assert.equal(levelRealmQuestions[id][index].opening,leveledHelpQuest(id,level).opening,id);
 }
 assert.ok(leveledHelpQuest('water',4).opening.includes('Moon Lake'));
 assert.match(leveledHelpQuest('water',4).opening,/Let's stay on land/);
});
test('new words, reviewed openings, and explicit replacement lines use valid local audio',()=>{
 for(const text of new Set([...Object.values(revisions.reviewWords),...Object.values(revisions.openings),...Object.values(revisions.contractions),...usedLines])){
  assert.ok(matchFixedSpeech(text,bank),text);
 }
 for(const clip of bank.filter(clip=>clip.voice==='samantha-en-US')){
  const wav=readFileSync(resolve(root,'public'+clip.url));
  assert.equal(wav.toString('ascii',0,4),'RIFF',clip.text);
  assert.ok(wav.toString('ascii',8,12)==='WAVE'&&clip.seconds>0&&wav.length>4100,clip.text);
 }
});
test('the four revised Lantern Trail lines keep their blank and original question ID',()=>{
 for(const id of ['6-20','12-16','21-20','25-20']){
  const row=storyLevels.flatMap(l=>l.questions).find(q=>q.id==='story-trail-'+id);
  assert.ok(row,id);assert.match(row.beat.text,/^Let's /);assert.match(row.beat.gap,/^Let's .*___/);
 }
});

test('the Excel mini batch has 224 separate Marin WAVs, including all word and story cues',()=>{
 const audio=bank.filter(entry=>entry.batch==='excel-20261119');
 assert.equal(audio.length,224);
 assert.equal(new Set(audio.map(clip=>clip.url)).size,audio.length);
 for(const cue of Object.values(revisions.reviewWords))assert.equal(matchFixedSpeech(cue,bank)?.[0]?.batch,'excel-20261119',cue);
 for(const clip of audio){
  assert.equal(clip.model,'gpt-realtime-2.1-mini');
  assert.equal(clip.voice,'marin');
  assert.match(clip.url,/^\/assets\/cultivation\/speech-mini-v1\/[a-f0-9]{24}\.wav$/);
  const wav=readFileSync(resolve(root,'public'+clip.url));
  assert.equal(wav.toString('ascii',0,4),'RIFF');
  assert.equal(wav.toString('ascii',8,16),'WAVEfmt ');
  assert.equal(wav.readUInt16LE(22),1);
  assert.equal(wav.readUInt32LE(24),24000);
  assert.equal(wav.readUInt16LE(34),16);
  assert.equal(wav.readUInt32LE(40),wav.length-44);
  assert.ok(Math.abs((wav.length-44)/48000-clip.seconds)<.001);
 }
 const storyAudio=JSON.parse(readFileSync(resolve(root,'src/modules/PhraseAdventure/storyTrailReviewedAudio.json'),'utf8'));
 assert.equal(Object.keys(storyAudio).length,5);
 for(const [text,url] of Object.entries(storyAudio))assert.equal(matchFixedSpeech(text,bank)?.[0]?.url,url,text);
});
