import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';

const adjacent=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const root=fs.existsSync(path.join(adjacent,'src/modules/ParentAccess/policy.mjs'))?adjacent:process.cwd();
// Draft-only override. Normal check always imports the installed authored bank.
const moduleRoot=process.env.PHRASE_ADVENTURE_SOURCE_ROOT??path.join(root,'src/modules/PhraseAdventure');
const content=await import(pathToFileURL(path.join(moduleRoot,'content.mjs')).href);
const {PHRASE_LESSONS,PHRASE_MANIFEST,normalizePhraseProgress,recordPhraseAnswer,mergePhraseProgress,phraseLessonProgress,orderedPhraseChoices}=content;
const require=createRequire(path.join(root,'package.json')),ts=require('typescript'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const source=fs.readFileSync(path.join(moduleRoot,'PhraseAdventure.tsx'),'utf8');
const css=fs.readFileSync(path.join(moduleRoot,'PhraseAdventure.module.css'),'utf8');
const phrases=PHRASE_LESSONS.flatMap(lesson=>lesson.phrases),questions=phrases.flatMap(phrase=>phrase.questions);

test('first authored phrase lesson uses one coherent fifteen-chunk rescue and return trip with thirty unambiguous questions',()=>{
 assert.equal(PHRASE_LESSONS.length,1);assert.equal(phrases.length,15);assert.equal(questions.length,30);
 assert.equal(new Set(phrases.map(row=>row.id)).size,phrases.length);assert.equal(new Set(questions.map(row=>row.id)).size,questions.length);
 for(const phrase of phrases){
  assert.ok(phrase.sentence.match(/[A-Za-z]+/g).length>=2,'teach a phrase/sentence, not an isolated word');assert.ok(phrase.sentence.includes(phrase.focus));assert.ok(phrase.meaning.trim());assert.ok(phrase.context.trim());assert.equal(phrase.questions.length,2);
  assert.deepEqual(phrase.questions.map(row=>row.kind),['listen','apply']);
 }
 for(const question of questions){assert.equal(question.choices.length,3);assert.equal(question.choices.filter(row=>row.id===question.answer).length,1);assert.equal(new Set(question.choices.map(row=>row.label.toLowerCase())).size,3);assert.ok(question.clue.length>10);assert.ok(question.feedback.length>10);}
 assert.match(PHRASE_LESSONS[0].intro,/Glowtail/);assert.match(phrases[0].context,/cannot see/);assert.match(phrases.at(-1).context,/outside/i);
 assert.doesNotMatch(JSON.stringify(PHRASE_LESSONS),/\p{Extended_Pictographic}|https?:\/\/|nicolas|\bGM\b|Little Sage/u);
});

test('every target sentence has an exact existing local recording and all stage artwork exists',()=>{
 const bank=JSON.parse(fs.readFileSync(path.join(root,'public',PHRASE_MANIFEST),'utf8'));
 const normalize=text=>text.toLowerCase().replace(/[^a-z0-9 ]/g,'').replace(/\s+/g,' ').trim();
 for(const phrase of phrases){
  const key=normalize(phrase.sentence),clip=Object.values(bank.entries).find(row=>normalize(row.text)===key);assert.ok(clip,'missing exact clip: '+phrase.sentence);
  assert.match(clip.url,/^\/assets\/cultivation\/speech-mini-v1\/[a-f0-9]+\.wav$/);assert.ok(fs.statSync(path.join(root,'public',clip.url)).size>44);
  assert.match(phrase.art.image,/^\/assets\/cultivation\/[a-z0-9_/-]+\.(png|webp)$/);assert.ok(fs.statSync(path.join(root,'public',phrase.art.image)).size>0);
 }
 assert.notEqual(phrases[0].art.image,phrases[2].art.image,'lantern-lit phase cannot keep showing only the old dim scene');assert.equal(phrases.at(-1).art.portrait,true);
 assert.match(source,/recordedOnly/);assert.doesNotMatch(source,/useMissionRealtime|getUserMedia|MediaRecorder|\/api\/|speechSynthesis|localStorage|indexedDB/);
});

test('unknown or malformed progress normalizes without keeping names, external fields or inherited question rows',()=>{
 const id=questions[0].id;
 for(const value of [undefined,null,0,'bad',[],{questions:[]}])assert.deepEqual(normalizePhraseProgress(value),{version:1,questions:{}});
 const raw={version:1,name:'PRIVATE_NAME',heardText:'PRIVATE_TRANSCRIPT',questions:{unknown:{attempts:3,correct:true},[id]:{attempts:1e10,correct:true,email:'private@example.test'}}};
 assert.deepEqual(normalizePhraseProgress(raw),{version:1,questions:{[id]:{attempts:1000,correct:true}}});assert.equal(raw.questions[id].attempts,1e10);
 const inherited=Object.create({[id]:{attempts:3,correct:true}});assert.deepEqual(normalizePhraseProgress({questions:inherited}),{version:1,questions:{}});
 for(const attempts of [-1,NaN,Infinity,1.5,'3'])assert.deepEqual(normalizePhraseProgress({questions:{[id]:{attempts,correct:false}}}),{version:1,questions:{}});
 assert.deepEqual(normalizePhraseProgress({questions:{[id]:{attempts:0,correct:true}}}),{version:1,questions:{[id]:{attempts:1,correct:true}}});
});

test('answers record only known authored choices, never auto-correct a wrong choice, and do not mutate the old progress',()=>{
 const q=questions[0],wrong=q.choices.find(row=>row.id!==q.answer).id,original={version:1,questions:{}};
 assert.deepEqual(recordPhraseAnswer(original,'unknown',q.answer),original);assert.deepEqual(recordPhraseAnswer(original,q.id,'unknown'),original);
 const first=recordPhraseAnswer(original,q.id,wrong);assert.deepEqual(first.questions[q.id],{attempts:1,correct:false});assert.deepEqual(original,{version:1,questions:{}});
 const second=recordPhraseAnswer(first,q.id,q.answer);assert.deepEqual(second.questions[q.id],{attempts:2,correct:true});assert.deepEqual(first.questions[q.id],{attempts:1,correct:false});
 const review=recordPhraseAnswer(second,q.id,wrong);assert.deepEqual(review.questions[q.id],{attempts:3,correct:true});
 assert.equal(recordPhraseAnswer({questions:{[q.id]:{attempts:1000,correct:false}}},q.id,q.answer).questions[q.id].attempts,1000);
});

test('merges are monotone, idempotent, known-ID only and cannot inflate attempt counts by duplicate persistence',()=>{
 const a=recordPhraseAnswer(null,questions[0].id,questions[0].answer),b=recordPhraseAnswer(a,questions[1].id,questions[1].answer);
 const merged=mergePhraseProgress(a,b);assert.deepEqual(merged,b);assert.deepEqual(mergePhraseProgress(merged,b),b);assert.deepEqual(mergePhraseProgress(b,a),b);
 const higher={questions:{[questions[0].id]:{attempts:9,correct:false}}};assert.deepEqual(mergePhraseProgress(b,higher).questions[questions[0].id],{attempts:9,correct:true});
 assert.deepEqual(mergePhraseProgress({questions:{unknown:{attempts:999,correct:true}}},null),{version:1,questions:{}});
 assert.equal(JSON.stringify(merged).includes('speakingHealth'),false);assert.equal(JSON.stringify(merged).includes('inventory'),false);
});

test('completing the original twelve resumes at the first new phrase without clearing earned answers',()=>{
 let progress=normalizePhraseProgress();for(const q of questions.slice(0,12))progress=recordPhraseAnswer(progress,q.id,q.answer);
 const f=uiFixture(progress),tree=f.render();assert.deepEqual(phraseLessonProgress(progress),{correct:12,total:30,complete:false});
 assert.ok(f.text(tree).includes(phrases[6].context));assert.deepEqual(f.writes,[]);
});

test('completion requires actual correct answers to all thirty authored questions and cannot create rewards',()=>{
 let progress=normalizePhraseProgress();assert.deepEqual(phraseLessonProgress(progress),{correct:0,total:30,complete:false});
 for(const question of questions.slice(0,-1))progress=recordPhraseAnswer(progress,question.id,question.answer);
 assert.equal(phraseLessonProgress(progress).complete,false);const final=questions.at(-1);progress=recordPhraseAnswer(progress,final.id,final.answer);
 assert.deepEqual(phraseLessonProgress(progress),{correct:30,total:30,complete:true});assert.deepEqual(phraseLessonProgress(progress,'unknown'),{correct:0,total:0,complete:false});
 const replay=recordPhraseAnswer(progress,final.id,final.answer);assert.equal(phraseLessonProgress(replay).correct,30);assert.deepEqual(Object.keys(replay).sort(),['questions','version']);
});

test('stable answer order is deterministic, balanced and never mutates authored options',()=>{
 const positions=new Set();
 for(const question of questions){const before=JSON.stringify(question.choices),a=orderedPhraseChoices(question),b=orderedPhraseChoices(question);assert.deepEqual(a,b);assert.equal(JSON.stringify(question.choices),before);positions.add(a.findIndex(row=>row.id===question.answer));assert.equal(a.length,3);}
 assert.ok(positions.size>1,'the correct choice must not always be in one slot');
});

function uiFixture(initialProgress,onAnswer){
 let progress=initialProgress,cursor=0,back=0;const states=[],writes=[];
 const hooks={useState(initial){const index=cursor++;if(!(index in states))states[index]=typeof initial==='function'?initial():initial;return[states[index],next=>{states[index]=typeof next==='function'?next(states[index]):next;}];},useRef(initial){const index=cursor++;if(!(index in states))states[index]={current:initial};return states[index];}};
 const cssProxy=new Proxy({},{get:(_,name)=>String(name)}),module={exports:{}};
 const compiled=ts.transpileModule(source,{fileName:'PhraseAdventure.tsx',reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}});assert.deepEqual((compiled.diagnostics??[]).filter(row=>row.category===ts.DiagnosticCategory.Error),[]);
 vm.runInNewContext(compiled.outputText,{module,exports:module.exports,require:name=>{
  if(name==='react')return hooks;
  if(name==='react/jsx-runtime')return require(name);
  if(name==='next/image')return{__esModule:true,default:({priority,sizes,...props})=>React.createElement('img',props)};
  if(name==='./content.mjs')return content;
  if(name==='./PhraseAdventure.module.css')return{__esModule:true,default:cssProxy};
  if(name==='@/modules/Speaking/QuestionReplay')return{QuestionReplay:props=>React.createElement('button',{'data-recorded-only':String(props.recordedOnly)},props.label)};
  throw Error('Unexpected phrase mode dependency '+name);
 },console,URL,get window(){throw Error('No microphone or browser storage in synthetic SSR');},fetch(){throw Error('No external requests');}},{filename:'PhraseAdventure.tsx'});
 const render=()=>{cursor=0;return module.exports.PhraseAdventure({progress,onAnswer,onProgress:next=>{writes.push(next);progress=next;},onBack:()=>{back++;}});};
 function nodes(tree){if(!tree||typeof tree!=='object')return[];return[tree,...React.Children.toArray(tree.props?.children).flatMap(nodes)];}
 const text=tree=>{if(typeof tree==='string'||typeof tree==='number')return String(tree);return React.Children.toArray(tree?.props?.children).map(text).join('');};
 const button=(tree,label)=>nodes(tree).find(row=>row.type==='button'&&text(row)===label);
 return{render,nodes,text,button,writes,get progress(){return progress;},get back(){return back;}};
}
test('actual SSR shows a whole sentence, clear non-microphone mode, large controls and no account identities',()=>{
 const f=uiFixture(),tree=f.render(),html=renderToStaticMarkup(tree);
 assert.match(html,/Help Glowtail Get Home/);assert.match(html,/The cave <mark>is dark<\/mark>/);assert.doesNotMatch(html,/microphone/i);assert.match(html,/SIDE STORY/);assert.match(html,/0 \/ 30 practiced/);
 assert.doesNotMatch(html,/nicolas|\bGM\b|<input|<textarea|api_key|access_token|PRIVATE_NAME/);
 assert.ok(f.nodes(tree).filter(row=>row.type?.name==='QuestionReplay').every(row=>row.props.recordedOnly===true));
 assert.match(css,/min-height:56px/);assert.match(css,/font:700 21px/);assert.match(css,/focus-visible/);assert.match(css,/max-width:800px/);assert.doesNotMatch(css,/url\(https?:/);
 assert.deepEqual(f.writes,[]);
});

test('synthetic UI requires correct contextual answers, reports wrong answers kindly and completes the actual story',()=>{
 const f=uiFixture();let tree=f.render();f.button(tree,'Try the story').props.onClick();tree=f.render();const q=questions[0],wrong=q.choices.find(row=>row.id!==q.answer);
 f.button(tree,wrong.label).props.onClick();tree=f.render();assert.ok(f.text(tree).includes(q.clue));assert.equal(f.button(tree,'Use the phrase'),undefined);assert.equal(f.progress.questions[q.id].correct,false);
 for(let index=0;index<questions.length;index++){
  tree=f.render();if(f.button(tree,'Try the story')){f.button(tree,'Try the story').props.onClick();tree=f.render();}
  const question=questions[index],answer=question.choices.find(row=>row.id===question.answer);f.button(tree,answer.label).props.onClick();tree=f.render();
  const next=f.button(tree,index%2===0?'Use the phrase':index===questions.length-1?'Finish the story':'Continue the story');assert.ok(next,'needs explicit next button');next.props.onClick();
 }
 tree=f.render();assert.ok(f.text(tree).includes('You finished Glowtail’s story!'));assert.ok(!f.text(tree).includes('You brought Glowtail home.'));assert.equal(phraseLessonProgress(f.progress).complete,true);assert.equal(f.writes.length,31);
 const before=JSON.stringify(f.progress);f.button(tree,'Practice this story again').props.onClick();tree=f.render();assert.ok(f.text(tree).includes('The cave is dark.'));assert.equal(JSON.stringify(f.progress),before);
 f.button(tree,'Back to the story map').props.onClick();assert.equal(f.back,1);
});

test('resuming synthetic partial progress opens the missing contextual challenge without resetting earned practice',()=>{
 const progress=recordPhraseAnswer(null,questions[0].id,questions[0].answer),f=uiFixture(progress),tree=f.render();
 assert.ok(f.text(tree).includes(questions[1].prompt));assert.equal(f.button(tree,'Try the story'),undefined);assert.deepEqual(f.writes,[]);assert.equal(f.progress.questions[questions[0].id].correct,true);
});

test('online answer waits for acknowledgement, prevents duplicate clicks and never records a local score',async()=>{
 let resolve;const pending=new Promise(done=>{resolve=done;}),calls=[];
 const f=uiFixture(undefined,(questionId,answerId)=>{calls.push([questionId,answerId]);return pending;});
 f.button(f.render(),'Try the story').props.onClick();
 const q=questions[0],label=q.choices.find(row=>row.id===q.answer).label,button=f.button(f.render(),label);
 button.props.onClick();button.props.onClick();let tree=f.render();
 assert.equal(calls.length,1);assert.equal(f.button(tree,label).props.disabled,true);assert.match(f.text(tree),/Checking your answer/);assert.equal(f.button(tree,'Use the phrase'),undefined);assert.deepEqual(f.writes,[]);
 // Even a locally correct option must use the server's result.
 resolve(false);await pending;await new Promise(setImmediate);tree=f.render();
 assert.ok(f.text(tree).includes(q.clue));assert.equal(f.button(tree,'Use the phrase'),undefined);assert.deepEqual(f.writes,[]);
});

test('unconfirmed online answers show a retry message without completion or local progress',async()=>{
 const f=uiFixture(undefined,async()=>{throw Error('connection');});
 f.button(f.render(),'Try the story').props.onClick();const q=questions[0];
 f.button(f.render(),q.choices.find(row=>row.id===q.answer).label).props.onClick();await new Promise(setImmediate);
 const tree=f.render();assert.match(f.text(tree),/not confirmed yet/);assert.equal(f.button(tree,'Use the phrase'),undefined);assert.deepEqual(f.writes,[]);
});
