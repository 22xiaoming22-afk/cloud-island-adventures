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
 const states=[],refs=[],played=[],rates=[],activity=[];let state=0,ref=0,currentAudio;
 class Audio {
  constructor(src){this.src=src;currentAudio=this;}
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
  '@/modules/Operations/ActivityPing':{useActivityArea:area=>activity.push(area)},
  '../../../outputs/sky-island-preview/rig/spiritVocabularyAudio.mjs':require('../outputs/sky-island-preview/rig/spiritVocabularyAudio.mjs'),
  './content.mjs':content,'./storyTrail.mjs':trail,'./storyTrailGloss.mjs':{storyGloss:{}},'./lanternPhonics.mjs':phonics,
  '../Adventure/ChineseHints':{useChineseHints:()=>[true,()=>{}],bilingual:(_zh,en)=>en,ChineseHintsSwitch:()=>null},
  './TrailAdventure':{LegacyTrailAdventure:function LegacyTrailAdventure(){return null;}},'./PhraseAdventure':{},'next/image':{__esModule:true,default:()=>null},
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
 return {render,played,rates,activity,progress:()=>progress,finishAudio(){currentAudio?.onended?.();},async click(predicate){const selected=button(render(),predicate);assert.ok(selected);await selected.props.onClick();}};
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
 return typeof tree==='string'||typeof tree==='number'?String(tree):tree?.props?words(tree.props.children):'';
}
const caption=value=>node=>words(node).includes(value);
const speakers=tree=>nodes(tree,n=>n.props?.className==='linePlay');
const choice=(tree,index)=>nodes(tree,n=>n.props?.['data-answer-choice']===true)[index];
const hasReview=tree=>nodes(tree,n=>n.props?.className==='answerReview').length>0;
const ready=trail.storyLevels.find(level=>level.title==='Ready for School');

test('story introductions show a translation of the opening when Chinese hints are on',async()=>{
 const entries=[
  ['A Picnic for Cloud Fox','Cloud Fox has a picnic.','雲狐去野餐。'],
  ['Ready for School','We are ready for school.','我們準備好去上學了。'],
 ];
 for(const [title,opening,translation] of entries)for(const chinese of [true,false]){
  const f=fixture(undefined,chinese);
  await f.click(caption(title));
  const tree=f.render();
  const screen=words(tree);
  assert.ok(speakers(tree).some(button=>button.props['aria-label']==='Listen: '+opening));
  assert.equal(screen.includes(translation),chinese);
  assert.ok(!screen.includes(trail.storyLevels.find(level=>level.title===title).intro));
 }
 assert.ok(trail.storyLevels.every(level=>level.openingZh?.trim()));
});

test('each cloze has an earlier picture-word lesson for its target and a recorded full sentence',()=>{
 for(const chapter of trail.storyLevels){
  const taught=new Set();
  for(const row of chapter.questions){
   const kind=trail.storyQuestionMode(chapter.id,row.stage);
   if(kind===1)taught.add(row.beat.word);
   if(kind!==2)continue;
   assert.ok(taught.has(row.beat.word),row.id);
   assert.equal(chapter.questions.filter(q=>trail.storyQuestionMode(chapter.id,q.stage)===2&&q.beat.word===row.beat.word).length,1,row.id);
  }
 }
});

test('a correct picture answer models the later cloze sentence, which stays hidden until the blank is filled',async()=>{
 const chapter=trail.storyById.get('story-trail-4');
 const model='Take an umbrella.';
 for(const position of [6,11]){
  const row=chapter.questions[position];let progress;
  for(const done of chapter.questions.slice(0,position))progress=content.recordPhraseAnswer(progress,done.id,done.answer);
  const f=fixture(progress,false);
  await f.click(caption('Small sentences'));await f.click(caption(chapter.title));
  assert.ok(!words(f.render()).includes(model));
  await choice(f.render(),row.choices.findIndex(c=>c.id!==row.answer)).props.onClick();
  assert.ok(!words(f.render()).includes(model));assert.equal(f.played.length,0);
  await choice(f.render(),row.choices.findIndex(c=>c.id===row.answer)).props.onClick();
  assert.ok(words(f.render()).includes(model));assert.equal(f.played.length,1);
  await f.click(n=>n.props['aria-label']==='Hear the sentence again');
  assert.equal(f.played.length,2);assert.equal(f.played[0],f.played[1]);
 }
});

test('both the Lantern Trail map and active story report the Lantern Trail area',async()=>{
 const f=fixture();
 f.render();await f.click(caption(ready.title));f.render();
 assert.deepEqual(f.activity,['story','story','story']);
});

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
 assert.equal(nodes(f.render(),n=>n.type==='button'&&n.props['aria-label']==='Listen: backpack').length,1);
 await f.click(caption('Start the story'));
 for(const [i,row] of ready.questions.entries()){
  const kind=trail.storyQuestionMode(ready.id,row.stage),expected=kind===1?0:1;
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
 await f.click(caption('Skip review'));
 const review=nodes(f.render(),n=>n.props?.className==='answerReview')[0];
 assert.ok(review);
 assert.equal(nodes(review,n=>n.type==='li').length,20);
 assert.match(words(review),/背包/);
 assert.ok(speakers(review).some(n=>n.props['aria-label']==='Listen: backpack'));
 await f.click(caption('Play again'));await f.click(caption('Start the story'));
 await f.click(caption('Story map'));await open();
 assert.doesNotMatch(words(f.render()),/Start the story|Meet five words/);
});

test('previous question reviews confirmed answers without changing progress or the current attempt',async()=>{
 const f=fixture(),previous=caption('Previous question'),next=caption('Next');
 await f.click(caption(ready.title));
 await f.click(caption('Start the story'));
 assert.equal(nodes(f.render(),node=>node.type==='button'&&previous(node)).length,0);
 for(const row of ready.questions.slice(0,2)){
  await choice(f.render(),Number(row.answer)-1).props.onClick();
  await f.click(next);
 }
 const current=ready.questions[2];
 const wrongIndex=Number(current.answer)%3;
 await choice(f.render(),wrongIndex).props.onClick();
 const saved=f.progress();
 await f.click(previous);
 const reviewed=f.render();
 assert.match(words(reviewed),/2 \/ 10/);
 const confirmed=choice(reviewed,Number(ready.questions[1].answer)-1);
 assert.equal(confirmed.props.disabled,true);
 assert.equal(confirmed.props['data-result'],'yes');
 await confirmed.props.onClick();
 await f.click(previous);
 assert.match(words(f.render()),/1 \/ 10/);
 await f.click(next);
 await f.click(next);
 assert.match(words(f.render()),/3 \/ 10/);
 assert.equal(choice(f.render(),wrongIndex).props['data-result'],'retry');
 await f.click(previous);
 await f.click(caption('Story map'));
 await f.click(caption(ready.title));
 assert.match(words(f.render()),/3 \/ 10/);
 assert.equal(f.progress(),saved);
});

test('checkpoint lets the player review question ten and continue at eleven',async()=>{
 const saved=ready.questions.slice(0,9).reduce((progress,row)=>content.recordPhraseAnswer(progress,row.id,row.answer),undefined);
 const f=fixture(saved),lastListening=ready.questions[9];
 await f.click(caption(ready.title));
 await choice(f.render(),Number(lastListening.answer)-1).props.onClick();
 await f.click(caption('Next'));
 assert.match(words(f.render()),/You finished 10 listening questions/);
 await f.click(caption('Previous question'));
 assert.match(words(f.render()),/10 \/ 10/);
 await f.click(caption('Next'));
 assert.equal(choice(f.render(),0).props.disabled,false);
 assert.doesNotMatch(words(f.render()),/You finished 10 listening questions/);
});

test('completed chapters label vocabulary review, sentence review and stories by what is played',async()=>{
 const cases=[
  ['story-trail-1','Listen to the words again','Listen to the words','Skip review'],
  ['story-trail-32','Listen to the sentences again','Listen to the sentences','Skip review'],
  ['story-trail-4','Listen to the story','Story time','Skip story','Small sentences'],
  ['story-trail-38','Listen to the sentences again','Listen to the sentences','Skip review','Find the clues'],
 ];
 for(const [id,replay,title,skip,group] of cases){
  const chapter=trail.storyById.get(id);
  const progress=chapter.questions.reduce((saved,row)=>content.recordPhraseAnswer(saved,row.id,row.answer),undefined);
  const f=fixture(progress);
  if(group)await f.click(caption(group));
  await f.click(caption(replay));
  const heading=nodes(f.render(),node=>node.type==='h2')[0];
  assert.equal(words(heading),title);
  await f.click(caption(skip));
  assert.match(words(f.render()),/Story complete/);
  assert.equal(f.progress(),progress);
 }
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
 const level=trail.storyById.get('story-trail-4');
 const empty=fixture();
 await empty.click(caption('Small sentences'));
 assert.doesNotMatch(words(empty.render()),/Level 9 · Sound review/);
 let progress;
 for(const q of level.questions)progress=content.recordPhraseAnswer(progress,q.id,q.answer);
 const badges=new Map();
 const f=fixture(progress,false,'local:1',badges);
 await f.click(caption('Small sentences'));
 await f.click(caption('Level 9 · Sound review'));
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
 assert.deepEqual([...badges],[['skysprig.lantern-phonics-badges.v2:local:1','["story-trail-4"]']]);
 await f.click(caption('Done'));
 assert.match(words(f.render()),/Level 9 · Sound review/);
 const collected=f=>nodes(f.render(),n=>n.type==='li'&&n.props['data-collected']).map(words);
 assert.deepEqual(collected(fixture(progress,false,'local:1',badges)),['Level 9Collected']);
 assert.deepEqual(collected(fixture(progress,false,'local:2',badges)),[]);
 assert.deepEqual(phonics.phonicsBadgeStories('[7,7,17,999,"8"]',{legacy:true}),['story-trail-4','story-trail-10']);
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
  const threeOptions=new Set(['story-trail-10','story-trail-11','story-trail-12','story-trail-17','story-trail-21']);
  assert.ok(rows.every(row=>row.choices.length===(threeOptions.has(level)?3:2)),level);
  const novel=rows.filter(row=>row.newWord);
  assert.equal(novel.length,1,level);
  assert.equal(novel[0].kind,'read',level);
  assert.ok(!newTargets.has(novel[0].word),level);
  newTargets.add(novel[0].word);
  const taught=new Set(trail.storyLevels.slice(0,trail.storyById.get(level).level).flatMap(level=>level.beats.map(beat=>beat.word)));
  for(const row of rows)assert.equal(taught.has(row.word),!row.newWord,level+': '+row.word);
 }
 for(const url of assets)assert.ok(fs.statSync(new URL('../public'+url,import.meta.url)).size>100,url);
});

const progressFor=(stories)=>{
 let progress;
 for(const [story,count] of stories)for(const q of story.questions.slice(0,count))progress=content.recordPhraseAnswer(progress,q.id,q.answer);
 return progress;
};
const storyTile=(tree,id)=>nodes(tree,node=>node.type==='article'&&node.props['data-story-id']===id)[0];

test('the beginner map ends with the two new listening stories, then all three phonics activities',async()=>{
 const f=fixture();
 const tree=f.render();
 const displayed=words(tree);
 assert.ok(displayed.indexOf('Count the Picnic')<displayed.indexOf('6A · Vowels'));
 assert.match(displayed,/From Level 9/);
 assert.ok(storyTile(tree,'story-trail-42'));
 assert.equal(storyTile(tree,'story-trail-4'),undefined);
 await f.click(caption('Small sentences'));
 assert.ok(storyTile(f.render(),'story-trail-4'));
 assert.doesNotMatch(words(f.render()),/6A · Vowels|6B · Build|Read a new word/);
 for(const [id,count,kind] of [['story-trail-41',15,'Listen to a short sentence'],['story-trail-42',15,'Listen to a short sentence'],['story-trail-4',10,'Finish the sentence']]){
  const story=trail.storyById.get(id);
  const q=fixture(progressFor([[story,count]]));
  if(story.readingHelp)await q.click(caption('Small sentences'));
  await q.click(caption(story.title));
  assert.ok(words(q.render()).includes(kind));
  assert.equal(nodes(q.render(),node=>node.type?.name==='WordText').length>0,story.readingHelp);
 }
});

test('all eleven reviews keep their story and legacy badges after reordering',async()=>{
 const chapters=trail.storyLevels.filter(story=>phonics.phonicsReviewStories.includes(story.id));
 const levels=[9,10,12,13,15,16,23,24,26,32,37];
 assert.deepEqual(chapters.map(story=>story.level),levels);
 const badges=new Map([['skysprig.lantern-phonics-badges.v1:local:1','[7,8,9,10,11,12,17,18,19,24,28]']]);
 const f=fixture(progressFor(chapters.map(story=>[story,story.questions.length])),true,'local:1',badges);
 const found=[];
 for(const group of ['Small sentences','Everyday questions','Help a friend','Around the island']){
  await f.click(caption(group));
  for(const story of chapters){
   const tile=storyTile(f.render(),story.id);
   if(tile){assert.match(words(tile),new RegExp('Level '+story.level+' · Sound review'));found.push(story.level);}
  }
 }
 assert.deepEqual(found,levels);
 assert.deepEqual(nodes(f.render(),node=>node.type==='li'&&node.props['data-collected']).map(words),levels.map(level=>'Level '+level+'Collected'));
});

test('a missing river answer blocks entry even with later chapters and existing review history',async()=>{
 const river=trail.storyById.get(trail.earlierReviewStory);
 const other=trail.storyLevels[river.level];
 const progress=progressFor([[other,other.questions.length],[river,river.questions.length]]);
 progress.questions['lantern-1-1']={correct:true,attempts:1};
 for(const complete of [false,true]){
  progress.questions[river.questions[7].id].correct=complete;
  const f=fixture(progress);
  await f.click(caption('Help a friend'));
  const entry=nodes(f.render(),node=>node.type==='button'&&caption('Revisit')(node))[0];
  assert.equal(entry.props.disabled,!complete);
  await f.click(caption('Revisit'));
  assert.equal(f.render().type?.name==='LegacyTrailAdventure',complete);
 }
});

test('earlier review uses the original river story and recommendation respects the current saved frontier',async()=>{
 const river=trail.storyById.get('story-trail-13');
 const review=storyCount=>fixture(progressFor([[river,storyCount]]));
 for(const [answered,disabled] of [[19,true],[20,false]]){
  const f=review(answered);
  await f.click(caption('Help a friend'));
  const button=nodes(f.render(),node=>node.type==='button'&&words(node).includes('Revisit'))[0];
  assert.equal(button.props.disabled,disabled);
  if(disabled)assert.match(words(f.render()),/Finish Level 27/);
  else assert.match(words(f.render()),/SUGGESTED NEXTThe Little Delivery/);
 }
 const old=trail.storyById.get('story-trail-4'),inserted=trail.storyById.get('story-trail-41');
 const player=fixture(progressFor([[old,12]]));
 assert.match(words(storyTile(player.render(),inserted.id)),/0 \/ 20/);
 await player.click(caption('Small sentences'));
 assert.match(words(storyTile(player.render(),old.id)),/12 \/ 20/);
 await player.click(caption(old.title));
 assert.match(words(player.render()),/Finish the sentence/);
});

test('new stories stay selectable and only the existing bridge stories show their bridge label',async()=>{
 const f=fixture();
 const visited=[];
 for(const group of ['First words','Small sentences','Everyday questions','Help a friend','Around the island','Find the clues','Lantern stories']){
  await f.click(caption(group));
  for(const tile of nodes(f.render(),node=>node.type==='article'&&node.props['data-story-id'])){
   const story=trail.storyById.get(tile.props['data-story-id']);
   const button=nodes(tile,node=>node.type==='button')[0];
   assert.ok(!button.props.disabled);
   assert.equal(words(tile).includes('BRIDGE'),story.bridge);
   visited.push(story.id);
  }
 }
 assert.deepEqual(visited,trail.storyLevels.map(story=>story.id));
});

test('each clue story teaches its reading pattern once before the exercise, including a mid-block resume',async()=>{
 for(const [id,firstLine] of [['story-trail-38','Put a seed in the soil.'],['story-trail-39','I am thirsty.'],['story-trail-40','The book is on the table.']]){
  const c=trail.storyById.get(id),p=progressFor([[c,12]]),f=fixture(p);
  await f.click(caption('Find the clues'));await f.click(caption(c.title));
  assert.match(words(f.render()),/Listen to an example/);
  assert.ok(words(f.render()).includes(firstLine));assert.ok(f.played[0]);assert.equal(choice(f.render(),0),undefined);
  await f.click(caption('Try it'));assert.equal(f.progress(),p);
  await choice(f.render(),c.questions[12].choices.findIndex(option=>option.id===c.questions[12].answer)).props.onClick();await f.click(caption('Next'));
  assert.ok(choice(f.render(),0));assert.doesNotMatch(words(f.render()),/Listen to an example/);
 }
});

test('resumed cloze can hear its exact five sentences and return to the same unanswered question',async()=>{
 for(const id of ['story-trail-4','story-trail-30']){
  const c=trail.storyById.get(id),p=progressFor([[c,12]]),f=fixture(p,false);
  await f.click(caption(id==='story-trail-4'?'Small sentences':'Lantern stories'));await f.click(caption(c.title));
  await f.click(caption('Review these sentences first'));
  const rows=c.questions.filter(q=>trail.storyQuestionMode(c.id,q.stage)===2);
  for(const [i,q] of rows.entries()){
   assert.ok(words(f.render()).includes(q.beat.text));assert.equal(choice(f.render(),0),undefined);
   assert.equal(f.played.length,i+1);
   if(i<rows.length-1)await f.click(caption('Next sentence'));
  }
  await f.click(caption('Back to my question'));assert.equal(f.progress(),p);
  assert.match(words(f.render()),/3 \/ 5/);
  assert.ok(!choice(f.render(),0).props.disabled);
  assert.ok(nodes(f.render(),n=>n.type?.name==='WordText'&&n.props.text===c.questions[12].beat.gap).length);
 }
});

test('resuming question 38-17 and replaying its second clue use the new standalone recording',async()=>{
 const chapter=trail.storyById.get('story-trail-38');
 const audio=require('../outputs/sky-island-preview/rig/spiritVocabularyAudio.mjs').default;
 const f=fixture(progressFor([[chapter,16]]),false);
 await f.click(caption('Find the clues'));
 await f.click(caption(chapter.title));
 assert.ok(f.played[0]);
 f.finishAudio();
 assert.equal(f.played.at(-1),audio.prompts['story-trail-38-17']);
 await f.click(node=>node.props['aria-label']==='Play clue 2');
 assert.equal(f.played.at(-1),audio.prompts['story-trail-38-17']);
 assert.ok(speakers(f.render()).length>=2);
});
