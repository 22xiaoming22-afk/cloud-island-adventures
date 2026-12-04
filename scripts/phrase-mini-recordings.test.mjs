import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import clips from '../src/modules/PhraseAdventure/phraseLineAudio.json' with {type:'json'};
import words from '../src/modules/PhraseAdventure/trailExtraAudio.json' with {type:'json'};
const url=(kind,text)=>'/assets/cultivation/phrase-mini-v1/'+createHash('sha256').update(kind+':'+text).digest('hex').slice(0,24)+'.wav';
test('the new Marin batch ships 451 indivisible lines and 374 independently playable words',()=>{
 const lines=Object.entries(clips).filter(([,v])=>v.includes('/phrase-mini-v1/'));
 assert.equal(lines.length,451);assert.equal(Object.keys(words).length,374);
 for(const [text,v] of lines)assert.equal(v,url('line',text.replace(/travelers?/g,word=>word.replace('travel','travell'))));
 for(const [text,cue] of Object.entries(words)){assert.equal(cue.url,url('word',text.replace(/^travelers?$/,word=>word.replace('travel','travell'))));assert.equal(cue.start,0);assert.ok(cue.end>.1);}
 for(const file of [...lines.map(([,v])=>v),...Object.values(words).map(w=>w.url)]){
  const b=fs.readFileSync(new URL('../public'+file,import.meta.url));assert.equal(b.readUInt32LE(24),24000);assert.equal(b.readUInt32LE(40),b.length-44);
 }
});
