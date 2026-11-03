// Offline authoring only. Pass the compiled Flite cmu_us_slt executable.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {PHRASE_LESSONS} from '../src/modules/PhraseAdventure/content.mjs';
import levels from '../src/modules/PhraseAdventure/trailLevels.json' with {type:'json'};
const base='public/assets/cultivation',folder=base+'/phrase-lines-v1',lines=new Set();
if(fs.existsSync(base+'/phrase-mini-v1'))throw Error('Mini recordings are installed. Do not overwrite the live sentence index with offline speech.');
function add(s){if(!s)return;lines.add(s);for(const part of s.match(/[^.!?]+(?:[.!?]+|$)/g)||[])lines.add(part.trim());}
for(const l of levels){add(l.title);add(l.intro);for(const q of l.questions){[q.sentence,q.prompt,q.clue,...q.choices.map(c=>c.label)].forEach(add);}}
for(const l of PHRASE_LESSONS){for(const p of l.phrases){[p.sentence,p.context,...p.questions.flatMap(q=>[q.prompt,q.clue,q.feedback,...q.choices.map(c=>c.label)])].forEach(add);}}
add('That fits the story.');add('Not saved yet. Check your connection and try again.');add('Your answer is not confirmed yet. Please check your connection and try again.');
const prior=new Map(Object.values(JSON.parse(fs.readFileSync(base+'/speech-mini-v1/manifest.json')).entries).map(e=>[e.text,e.url]));
fs.mkdirSync(folder,{recursive:true});const index={};
for(const text of [...lines].sort()){if(prior.has(text)){index[text]=prior.get(text);continue;}
 const filename=createHash('sha256').update(text).digest('hex').slice(0,18)+'.wav',file=path.join(folder,filename);
 execFileSync(process.argv[2],['-t',text.replaceAll('’',"'").replaceAll('___',' blank '),'-o',file]);
 index[text]='/assets/cultivation/phrase-lines-v1/'+filename;
}
fs.writeFileSync('src/modules/PhraseAdventure/phraseLineAudio.json',JSON.stringify(index,null,1)+'\n');
fs.copyFileSync(base+'/lantern-words-v1/FLITE-LICENSE.txt',folder+'/FLITE-LICENSE.txt');
console.log(Object.keys(index).length,'fixed English lines covered');
