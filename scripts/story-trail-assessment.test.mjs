import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import ts from 'typescript';
import * as content from '../src/modules/PhraseAdventure/content.mjs';
import * as trail from '../src/modules/PhraseAdventure/storyTrail.mjs';

const require=createRequire(import.meta.url);
const source=new URL('../src/modules/PhraseAdventure/StoryTrailAdventure.tsx',import.meta.url);
const compiled=ts.transpileModule(fs.readFileSync(source,'utf8'),{
 compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022},
}).outputText;

function fixture(progress){
 const states=[],refs=[],played=[];let state=0,ref=0;
 class Audio {
  constructor(src){this.src=src;}
  play(){played.push(this.src);return Promise.resolve();}
  pause(){}
 }
 const react={
  useState(initial){const i=state++;if(!(i in states))states[i]=initial;return [states[i],next=>{states[i]=next;}];},
  useRef(initial){const i=ref++;return refs[i]??={current:initial};},
  useEffect(){},
 };
 const module={exports:{}};
 const deps={
  react,'react/jsx-runtime':require('react/jsx-runtime'),
  './content.mjs':content,'./storyTrail.mjs':trail,'./storyTrailGloss.mjs':{storyGloss:{}},
  '../Adventure/ChineseHints':{useChineseHints:()=>[true,()=>{}],bilingual:(_zh,en)=>en,ChineseHintsSwitch:()=>null},
  './TrailAdventure':{},'./PhraseAdventure':{},'next/image':{__esModule:true,default:()=>null},
  './TrailAdventure.module.css':{__esModule:true,default:new Proxy({},{get:(_,key)=>key})},
 };
 vm.runInNewContext(compiled,{Audio,exports:module.exports,require:name=>{
  if(Object.hasOwn(deps,name))return deps[name];
  if(name.endsWith('.json'))return {__esModule:true,default:JSON.parse(fs.readFileSync(new URL(name,source),'utf8'))};
  throw Error('Unexpected import: '+name);
 }});
 const render=()=>{state=ref=0;return module.exports.StoryTrailAdventure({progress,onProgress:next=>{progress=next;},onBack:()=>{}});};
 const button=(tree,predicate)=>nodes(tree,node=>node.type==='button'&&predicate(node))[0];
 return {render,played,async click(predicate){const selected=button(render(),predicate);assert.ok(selected);await selected.props.onClick();}};
}

function nodes(tree,predicate){
 if(Array.isArray(tree))return tree.flatMap(node=>nodes(node,predicate));
 if(tree==null||typeof tree!=='object')return [];
 return [...(predicate(tree)?[tree]:[]),...nodes(tree.props?.children,predicate)];
}
function words(tree){
 if(Array.isArray(tree))return tree.map(words).join('');
 return typeof tree==='string'?tree:tree?.props?words(tree.props.children):'';
}
const caption=value=>node=>words(node).includes(value);
const speakers=tree=>nodes(tree,n=>n.props?.className==='linePlay');
const choice=(tree,index)=>nodes(tree,n=>n.props?.['data-answer-choice']===true)[index];
const hasReview=tree=>nodes(tree,n=>n.props?.className==='answerReview').length>0;
const ready=trail.storyLevels.find(level=>level.title==='Ready for School');

test('listening questions start audio on entry, next and resume, while a confirmed question stays quiet',async()=>{
 const f=fixture();
 const open=()=>f.click(caption(ready.title));
 const first=ready.questions[0];
 await open();
 assert.equal(f.played.length,0);
 await f.click(caption('Start the story'));
 assert.equal(f.played.length,1);
 assert.match(f.played[0],/\.(wav|mp3|m4a)$/);
 await f.click(caption('Story map'));
 await open();
 assert.deepEqual(f.played,[f.played[0],f.played[0]]);
 await choice(f.render(),Number(first.answer)-1).props.onClick();
 await f.click(caption('Story map'));
 await open();
 assert.equal(f.played.length,2);
 await f.click(caption('Next'));
 assert.equal(f.played.length,3);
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
