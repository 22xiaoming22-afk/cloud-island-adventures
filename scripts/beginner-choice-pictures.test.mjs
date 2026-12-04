import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

const root=new URL('../',import.meta.url);
const read=p=>fs.readFileSync(new URL(p,root),'utf8');
const asModule=source=>'data:text/javascript;base64,'+Buffer.from(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText).toString('base64');
const speakingLevels=asModule(read('src/modules/Speaking/speakingLevels.ts'));
const orders=asModule(read('src/modules/UI/orderChoices.ts'));
const revisionsData=asModule('export default '+read('src/modules/Cultivation/questionRevisions.json'));
const revisions=asModule(read('src/modules/Cultivation/questionRevisions.ts')
 .replace("'./questionRevisions.json'",JSON.stringify(revisionsData))
 .replace("'../UI/orderChoices'",JSON.stringify(orders)));
const {beginnerChoicePicture}=await import(asModule(read('src/modules/Speaking/beginnerPictures.ts')));
const {PALACE_STARTERS,HELP_STARTERS,CAVE_STARTERS,levelTurns}=await import(asModule(read('src/modules/Cultivation/leveledContent.ts')
 .replace("'@/modules/Speaking/speakingLevels'",JSON.stringify(speakingLevels))
 .replace("'./bridgeSpeaking.json'",JSON.stringify(asModule('export default '+read('src/modules/Cultivation/bridgeSpeaking.json'))))
 .replace("'./questionRevisions'",JSON.stringify(revisions))));
const starters=[...Object.entries(PALACE_STARTERS),...Object.entries(HELP_STARTERS),...Object.entries(CAVE_STARTERS)];

test('every authored beginner pair has two distinguishable pictures without a generic placeholder',()=>{
 assert.ok(starters.length>=74);
 for(const [scene,[,correct,other]] of starters){
  const pictures=[correct,other].map(beginnerChoicePicture);
  assert.notEqual(pictures[0],pictures[1],scene);
  for(const art of pictures){
   assert.ok(art&&art!=='👀',scene);
   if(art.startsWith('/'))assert.ok(fs.statSync(new URL('public'+art,root)).size>50,art);
  }
 }
});

test('all Level 1 and 2 turns keep the authored picture pairs, without changing the answer model',()=>{
 for(const [scene,starter] of starters)for(const level of [1,2]){
  const [question,answer,other]=starter;
  const [turn]=levelTurns([{id:scene}],level,starter);
  assert.deepEqual(new Set(turn.beginnerChoices),new Set([answer,other]),scene);
  assert.equal(turn.hints[1],answer+'.',scene);
  assert.equal(turn.prompt,level===1?question:question+' '+turn.beginnerChoices.join(' or ')+'?',scene);
 }
});
