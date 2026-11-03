import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import clips from '../src/modules/PhraseAdventure/phraseLineAudio.json' with {type:'json'};
import levels from '../src/modules/PhraseAdventure/trailLevels.json' with {type:'json'};
import {PHRASE_LESSONS} from '../src/modules/PhraseAdventure/content.mjs';
test('all authored phrases, choices, prompts, feedback and individual story sentences have local voiced audio',()=>{
 const texts=['That fits the story.','Not saved yet. Check your connection and try again.','Your answer is not confirmed yet. Please check your connection and try again.'];
 for(const c of levels){texts.push(c.intro,c.title);for(const q of c.questions)texts.push(q.prompt,q.sentence,q.clue,...q.choices.map(c=>c.label));}
 for(const l of PHRASE_LESSONS)for(const p of l.phrases){texts.push(p.sentence,p.context);for(const q of p.questions)texts.push(q.prompt,q.clue,q.feedback,...q.choices.map(c=>c.label));}
 const expected=new Set(texts.flatMap(s=>[s,...s.match(/[^.!?]+(?:[.!?]+|$)/g).map(x=>x.trim())]));assert.deepEqual(new Set(Object.keys(clips)),expected);
 for(const t of expected){assert.match(clips[t],/^\/assets\/cultivation\/[\w-]+\/[\w-]+\.wav$/);const b=fs.readFileSync(new URL('../public'+clips[t],import.meta.url));const d=b.indexOf('data');assert.ok(b.toString('ascii',0,4)==='RIFF'&&d>=0&&b.readUInt32LE(d+4)>2000,t);let peak=0;for(let i=d+8;i+1<b.length;i+=14)peak=Math.max(peak,Math.abs(b.readInt16LE(i)));assert.ok(peak>100,t);}
});
