import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import ts from 'typescript';
import * as content from '../src/modules/PhraseAdventure/content.mjs';
import * as trail from '../src/modules/PhraseAdventure/storyTrail.mjs';
import * as phonics from '../src/modules/PhraseAdventure/lanternPhonics.mjs';

const require=createRequire(import.meta.url);
const source=new URL('../src/modules/PhraseAdventure/StoryTrailAdventure.tsx',import.meta.url);
const compiled=ts.transpileModule(fs.readFileSync(source,'utf8'),{
 compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022},
}).outputText;

function fixture(progress,chinese=true,phonicsSaveKey,storage=new Map()){
 const states=[],refs=[],played=[],rates=[];let state=0,ref=0;
 class Audio {
  constructor(src){this.src=src;}
  play(){played.push(this.src);rates.push(this.playbackRate);return Promise.resolve();}
  pause(){}
 }
 const react={
  useState(initial){const i=state++;if(!(i in states))states[i]=initial;return [states[i],next=>{states[i]=next;}];},
  useRef(initial){const i=ref++;return refs[i]??={current:initial};},
  useEffect(){},
  useSyncExternalStore(_subscribe,getSnapshot){return getSnapshot();},
 };
 const module={exports:{}};
 const deps={
  react,'react/jsx-runtime':require('react/jsx-runtime'),
  '@/modules/Operations/InsightsContext':{useInsights:()=>null},
  './content.mjs':content,'./storyTrail.mjs':trail,'./storyTrailGloss.mjs':{storyGloss:{}},'./lanternPhonics.mjs':phonics,
  '../Adventure/ChineseHints':{useChineseHints:()=>[true,()=>{}],bilingual:(_zh,en)=>en,ChineseHintsSwitch:()=>null},
  './TrailAdventure':{},'./PhraseAdventure':{},'next/image':{__esModule:true,default:()=>null},
  './TrailAdventure.module.css':{__esModule:true,default:new Proxy({},{get:(_,key)=>key})},
 };
 const localStorage={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)};
 vm.runInNewContext(compiled,{Audio,localStorage,exports:module.exports,require:name=>{
  if(Object.hasOwn(deps,name))return deps[name];
  if(name.endsWith('.json'))return {__esModule:true,default:JSON.parse(fs.readFileSync(new URL(name,source),'utf8'))};
  throw Error('Unexpected import: '+name);
 }});
 const render=()=>{state=ref=0;return module.exports.StoryTrailAdventure({progress,chinese,phonicsSaveKey,onProgress:next=>{progress=next;},onBack:()=>{}});};
 const button=(tree,predicate)=>nodes(tree,node=>node.type==='button'&&predicate(node))[0];
 return {render,played,rates,async click(predicate){const selected=button(render(),predicate);assert.ok(selected);await selected.props.onClick();}};
}

function nodes(tree,predicate){
 if(Array.isArray(tree))return tree.flatMap(node=>nodes(node,predicate));
 if(tree==null||typeof tree!=='object')return [];
 if(tree.type?.name==='OnsetPrompt')return nodes(tree.type(tree.props),predicate);
 return [...(predicate(tree)?[tree]:[]),...nodes(tree.props?.children,predicate)];
}
function words(tree){
 if(Array.isArray(tree))return tree.map(words).join('');
 if(tree?.type?.name==='OnsetPrompt')return words(tree.type(tree.props));
 return typeof tree==='string'?tree:tree?.props?words(tree.props.children):'';
}
const caption=value=>node=>words(node).includes(value);
const speakers=tree=>nodes(tree,n=>n.props?.className==='linePlay');
const choice=(tree,index)=>nodes(tree,n=>n.props?.['data-answer-choice']===true)[index];
const hasReview=tree=>nodes(tree,n=>n.props?.className==='answerReview').length>0;
const ready=trail.storyLevels.find(level=>level.title==='Ready for School');

test('the opening plays on level entry, and listening questions play on start, next and resume, while a confirmed question stays quiet',async()=>{
 const f=fixture();
 const open=()=>f.click(caption(ready.title));
 const first=ready.questions[0];
 await open();
 assert.equal(f.played.length,1);
 await f.click(caption('Start the story'));
 assert.equal(f.played.length,2);
 assert.match(f.played[1],/\.(wav|mp3|m4a)$/);
 await f.click(caption('Story map'));
 await open();
 assert.deepEqual(f.played,[f.played[0],f.played[1],f.played[1]]);
 await choice(f.render(),Number(first.answer)-1).props.onClick();
 await f.click(caption('Story map'));
 await open();
 assert.equal(f.played.length,3);
 await f.click(caption('Next'));
 assert.equal(f.played.length,4);
});

test('active chapter hides vocabulary and answer recordings until the finish, including after map navigation and replay',async()=>{
 const f=fixture();
 const open=()=>f.click(caption(ready.title));
 await open();
 assert.equal(speakers(f.render()).filter(n=>n.props['aria-label']==='Listen: backpack').length,1);
 await f.click(caption('Start the story'));
 for(const [i,row] of ready.questions.entries()){
  const kind=trail.storyQuestionMode(ready.catalogLevel,row.stage),expected=kind===1?0:1;
  assert.equal(speakers(f.render()).length,expected,row.id);
  assert.equal(nodes(f.render(),n=>n.props?.['aria-label']?.startsWith('Hear ')).length,0,row.id);
  assert.equal(nodes(f.render(),n=>n.type==='details').length,0,row.id);
  if(i===0){
   await choice(f.render(),Number(row.answer)%3).props.onClick();
   assert.match(words(f.render()),/listen again/);
   await f.click(caption('Story map'));await open();
   assert.doesNotMatch(words(f.render()),/Start the story|Meet five words/);
  }
  await choice(f.render(),Number(row.answer)-1).props.onClick();
  assert.equal(speakers(f.render()).length,expected,row.id+' after confirming');
  assert.ok(!hasReview(f.render()));
  await f.click(caption(i===19?'Finish the story':'Next'));
  if(i===9){assert.ok(!hasReview(f.render()));await f.click(caption('Continue the story'));}
 }
 await f.click(caption('Skip story'));
 const review=nodes(f.render(),n=>n.props?.className==='answerReview')[0];
 assert.ok(review);
 assert.equal(nodes(review,n=>n.type==='li').length,20);
 assert.match(words(review),/背包/);
 assert.ok(speakers(review).some(n=>n.props['aria-label']==='Listen: backpack'));
 await f.click(caption('Play again'));await f.click(caption('Start the story'));
 await f.click(caption('Story map'));await open();
 assert.doesNotMatch(words(f.render()),/Start the story|Meet five words/);
});

test('resuming saved questions does not reopen the in-progress vocabulary',async()=>{
 for(const markedCorrect of [false,true]){
  const first=ready.questions[0];
  const progress=content.recordPhraseAnswer(undefined,first.id,markedCorrect?first.answer:String(Number(first.answer)%3+1));
  const f=fixture(progress);
  await f.click(caption(ready.title));
  assert.match(words(f.render()),markedCorrect?/2 \/ 10/:/1 \/ 10/);
  assert.doesNotMatch(words(f.render()),/Meet five words/);
 }
});

test('6A plays twelve prompts across six contrasts including pen/pin automatically on entry and next',async()=>{
 const f=fixture();
 const clips={...JSON.parse(fs.readFileSync(new URL('storyTrailMarinAudio.json',source),'utf8')).words,...JSON.parse(fs.readFileSync(new URL('storyTrailCurriculumAudio.json',source),'utf8')).words};
 for(const item of ['cap','cup','pin','pen','pan','hat','hot','ship','sheep']){
  clips[item]=phonics.phonicsVoice[item];
  assert.match(clips[item],/^\/assets\/cultivation\/lantern-phonics-marin-v1\//,item);
  const wav=fs.readFileSync(new URL('../public'+clips[item],import.meta.url));
  assert.ok(wav.length>6000,item);
  assert.equal(wav.toString('ascii',0,4),'RIFF',item);
  assert.equal(wav.toString('ascii',8,12),'WAVE',item);
 }
 const word=value=>node=>words(node)===value;
 const option=value=>nodes(f.render(),node=>node.type==='button'&&word(value)(node))[0];
 const pairs=[['cat','car'],['cup','cap'],['pen','pin'],['pan','pen'],['hat','hot'],['sheep','ship'],['car','cat'],['cap','cup'],['pin','pen'],['pen','pan'],['hot','hat'],['ship','sheep']];
 await f.click(caption('6A · Vowels and first sounds'));
 assert.match(words(f.render()),/Vowel sounds/);
 for(const [index,[target,other]] of pairs.entries()){
  assert.equal(f.played.at(-1),clips[target]);
  assert.equal(option(target).props.disabled,false);
  assert.equal(option(other).props.disabled,false);
  for(const name of [target,other]){
   assert.ok(phonics.phonicsArt[name],name);
   assert.equal(nodes(option(name),node=>node.props?.src===phonics.phonicsArt[name]).length,1,name);
  }
  assert.equal(nodes(f.render(),node=>node.type==='button'&&(node.props['aria-label']==='Listen: '+target||node.props['aria-label']==='Listen: '+other)).length,0);
  if(index===0){
   await f.click(word(other));
   assert.match(words(f.render()),/Listen again and try once more/);
   assert.doesNotMatch(words(f.render()),/You found it!|Next →/);
   const beforeReplay=f.played.length;
   await f.click(caption('Listen to the word'));
   assert.equal(f.played.length,beforeReplay+1);
   assert.equal(f.played.at(-1),clips[target]);
  }
  await f.click(word(target));
  assert.equal(option(target).props['data-result'],'yes');
  assert.equal(f.played.at(-1),clips[target]);
  await f.click(caption(index===pairs.length-1?'First sounds':'Next'));
 }
 assert.match(words(f.render()),/Which word starts the same way/);
 for(const row of phonics.firstSounds){
  assert.equal(f.played.at(-1),phonics.phonicsVoice[row.word]??clips[row.word]);
  const answer=phonics.practiceAnswer(row);
  const choices=nodes(f.render(),node=>node.type==='button'&&caption('Choose')(node));
  await choices[row.choices.indexOf(answer)].props.onClick();
  await f.click(caption('Next'));
 }
 await f.click(caption('Story map'));
 await f.click(caption('6B · Build the word'));
 for(const letter of ['c','a','t'])await f.click(word(letter));
 assert.match(words(f.render()),/Next →/);
});

test('6B has twelve different spellings and new-word reading is silent until the learner asks for help',async()=>{
 const f=fixture(undefined,false),exact=value=>node=>words(node)===value;
 const clips={...JSON.parse(fs.readFileSync(new URL('storyTrailMarinAudio.json',source),'utf8')).words,...JSON.parse(fs.readFileSync(new URL('storyTrailCurriculumAudio.json',source),'utf8')).words};
 await f.click(caption('6B · Build the word'));
 for(const [index,word] of phonics.spellRounds.entries()){
  assert.match(words(f.render()),new RegExp((index+1)+' / 12'));
  assert.equal(f.played.at(-1),phonics.phonicsVoice[word]??clips[word],word);
  for(const letter of word)await f.click(node=>!node.props.disabled&&exact(letter)(node));
  await f.click(caption('Next'));
 }
 const before=f.played.length;
 await f.click(caption('Read a new word'));
 assert.equal(f.played.length,before);
 assert.match(words(f.render()),/Read the word\. Pick a picture/);
 assert.doesNotMatch(words(f.render()),/fin|Listen to the word/);
 await f.click(node=>node.props['aria-label']==='Hear the sound for f');
 assert.equal(f.played.at(-1),phonics.phonicsLetterSound('f'));
 await f.click(caption('Hear it slowly'));
 assert.equal(f.played.at(-1),phonics.phonicsVoice.fan);
 assert.equal(f.rates.at(-1),.7);
 await f.click(node=>node.props['aria-label']==='Picture 2');
 assert.match(words(f.render()),/Tap a letter for a clue/);
 assert.equal(f.rates.at(-1),.7);
 await f.click(node=>node.props['aria-label']==='Picture 1');
 assert.match(words(f.render()),/You found it!/);
 assert.equal(f.rates.at(-1),1);
 const after=f.played.length;
 await f.click(caption('Next'));
 assert.equal(f.played.length,after);
});

test('later reviews unlock on completed stories and award a scoped badge only after the full set',async()=>{
 const level=trail.storyLevels[6];
 const empty=fixture();
 await empty.click(caption('Small sentences'));
 assert.doesNotMatch(words(empty.render()),/Level 7 · Sound review/);
 let progress;
 for(const q of level.questions)progress=content.recordPhraseAnswer(progress,q.id,q.answer);
 const badges=new Map();
 const f=fixture(progress,false,'local:1',badges);
 await f.click(caption('Small sentences'));
 await f.click(caption('Level 7 · Sound review'));
 assert.match(words(f.render()),/1 \/ 3/);
 await f.click(node=>node.props['aria-label']==='Picture 2');
 await f.click(caption('Next'));
 assert.equal(badges.size,0);
 await f.click(node=>node.props['aria-label']==='Picture 1');
 await f.click(caption('Next'));
 assert.match(words(f.render()),/Which word starts the same way/);
 const answers=nodes(f.render(),node=>node.type==='div'&&node.props.className==='listenChoice');
 const book=answers.find(item=>nodes(item,node=>node.props?.['aria-label']==='Listen: book').length===1);
 nodes(book,node=>node.type==='button'&&words(node)==='Choose')[0].props.onClick();
 assert.equal(badges.size,0);
 await f.click(caption('Next'));
 assert.match(words(f.render()),/Phonics badge collected/);
 assert.deepEqual([...badges],[['skysprig.lantern-phonics-badges.v1:local:1','[7]']]);
 await f.click(caption('Done'));
 assert.match(words(f.render()),/Level 7 · Sound review/);
 const collected=f=>nodes(f.render(),n=>n.type==='li'&&n.props['data-collected']).map(words);
 assert.deepEqual(collected(fixture(progress,false,'local:1',badges)),['Level 7Collected']);
 assert.deepEqual(collected(fixture(progress,false,'local:2',badges)),[]);
 assert.deepEqual(phonics.phonicsBadgeLevels('[7,7,17,999,"8"]'),[7,17]);
});

test('phonics banks cover five short vowels and six additional onsets, with exactly one answer and local media',()=>{
 assert.equal(new Set(phonics.spellRounds).size,12);
 assert.deepEqual([...new Set(phonics.spellRounds.map(word=>word[1]))].sort(),['a','e','i','o','u']);
 const readings=[...phonics.newWordReads,...Object.values(phonics.phonicsReviews).flat()];
 assert.deepEqual([...new Set(readings.filter(row=>row.kind==='onset').map(row=>row.word[0]))].sort(),['b','m','p','s','t','w']);
 const assets=new Set(Object.values(phonics.phonicsVoice));
 for(const word of phonics.spellRounds)assert.match(word,/^[a-z][aeiou][a-z]$/);
 for(const row of [...readings,...phonics.firstSounds]){
  assert.equal(new Set(row.choices).size,row.choices.length);
  assert.equal(row.choices.filter(word=>row.kind==='read'?word===row.word:word[0]===row.word[0]).length,1,row.word);
  if(row.kind==='read')assert.ok(row.choices.every(choice=>choice[0]===row.word[0]),row.word);
  if(row.kind==='read')for(const letter of row.word){
   const sound=phonics.phonicsLetterSound(letter);assert.ok(sound,letter);assets.add(sound);
  }
 }
 const pictureWords=new Set([...phonics.spellRounds,...[...readings,...phonics.firstSounds].flatMap(row=>row.choices)]);
 for(const word of pictureWords)assert.ok(phonics.phonicsArt[word],word);
 const refreshed={cap:'cap-baseball',hot:'hot-steaming-cup',lid:'lid-on-cup',mat:'mat-at-door'};
 for(const [word,picture] of Object.entries(phonics.phonicsArt)){
  const art=fs.readFileSync(new URL('../public'+picture,import.meta.url));
  if(Object.hasOwn(refreshed,word)){
   assert.equal(picture,`/assets/cultivation/lantern-phonics-v1/${refreshed[word]}.webp`);
   assert.equal(art.toString('ascii',8,12),'WEBP',word);
   assert.ok(art.length<=24*1024,word+' picture budget');
  }else{
   assert.match(picture,/^\/assets\/cultivation\/lantern-phonics-v1\/[a-z-]+\.svg$/,word);
   assert.ok(art.length<=1500,word+' picture budget');
   assert.match(art.toString('utf8'),/viewBox="0 0 112 112"/,word);
  }
  assets.add(picture);
 }
 for(const row of phonics.newWordReads)assert.ok(!trail.storyWords[row.word]&&!phonics.spellRounds.includes(row.word),row.word);
 const newTargets=new Set();
 for(const [level,rows] of Object.entries(phonics.phonicsReviews)){
  assert.ok(rows.length>=3&&rows.length<=5);
  assert.ok(rows.every(row=>row.choices.length===(Number(level)>=17?3:2)),level);
  const novel=rows.filter(row=>row.newWord);
  assert.equal(novel.length,1,level);
  assert.equal(novel[0].kind,'read',level);
  assert.ok(!newTargets.has(novel[0].word),level);
  newTargets.add(novel[0].word);
  const taught=new Set(trail.storyLevels.slice(0,Number(level)).flatMap(level=>level.beats.map(beat=>beat.word)));
  for(const row of rows)assert.equal(taught.has(row.word),!row.newWord,level+': '+row.word);
 }
 for(const url of assets)assert.ok(fs.statSync(new URL('../public'+url,import.meta.url)).size>100,url);
});
