import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(path.join(root,'package.json')),ts=require('typescript'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const content=require(path.join(root,'src/modules/PhraseAdventure/content.mjs'));
function fixture(){
 const values=new Map(),cache=new Map(),writes=[];
 const storage={getItem:key=>values.get(key)??null,setItem(key,value){writes.push(key);values.set(key,value);},removeItem:key=>values.delete(key)};
 function load(file){
  const filename=path.isAbsolute(file)?file:path.join(root,file);if(cache.has(filename))return cache.get(filename).exports;
  const source=fs.readFileSync(filename,'utf8'),module={exports:{}};cache.set(filename,module);
  const output=ts.transpileModule(source,{fileName:filename,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
  const imported=name=>{
   if(name==='react'||name==='react/jsx-runtime')return require(name);
   if(name==='next/link')return{__esModule:true,default:({prefetch,...props})=>React.createElement('a',props)};
   if(name.endsWith('.module.css'))return{__esModule:true,default:new Proxy({},{get:(_,key)=>String(key)})};
   if(name==='./VoiceUsage')return{VoiceUsage:()=>React.createElement('p',{},'SYNTHETIC_VOICE_USAGE')};
   if(name==='@/modules/Save/SaveBackups')return{SaveBackups:()=>React.createElement('p',{},'SYNTHETIC_LOCAL_BACKUPS')};
   const base=name.startsWith('@/')?path.join(root,'src',name.slice(2)):path.resolve(path.dirname(filename),name);
   const resolved=[base,base+'.ts',base+'.tsx',base+'.mjs'].find(p=>fs.existsSync(p)&&fs.statSync(p).isFile());if(!resolved)throw Error('Unexpected synthetic dependency '+name);
   return resolved.endsWith('.mjs')?require(resolved):load(resolved);
  };
  vm.runInNewContext(output,{module,exports:module.exports,require:imported,structuredClone,localStorage:storage,window:{dispatchEvent(){}},CustomEvent:class{constructor(type,options){this.type=type;this.detail=options?.detail;}},console,URL,URLSearchParams,fetch(){throw Error('No network in synthetic integration tests');}},{filename});return module.exports;
 }
 return{load,values,writes};
}
const json=value=>JSON.parse(JSON.stringify(value));
test('first phrase answer persists when the existing playable legacy snapshot has no cultivation section',()=>{
 const f=fixture(),api=f.load('src/modules/Save/storage.ts'),key='pokemon-adventure-save-v2-slot-1';
 f.values.set(key,JSON.stringify({player:{version:1,name:'Sky Hero',gender:'girl'},room:{},captures:[]}));
 const save=api.loadSave(1),first=content.PHRASE_LESSONS[0].phrases[0].questions[0];
 api.persistSave({...save,phraseAdventure:content.recordPhraseAnswer(save.phraseAdventure,first.id,first.answer)},1);
 const loaded=api.loadSave(1);assert.equal(loaded.phraseAdventure.questions[first.id].correct,true);assert.equal(loaded.player.name,'Sky Hero');
 assert.deepEqual(json(loaded.cultivation.speakingHealth),json(save.cultivation.speakingHealth));
});
test('normal game home opens sentence practice for everyone and never advertises oral starter to ordinary accounts',()=>{
 const f=fixture(),Home=f.load('src/modules/Adventure/AdventureHome.tsx').AdventureHome;
 const ordinary=renderToStaticMarkup(React.createElement(Home,{onGo(){},onSpiritRoom(){}}));
 assert.match(ordinary,/Phrase Adventure/);assert.match(ordinary,/Hear the English guide/);assert.doesNotMatch(ordinary,/50 stories|No microphone|path=start|Speaking mode|口說模式|nicolas|\bGM\b/);
 assert.doesNotMatch(ordinary,/role="switch"|Speaking Adventure|口說冒險/);
 assert.match(ordinary,/Lantern Trail[\s\S]*More places to explore[\s\S]*Cloudhaven[\s\S]*My Room/);
 assert.doesNotMatch(ordinary,/First time playing|Speaking Mode Starter Guide/);
 const entitled=renderToStaticMarkup(React.createElement(Home,{speakingAllowed:true,onGo(){},onSpiritRoom(){}}));
 assert.match(entitled,/role="switch" aria-checked="false"/);assert.match(entitled,/口說冒險/);assert.match(entitled,/Phrase mode/);assert.doesNotMatch(entitled,/path=start/);
 assert.match(entitled,/href="\/play\/sky-palace"[\s\S]*role="switch"/);
 assert.doesNotMatch(entitled,/First time playing|Speaking Mode Starter Guide/);
});
test('Chinese assistance adds traditional Chinese beside English without granting speaking access',()=>{
 const Home=fixture().load('src/modules/Adventure/AdventureHome.tsx').AdventureHome;
 const props={onGo(){},onSpiritRoom(){},onChineseChange(){}};
 const off=renderToStaticMarkup(React.createElement(Home,props));
 const on=renderToStaticMarkup(React.createElement(Home,{...props,chinese:true}));
 assert.match(off,/Chinese hints: Off/);
 assert.doesNotMatch(off,/我的房間|新手引導|家長專區/);
 assert.match(on,/My Room[\s\S]*我的房間/);
 assert.doesNotMatch(on,/新手引導/);
 assert.match(on,/Settings[\s\S]*設定[\s\S]*For parents[\s\S]*家長專區/);
 assert.doesNotMatch(on,/href="\/play\/sky-palace"/);
});
test('menu keeps settings visible and groups account and learning progress behind a closed parent menu',()=>{
 const Home=fixture().load('src/modules/Adventure/AdventureHome.tsx').AdventureHome;
 const html=renderToStaticMarkup(React.createElement(Home,{onGo(){},onSpiritRoom(){}}));
 assert.match(html,/<footer[^>]*><button[^>]*>Settings<\/button><details[^>]*><summary>For parents<\/summary>[\s\S]*href="\/account"[\s\S]*Parent Dashboard[\s\S]*<\/details><\/footer>/);
 assert.doesNotMatch(html,/<details[^>]*\bopen\b|About Skysprig|Your hero/);
 const online=fs.readFileSync(path.join(root,'src/modules/ServerProgress/OnlineAdventure.tsx'),'utf8');
 assert.doesNotMatch(online,/Check cloud|Cloud saved|Version \{model\.revision\}/);
 assert.match(online,/onClick=\{session\.retry\}>重試/);
 assert.match(online,/Change your hero/);
});
test('the old manual save form is collapsed and no longer the destination after activation',()=>{
 const read=pathName=>fs.readFileSync(path.join(root,pathName),'utf8');
 const panel=read('src/modules/CloudSave/CloudSavePanel.tsx');
 assert.match(panel,/<details className=\{styles\.legacyTools\}><summary>展開舊版備份工具<\/summary>[\s\S]*type="file"/);
 assert.doesNotMatch(panel,/<details[^>]*\bopen\b/);
 assert.match(read('src/app/parents/activate/route.ts'),/\?next:'\/parents\/game-access/);
 assert.match(read('src/app/parents/game-access/page.tsx'),/if\(access\.active\)redirect\(next\)/);
 assert.doesNotMatch(read('src/modules/ServerProgress/OnlineAdventure.tsx'),/href="\/parents\/cloud-save"/);
});
test('ordinary Parent Dashboard keeps backups and phrase progress but excludes oral controls, words and transcripts',()=>{
 const f=fixture(),api=f.load('src/modules/Save/storage.ts'),Dashboard=f.load('src/modules/Dashboard/OriginalParentDashboard.tsx').OriginalParentDashboard;
 const save=structuredClone(api.DEFAULT_SAVE);save.learner.spokenWordStats={PRIVATE_WORD:{totalUses:2,successfulUses:1}};save.learner.recentUtterances=[{at:'synthetic',text:'PRIVATE_TRANSCRIPT',words:[],correct:true}];
 save.phraseAdventure=content.recordPhraseAnswer(null,'cave-dark-listen','1');
 const html=renderToStaticMarkup(React.createElement(Dashboard,{save,onBack(){},onPhrases(){}}));
 assert.match(html,/情境句子/);assert.match(html,/1 questions understood/);assert.match(html,/SYNTHETIC_LOCAL_BACKUPS/);
 assert.doesNotMatch(html,/PRIVATE_|SYNTHETIC_VOICE_USAGE|Speaking settings|Speaking history|speaking-questions|口說模式/);
 const permitted=renderToStaticMarkup(React.createElement(Dashboard,{save,speakingAllowed:true,onBack(){},onSpeaking(){}}));assert.match(permitted,/Speaking mode/);assert.match(permitted,/SYNTHETIC_VOICE_USAGE/);assert.match(permitted,/PRIVATE_TRANSCRIPT/);
});
test('legacy slots normalize new phrase progress without changing any other slot or earned oral history',()=>{
 const f=fixture(),api=f.load('src/modules/Save/storage.ts');
 for(const slot of [1,2,3,'test']){const save=structuredClone(api.DEFAULT_SAVE);delete save.phraseAdventure;save.learning.attempts=Number(slot)||99;save.player={name:'QA '+slot,gender:'boy'};f.values.set('pokemon-adventure-save-v2-slot-'+slot,JSON.stringify(save));}
 const before=new Map(f.values);
 for(const slot of [1,2,3,'test']){const loaded=api.loadSave(slot);assert.deepEqual(json(loaded.phraseAdventure),{version:1,questions:{}});assert.equal(loaded.player.name,'QA '+slot);assert.equal(loaded.learning.attempts,Number(slot)||99);}
 assert.deepEqual(f.values,before);assert.deepEqual(f.writes,[]);
});
test('phrase persistence changes only the selected synthetic slot and cannot award coins, HP or speaking credit',()=>{
 const f=fixture(),api=f.load('src/modules/Save/storage.ts');for(const slot of [1,2,3,'test'])f.values.set('pokemon-adventure-save-v2-slot-'+slot,JSON.stringify(api.DEFAULT_SAVE));
 const before=new Map(f.values),save=api.loadSave(2),oralBefore=JSON.stringify({cultivation:save.cultivation,missions:save.missions,learner:save.learner,learning:save.learning,captures:save.captures});
 api.persistSave({...save,phraseAdventure:content.recordPhraseAnswer(null,'cave-dark-listen','1')},2);
 const loaded=api.loadSave(2);assert.equal(loaded.phraseAdventure.questions['cave-dark-listen'].correct,true);
 assert.equal(JSON.stringify({cultivation:loaded.cultivation,missions:loaded.missions,learner:loaded.learner,learning:loaded.learning,captures:loaded.captures}),oralBefore);
 for(const slot of [1,3,'test'])assert.equal(f.values.get('pokemon-adventure-save-v2-slot-'+slot),before.get('pokemon-adventure-save-v2-slot-'+slot));
 assert.ok(f.writes.every(key=>key==='pokemon-adventure-save-v2-slot-2'||key==='pokemon-adventure-save-v2-slot-2.backup'));
 api.persistSave(save,2);assert.equal(api.loadSave(2).phraseAdventure.questions['cave-dark-listen'].correct,true,'a stale room write must not erase phrase progress');
});
