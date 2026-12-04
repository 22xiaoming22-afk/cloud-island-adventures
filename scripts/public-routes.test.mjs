import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';

// The draft is executable from the canonical project cwd; installed scripts/
// resolve the adjacent project. All browser/Auth state below is synthetic.
const adjacentRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const root=fs.existsSync(path.join(adjacentRoot,'src/modules/ParentAccess/policy.mjs'))?adjacentRoot:process.cwd();
const require=createRequire(path.join(root,'package.json'));
const ts=require('typescript'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const policy=await import(pathToFileURL(path.join(root,'src/modules/ParentAccess/policy.mjs')).href);
const indexing=await import(pathToFileURL(path.join(root,'src/modules/Marketing/site-indexing.mjs')).href);
const read=relative=>fs.readFileSync(path.join(root,relative),'utf8');
const defaultAccess={configured:true,active:false,status:'signed-out'};

function resolveSource(name,owner){
 const base=name.startsWith('@/')?path.join(root,'src',name.slice(2)):path.resolve(path.dirname(owner),name);
 const match=[base,base+'.ts',base+'.tsx',base+'.mjs'].find(file=>fs.existsSync(file)&&fs.statSync(file).isFile());
 if(!match)throw Error('Unexpected source import: '+name);
 return match;
}
function compile(filename){
 const result=ts.transpileModule(fs.readFileSync(filename,'utf8'),{fileName:filename,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}});
 assert.deepEqual((result.diagnostics??[]).filter(d=>d.category===ts.DiagnosticCategory.Error),[],filename);
 return result.outputText;
}
function uiFixture({allowAccounts=false,allowGame=false,access=defaultAccess}={}){
 const calls=[],cache=new Map();
 const Boundary=({returnTo,children})=>React.createElement('section',{'data-synthetic-boundary':returnTo},children);
 const Adventure=({initialScreen='home'})=>React.createElement('div',{'data-synthetic-screen':initialScreen});
 function load(relative){
  const filename=path.isAbsolute(relative)?relative:path.join(root,relative);
  if(cache.has(filename))return cache.get(filename).exports;
  const module={exports:{}};cache.set(filename,module);
  function imported(name){
   if(name==='server-only')return{};
   if(name==='react'||name==='react/jsx-runtime')return require(name);
   if(name==='next/link')return{__esModule:true,default:({prefetch,replace,scroll,...props})=>React.createElement('a',props)};
   if(name==='next/image')return{__esModule:true,default:({priority,fill,quality,unoptimized,...props})=>React.createElement('img',props)};
   if(name==='next/navigation')return{redirect(destination){calls.push(['redirect',destination]);const error=Error('Synthetic Next redirect');error.destination=destination;error.status=307;throw error;}};
   if(name.endsWith('.module.css'))return{__esModule:true,default:new Proxy({},{get:(_,key)=>String(key)})};
   if(name.endsWith('.css'))return{};
   if(name==='@/modules/ParentAccess/server'){
    if(!allowAccounts)throw Error('Public landing must not import account Auth');
    return{async getParentAccess(){calls.push(['auth']);return access;}};
   }
   if(name==='@/modules/ParentAccess/ParentGameBoundary'){
    if(!allowGame)throw Error('Public landing must not mount a game boundary');
    return{ParentGameBoundary:Boundary};
   }
   if(name==='@/modules/Adventure/OriginalAdventure'){
    if(!allowGame)throw Error('Public landing must not import the game');
    return{OriginalAdventure:Adventure};
   }
   if(name.includes('/modules/Save/')||name.includes('/modules/Speaking/useMissionRealtime'))throw Error('Account/public routes must not import save readers or microphone clients: '+name);
   if(name.endsWith('/ParentAuthSignal')||name==='./ParentAuthSignal')return{ParentAuthSignal:()=>null};
   if(name.endsWith('policy.mjs'))return policy;
   if(name.endsWith('/site-indexing.mjs'))return indexing;
   if(name.startsWith('@/')||name.startsWith('.'))return load(resolveSource(name,filename));
   throw Error('Unexpected UI import: '+name);
  }
  vm.runInNewContext(compile(filename),{module,exports:module.exports,require:imported,URL,URLSearchParams,Map,Set,process:{env:{NODE_ENV:'production'}},console,fetch(){throw Error('No external requests in route tests');},get localStorage(){throw Error('No browser saves in public route tests');},get indexedDB(){throw Error('No browser DB in public route tests');}},{filename});
  return module.exports;
 }
 const render=async(relative,query={})=>renderToStaticMarkup(await load(relative).default({searchParams:Promise.resolve(query)}));
 return{load,render,calls};
}

test('public root renders real landing markup with zero Auth, game, save or microphone imports',async()=>{
 const f=uiFixture(),html=await f.render('src/app/page.tsx');
 assert.match(html,/<main\b/);assert.match(html,/SKYSPRIG/i);
 assert.match(html,/href="\/login(?:\?|"|&)/);assert.match(html,/href="\/signup(?:\?|"|&)/);
 assert.doesNotMatch(html,/nicolas|\bGM\b|game-account-names|<datalist|Parent Test|選擇存檔/iu);
 assert.deepEqual(f.calls,[]);
 const layout=read('src/app/layout.tsx');assert.doesNotMatch(layout,/(?:<SaveWarning\b|<OriginalAdventure\b|<DeviceAccountBoundary\b|loadSave\(|import[^\n]*(?:SaveWarning|OriginalAdventure|DeviceAccountBoundary))/);
});
test('cultivation controls keep readable labels, local shared branding and decorative SVGs without changing destinations',async()=>{
 const f=uiFixture(),html=await f.render('src/app/page.tsx');
 assert.equal((html.match(/src="\/assets\/brand\/skysprig-mark\.svg"/g)||[]).length,2);
 assert.equal((html.match(/class="primaryButton"/g)||[]).length,1);
 assert.equal((html.match(/href="\/play"/g)||[]).length,1);
 assert.match(html,/開始冒險/);
 for(const heading of ['探索世界','為什麼孩子學得會','遊戲特色','遊戲截圖']){
  assert.match(html,new RegExp('<h2[^>]*>'+heading+'</h2>'));
 }
 for(const screenshot of ['lantern-trail-v2','cloudhaven','my-room','big-rock-cave','feature-lantern-v2','feature-island','feature-room']){
  assert.ok(html.includes('/assets/ink-jade-v1/gameplay/'+screenshot+'.webp'));
 }
 for(const [english,chinese] of [['Lantern Trail','燈籠小徑'],['Cloudhaven','雲島'],['My Room','我的房間']]){
  assert.match(html,new RegExp(english+'</span><span> · '+chinese+'</span>'));
 }
 assert.ok(html.indexOf('Sky Palace</span>')>html.indexOf('My Room</span>'));
 assert.match(html,/挑戰水晶王/);
 assert.match(html,/60 多隻靈寵/);
 assert.doesNotMatch(html,/探索故事|href="\/play\?practice=phrases"/);
 assert.match(html,/Sky Palace<\/span><\/div><span[^>]*>Coming soon<\/span>/);
 assert.doesNotMatch(html,/邀請|受邀|預覽|Meet your world/);
 const icons=html.match(/<svg\b[^>]*>/g)||[];assert.equal(icons.length,3);
 for(const icon of icons){assert.match(icon,/aria-hidden="true"/);assert.match(icon,/focusable="false"/);}
 assert.doesNotMatch(html,/\p{Extended_Pictographic}/u);
 assert.deepEqual(f.calls,[]);
});

test('independent play/room server pages pass their own return path and room initial screen',async()=>{
 const f=uiFixture({allowGame:true});
 const palace=await f.render('src/app/play/sky-palace/page.tsx');
 assert.match(palace,/data-synthetic-boundary="\/play\/sky-palace"/);assert.match(palace,/data-synthetic-screen="cultivation"/);
 const play=await f.render('src/app/play/page.tsx'),room=await f.render('src/app/room/page.tsx');
 assert.match(play,/data-synthetic-boundary="\/play"/);assert.match(play,/data-synthetic-screen="home"/);
 assert.match(room,/data-synthetic-boundary="\/room"/);assert.match(room,/data-synthetic-screen="room"/);
 assert.deepEqual(f.calls,[]);
});

const aliases=[['src/app/parents/page.tsx','/account'],['src/app/parents/login/page.tsx','/login'],['src/app/parents/signup/page.tsx','/signup'],['src/app/parents/recover/page.tsx','/forgot-password']];
async function aliasTarget(file,query){
 const f=uiFixture({allowAccounts:true});let caught;
 try{await f.load(file).default({searchParams:Promise.resolve(query)});}catch(error){caught=error;}
 assert.equal(caught?.status,307,'legacy account pages must use temporary server redirects');
 assert.deepEqual(f.calls,[['redirect',caught.destination]],'aliases must not call Auth or render forms');
 return new URL(caught.destination,'https://canonical.example');
}
test('ordinary legacy account aliases retain only sanitized next and a known notice, never credentials',async()=>{
 for(const [file,target]of aliases)for(const next of [undefined,'/','/play','/room','/account','/island/?slot=test','https://wrong.example/steal','//wrong.example','/%2fwrong.example',['/room','/account']]){
  const url=await aliasTarget(file,{next,error:'login_failed',username:'nicolas',email:'synthetic-private@example.test',password:'Synthetic-private-pass-12',invite_code:'Synthetic-invite',token_hash:'Synthetic-token',code:'Synthetic-code',flow:'recovery',unknown:'ATTACKER_TEXT'});
  assert.equal(url.origin,'https://canonical.example');assert.equal(url.pathname,target);
  assert.equal(url.searchParams.get('next')??'/play',policy.safeReturnPath(next));assert.equal(url.searchParams.get('error'),'login_failed');
  assert.ok([...url.searchParams.keys()].every(key=>['next','error','status'].includes(key)));
  for(const key of ['next','error','status'])assert.ok(url.searchParams.getAll(key).length<=1);
  assert.doesNotMatch(url.href,/nicolas|synthetic-private|Synthetic-private|Synthetic-invite|Synthetic-token|Synthetic-code|ATTACKER_TEXT/i);
 }
});
test('ordinary legacy aliases preserve permitted status/error but discard unknown notices',async()=>{
 for(const [file,target]of aliases){
  for(const [field,code]of [['error','login_failed'],['error','email_unconfirmed'],['status','signed_out'],['status','password_updated']]){
   const url=await aliasTarget(file,{next:'/room',[field]:code});assert.equal(url.pathname,target);assert.equal(url.searchParams.get('next'),'/room');assert.equal(url.searchParams.get(field),code);
  }
  for(const query of [{error:'ATTACKER_TEXT'},{status:'ATTACKER_TEXT'},{error:['login_failed','unavailable']},{status:['signed_out','password_updated']},{error:'constructor'},{status:'__proto__'}]){
   const url=await aliasTarget(file,{next:'/play',...query});assert.equal(url.searchParams.get('error'),null);assert.equal(url.searchParams.get('status'),null);assert.equal(url.searchParams.get('next'),'/play');
  }
 }
});
test('parentNoticeCode is a bounded own-property whitelist shared by rendering and compatibility redirects',()=>{
 const helper=uiFixture({allowAccounts:true}).load('src/modules/ParentAccess/ParentForm.tsx').parentNoticeCode;
 assert.equal(typeof helper,'function');
 for(const [field,code]of [['error','login_failed'],['status','signed_out'],['status','password_updated']])assert.deepEqual(JSON.parse(JSON.stringify(helper({[field]:code}))),{field,code});
 for(const query of [{},{error:'ATTACKER_TEXT'},{status:'ATTACKER_TEXT'},{error:'constructor'},{error:'toString'},{status:'__proto__'},{error:['login_failed']},{status:['signed_out']}])assert.equal(helper(query),null);
});

function adventureFixture({profile=true,speaking=false,onlineAccount=null}={}){
 const calls=[],reads=[],states=[];let cursor=0;
 const marker=name=>function SyntheticMarker(){return name;};
 const Home=marker('home'),Setup=marker('setup'),Room=marker('room'),Phrase=marker('phrase'),Palace=marker('palace'),Online=marker('online');
 const syntheticSave={player:profile?{name:'QA Hero',gender:'girl'}:null,settings:{speakingLevel:1,microphoneVolume:.8},room:{avatarId:'forest-explorer',unlockedAvatarIds:['forest-explorer'],unlockedAccessoryIds:[],accessories:{},decorations:[],theme:'sunny'},cultivation:{completed:{},speakingHealth:{}},missions:{inventory:{'Poké Coin':0}},captures:[]};
 const hooks={
  useState(initial){const index=cursor++;if(!(index in states))states[index]=typeof initial==='function'?initial():initial;return[states[index],next=>{states[index]=typeof next==='function'?next(states[index]):next;}];},
  useEffect(){},useCallback:fn=>fn,useMemo:fn=>fn(),useRef:value=>({current:value}),useSyncExternalStore:(_subscribe,snapshot)=>snapshot(),
 };
 const unchanged=value=>value;
 const deps={
  react:hooks,
  '@/modules/UI/AdventureLoading':{AdventureLoading:()=>null},
  'next/dynamic':loader=>{
   const target=String(loader).match(/\brequire\(["']([^"']+)["']\)/)?.[1];
   assert.ok(target&&Object.hasOwn(deps,target),'Unknown deferred game screen: '+loader);
   return Object.values(deps[target])[0];
  },
  'next/navigation':{useRouter:()=>({push:target=>calls.push(['navigate',target])})},
  '@/modules/UI/GameIcon':{UiText:marker('ui')},'./AdventureHome':{AdventureHome:Home},'./PlayerSetup':{PlayerSetup:Setup},'./ChineseHints':{bilingual:(_enabled,en)=>en,ChineseHintsSwitch:marker('language')},
  '@/modules/Save/playerProfile':{normalizePlayerProfile:value=>value},'./roomCompanionMotion':{withRoomMotion:unchanged},'./parentTestCoins':{refillParentTestCoins:unchanged},
  './roomFriends':{roomFriends:()=>[]},
  '@/modules/ServerProgress/ProgressModeBoundary':{useOnlineAccount:()=>onlineAccount},
  '@/modules/ServerProgress/OnlineAdventure':{OnlineAdventure:Online},
  '@/modules/Save/storyCoin':{},'@/modules/Save/adventureWallet':{mergeAdventureCredit:unchanged},'@/modules/Save/speakingHealth':{mergeSpeakingHealthSave:unchanged},
  '@/modules/ParentAccess/useSpeakingAccess':{useSpeakingAccess:()=>speaking},
  '@/modules/PhraseAdventure/trailExposure':{noteTrailPreview:()=>{},trailExposure:()=>({words:{},sentences:[]})},
  '../../../outputs/sky-island-preview/rig/playVocabulary.mjs':{notePlayWord:()=>{}},
  '@/modules/PhraseAdventure/StoryTrailAdventure':{StoryTrailAdventure:Phrase},
  '@/modules/Save/phraseAdventureProgress':{mergePhraseProgressSave:unchanged},
  '@/modules/Save/coins':{awardCoins:unchanged,coins:()=>0,COIN_KEY:'Poké Coin'},
  '@/modules/Dashboard/OriginalParentDashboard':{OriginalParentDashboard:marker('dashboard')},
  '@/modules/Cultivation/CultivationWorld':{CultivationWorld:Palace},'@/modules/Speaking/SpeakingLevelControl':{SpeakingLevelControl:marker('levels')},
  '@/modules/Cultivation/caveContent':{CAVE_QUESTS:[]},'./caveRescueSave':{mergeCaveExternalProgress:unchanged},
  '@/modules/Room/SharedRoom':{SharedRoom:Room},'@/modules/Room/catalog':{purchaseBackground:()=>null,purchaseDecoration:()=>null},'@/modules/Room/purchaseAccessory':{purchaseAccessory:()=>null},
  '@/modules/Save/storage':{
   loadActiveSlot:()=>{reads.push('active-slot');return 1;},loadSave:()=>{reads.push('save');return structuredClone(syntheticSave);},selectSaveSlot:slot=>calls.push(['select',slot]),persistSave:(_save,slot)=>calls.push(['persist',slot]),listSaveSlots:()=>[],recordCultivationTurn:unchanged,completeCultivationQuest:unchanged,
   resetSave(){throw Error('Route tests must never reset a save');},
  },
  '@/modules/UI/SoundController':{setForestMusic(){}},
 };
 const module={exports:{}},location={assign:target=>calls.push(['navigate',target])};
 vm.runInNewContext(compile(path.join(root,'src/modules/Adventure/OriginalAdventure.tsx')),{module,exports:module.exports,require:name=>{if(name==='react/jsx-runtime')return require(name);if(name in deps)return deps[name];throw Error('Unexpected game import: '+name);},window:{location},location,structuredClone,localStorage:{getItem:()=>null,setItem(){throw Error('No real storage writes');}},console},{filename:'OriginalAdventure.tsx'});
 function render(props={}){cursor=0;const branch=module.exports.OriginalAdventure(props);return branch.type===Online?branch:branch.type(branch.props);}
 function find(node,type){if(!node||typeof node!=='object')return null;if(node.type===type)return node;for(const child of React.Children.toArray(node.props?.children)){const found=find(child,type);if(found)return found;}return null;}
 return{render,calls,reads,Home,Setup,Room,Phrase,Palace,Online,find,save:syntheticSave,setSpeaking:value=>{speaking=value;}};
}
test('server-owned game branch never initializes legacy slot or save hooks',()=>{
 const accountId='10000000-0000-4000-8000-000000000001';
 for(const initialScreen of ['home','room']){
  const f=adventureFixture({onlineAccount:accountId}),tree=f.render({initialScreen});
  assert.equal(tree.type,f.Online);assert.equal(tree.props.accountId,accountId);assert.equal(tree.props.initialScreen,initialScreen);
  assert.deepEqual(f.reads,[]);assert.deepEqual(f.calls,[]);
 }
});
test('OriginalAdventure defaults to the game menu and enters room directly without navigation or save writes',()=>{
 const home=adventureFixture(),homeTree=home.render();assert.ok(home.find(homeTree,home.Home));assert.deepEqual(home.calls,[]);
 const room=adventureFixture(),roomTree=room.render({initialScreen:'room'});assert.equal(roomTree.type,room.Room);assert.equal(roomTree.props.playerName,'QA Hero');assert.equal(roomTree.props.room.heroGender,'girl');assert.deepEqual(room.calls,[]);
});
test('first-time hero setup preserves the requested entry screen and explicit slot',()=>{
 for(const initialScreen of ['home','room']){
  const f=adventureFixture({profile:false}),setup=f.render({initialScreen});assert.equal(setup.type,f.Setup);
  setup.props.onComplete(2,{...f.save,player:{name:'QA New Hero',gender:'girl'}});
  const after=f.render({initialScreen});assert.ok(initialScreen==='room'?after.type===f.Room:f.find(after,f.Home));
  assert.deepEqual(f.calls,[['select',2]]);assert.equal(initialScreen==='room'?after.props.playerName:f.find(after,f.Home).props.playerName,'QA New Hero');
 }
});
test('room back action navigates to the real /play route instead of leaving room URL with menu state',()=>{
 const f=adventureFixture(),room=f.render({initialScreen:'room'});room.props.onBack();assert.deepEqual(f.calls,[['navigate','/play']]);
});
test('play menu My Room action navigates to /room without changing active slots or writing saves',()=>{
 const f=adventureFixture(),home=f.find(f.render({initialScreen:'home'}),f.Home);home.props.onSpiritRoom();assert.deepEqual(f.calls,[['navigate','/room']]);
});
test('game menu/room return links no longer accidentally send players to the public introduction',()=>{
 // Original destination tests also preserve the new independent practice entry.
 const island=read('outputs/sky-island-preview/backpack-ui.mjs');assert.match(island,/home\.href=appURL\(['"]\/play['"]\)/);
 const launcher=read('src/app/labs/cloudhaven-link/page.tsx');assert.doesNotMatch(launcher,/href=["']\/["']/);assert.match(launcher,/href=["']\/room["']/);
 for(const file of ['src/app/labs/speaking-settings/page.tsx','src/app/labs/speaking-questions/page.tsx','src/modules/Cultivation/PhraseGarden.tsx']){
  const source=read(file);assert.doesNotMatch(source,/href=["']\/["']/);assert.match(source,/href=["']\/play["']/);
 }
});
test('non-entitled forced oral entry never mounts voice and phrase entry uses the active slot',()=>{
 const f=adventureFixture(),home=f.find(f.render(),f.Home);assert.equal(home.props.speakingAllowed,false);
 home.props.onGo('cultivation');assert.equal(f.find(f.render(),f.Palace),null);
 home.props.onGo('phrases');const phrase=f.render();assert.equal(phrase.type,f.Phrase);assert.equal(phrase.key,'1');assert.deepEqual(f.calls,[]);
});
test('oral access revocation unmounts the existing voice subtree instead of merely hiding a button',()=>{
 const f=adventureFixture({speaking:true}),home=f.find(f.render(),f.Home);home.props.onGo('cultivation');assert.ok(f.find(f.render(),f.Palace));f.setSpeaking(false);assert.equal(f.find(f.render(),f.Palace),null);
});
