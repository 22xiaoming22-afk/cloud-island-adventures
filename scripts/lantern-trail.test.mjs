import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import levels from '../src/modules/PhraseAdventure/trailLevels.json' with {type:'json'};
import main from '../src/modules/PhraseAdventure/trailWordAudio.json' with {type:'json'};
import extra from '../src/modules/PhraseAdventure/trailExtraAudio.json' with {type:'json'};
import gloss from '../src/modules/PhraseAdventure/trailGloss.json' with {type:'json'};
import definitions from '../src/modules/PhraseAdventure/trailExtraGloss.json' with {type:'json'};
import {recordPhraseAnswer,allPhraseProgress} from '../src/modules/PhraseAdventure/content.mjs';
const root=new URL('../',import.meta.url),asset=u=>new URL('public'+u,root);
const sql=fs.readFileSync(new URL('supabase/migrations/20261103065506_lantern_trail_levels.sql',root),'utf8');
const lines=Object.values(JSON.parse(fs.readFileSync(asset('/assets/cultivation/speech-mini-v1/manifest.json'))).entries);
const words=s=>s.toLowerCase().replaceAll('’',"'").match(/[a-z]+(?:'[a-z]+)*/g)||[];
test('ten illustrated chapters, unique recorded lines, choices and server answer keys match',()=>{
 let progress,ids=new Set(),audio=new Set();assert.equal(levels.length,10);
 for (const [i,l] of levels.entries()){assert.equal(l.level,i+1);assert.equal(l.questions.length,5);for(const u of [l.image,l.after].filter(Boolean))assert.ok(fs.statSync(asset(u)).size>1000);
 for(const [j,q] of l.questions.entries()){assert.equal(q.id,'lantern-'+(i+1)+'-'+(j+1));ids.add(q.id);audio.add(q.audio);assert.ok(words(q.sentence).includes(q.word.toLowerCase()));assert.equal(new Set(q.choices.map(x=>x.label)).size,3);assert.equal(q.choices.filter(x=>x.id===q.answer).length,1);assert.ok(lines.some(x=>x.url===q.audio&&x.text===q.sentence),q.id);
 assert.ok(sql.includes("('"+q.id+"','"+q.answer+"','[\"1\",\"2\",\"3\"]'::jsonb,"+(j?"'"+l.questions[j-1].id+"'":"null")+")"));progress=recordPhraseAnswer(progress,q.id,q.answer);}}
 assert.equal(ids.size,50);assert.equal(audio.size,50);assert.deepEqual(allPhraseProgress(progress),{correct:50,total:1080});
});
test('every English story, question, option and hint word has a definition and playable PCM segment',()=>{
 const dict={...definitions,...gloss},clips={...extra,...main},files=new Map(),seen=new Set();
 for(const l of levels)for(const s of [l.intro,...l.questions.flatMap(q=>[q.sentence,q.prompt,q.clue,...q.choices.map(c=>c.label)])])for(const w of words(s))seen.add(w);
 for(const w of seen){assert.ok(dict[w]?.[0],w);const c=clips[w];assert.ok(c,w);if(!files.has(c.url))files.set(c.url,fs.readFileSync(asset(c.url)));const b=files.get(c.url),d=b.indexOf('data'),f=b.indexOf('fmt ');assert.ok(d>0&&f>0);const rate=b.readUInt32LE(f+12),stride=b.readUInt16LE(f+20),size=b.readUInt32LE(d+4),duration=size/rate/stride;
 assert.ok(c.start>=0&&c.end<=duration+.002&&c.end>c.start,w);let peak=0;for(let k=Math.floor(c.start*rate);k<Math.min(Math.floor(c.end*rate),Math.floor(size/stride));k++)peak=Math.max(peak,Math.abs(b.readInt16LE(d+8+k*stride)));assert.ok(peak>60,w);}
 assert.equal(seen.size,522);
});
