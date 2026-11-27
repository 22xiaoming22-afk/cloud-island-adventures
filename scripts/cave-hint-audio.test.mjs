import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {CAVES} from '../outputs/sky-island-preview/cave/caveContent.mjs';
import {caveHints} from '../outputs/sky-island-preview/cave/caveHints.mjs';
import {listeningQuestion} from '../outputs/sky-island-preview/cave/caveListening.mjs';
import {childHint} from '../outputs/sky-island-preview/rig/hintPresentation.mjs';
import {matchFixedSpeech} from '../outputs/sky-island-preview/rig/fixedHintSpeech.mjs';

const asset=url=>new URL('../public'+url,import.meta.url);
const bank=Object.values(JSON.parse(readFileSync(asset('/assets/cultivation/speech-mini-v1/manifest.json'),'utf8')).entries);
function assertClip(url){
 const buffer=readFileSync(asset(url));
 assert.equal(buffer.toString('ascii',0,4),'RIFF',url);
 assert.equal(buffer.toString('ascii',8,12),'WAVE',url);
 assert.ok(buffer.length>1_000,url);
}

test('every authored cave map hint and rescue response has a matching complete English recording',()=>{
 const lines=[...Object.values(caveHints).filter(x=>typeof x==='string'),...Object.values(caveHints.rescueClue)];
 for(const c of CAVES.filter(c=>!c.dungeon))for(const type of ['safe','talk','free'])lines.push(caveHints[type](c.spirit.name));
 for(const line of lines){
  const clips=matchFixedSpeech(childHint(line),bank);
  assert.equal(clips?.length,1,line);
  assertClip(clips[0].url);
 }
});

test('each of the three connected cave rescue questions has its own English listening clip',()=>{
 const questions=CAVES.map(c=>listeningQuestion(c.id)).filter(Boolean);
 assert.equal(questions.length,3);
 assert.equal(new Set(questions.map(q=>q.audio)).size,3);
 for(const q of questions){assert.ok(bank.some(c=>c.url===q.audio),q.name);assertClip(q.audio);}
});
