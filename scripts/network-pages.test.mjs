import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {gameUrls,islandURL,isIslandOrigin} from '../src/modules/Network/siteRuntime.mjs';

const projectRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(import.meta.url);
const ts=require('typescript');
const nonce='12345678-1234-1234-1234-123456789abc';
const files=[
 'src/app/labs/cloudhaven-link/page.tsx','src/app/labs/cloudhaven-rewards/page.tsx',
 'src/app/labs/cloudhaven-sync/page.tsx','src/app/labs/cave-rescue/page.tsx',
 'src/app/labs/companion-help/page.tsx','src/modules/Adventure/cloudhavenBackpack.ts',
];
const jsx=(type,props)=>({type,props:props||{}});
const storage=(entries={})=>{const map=new Map(Object.entries(entries));return{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k),map};};
function runtime(url){
 const location=new URL(url);
 return{gameUrls:()=>gameUrls(location),islandURL:p=>islandURL(p,location),isIslandOrigin:origin=>isIslandOrigin(origin,location)};
}
function load(relative,{root=projectRoot,deps={},globals={}}={}){
 const source=fs.readFileSync(path.join(root,relative),'utf8');
 const result=ts.transpileModule(source,{fileName:relative,reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}});
 assert.deepEqual((result.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error),[]);
 const module={exports:{}};
 const context=vm.createContext({module,exports:module.exports,require:name=>{if(name in deps)return deps[name];if(name==='@/modules/Save/accountGame')return{isAccountGame:()=>false};if(name==='react/jsx-runtime')return{jsx,jsxs:jsx,Fragment:'Fragment'};if(name.startsWith('next/'))return{__esModule:true,default:name};if(name.endsWith('.css'))return{};throw Error('Unexpected import: '+name);},URL,URLSearchParams,AbortSignal,console,setTimeout,clearTimeout,...globals});
 vm.runInContext(result.outputText,context,{filename:relative});
 return module.exports;
}
function hooks(effects=[]){return{callbacks:[],useState:value=>[typeof value==='function'?value():value,()=>{}],useRef:value=>({current:value}),useCallback(fn){this.callbacks.push(fn);return fn;},useEffect:fn=>effects.push(fn),useSyncExternalStore:(_subscribe,snapshot)=>snapshot()};}
function launchHarness(url,{headOK=true,headRedirect=false,legacyOK=true,account=false,profile=true,targetWindow=null}={}){
 const calls=[],r=runtime(url),location=new URL(url),localStorage=storage(),h=hooks();
 const window={opener:targetWindow,location:{assign:value=>calls.push(['navigate',value])},addEventListener(){},removeEventListener(){}};
 const payload={format:'cloudhaven-room-link',version:1,slot:'2',heroName:'Synthetic Hero'};
 const exported=load(files[0],{deps:{
  react:{...h,useCallback:fn=>{h.callbacks.push(fn);return fn;}},
  '@/modules/Save/accountGame':{isAccountGame:()=>account},
  '@/modules/Adventure/cloudhavenBackpack':{backpackFor:slot=>({...payload,slot}),allowCloudhaven:slot=>calls.push(['grant',slot])},
  '@/modules/Adventure/cloudhavenEntry':{entrySaveSlot:slot=>slot==='test'?'test':Number(slot),cloudhavenEntrySlots:()=>['1','2','3','test'].map(slot=>({slot,state:'ready'}))},
  '@/modules/Save/storage':{readPlayerProfile:()=>profile?{name:'Synthetic Hero',gender:'boy'}:null,initializeEmptySaveSlot:slot=>calls.push(['initialize',slot]),selectSaveSlot:slot=>calls.push(['select',slot])},
  '@/modules/Adventure/PlayerSetup':{PlayerSetup:'PlayerSetup'},
  '@/modules/Network/siteRuntime.mjs':{...r,issueBrowserTicket:async(kind,value)=>{calls.push(['issue',kind,value]);return nonce;}},
 },globals:{window,location,localStorage,fetch:async(url,options)=>{calls.push(['fetch',url,options]);if(options.method==='HEAD'&&headRedirect&&options.redirect==='error')throw Error('Synthetic Auth redirect');return{ok:options.method==='HEAD'?(headRedirect?true:headOK):legacyOK,json:async()=>({ticket:nonce})};}}});
 exported.default();
 return{calls,share:h.callbacks[0]};
}
function findButton(node){if(!node||typeof node!=='object')return null;if(node.type==='button')return node;const children=node.props?.children;for(const child of Array.isArray(children)?children:[children]){const found=findButton(child);if(found)return found;}return null;}

test('all six modified files parse/transpile without syntax errors',()=>{
 for(const file of files){const source=ts.createSourceFile(file,fs.readFileSync(path.join(projectRoot,file),'utf8'),ts.ScriptTarget.Latest,true,file.endsWith('tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);assert.equal(source.parseDiagnostics.length,0,file);}
});
test('an account launch ignores the old active slot and never grants an explicit archive or test slot',async()=>{const h=launchHarness('https://game.example/labs/cloudhaven-link?launch=1',{account:true});for(const s of ['2','3','test'])await h.share(false,'island',s);assert.deepEqual(h.calls,[]);await h.share();assert.deepEqual(h.calls.find(c=>c[0]==='select'),['select',1]);});
test('offline multi-save compatibility: same-origin launch uses HEAD then a browser-only room ticket, and retains explicit Slot 2',async()=>{
 const h=launchHarness('https://game.example/labs/cloudhaven-link?launch=1&slot=2');
 await h.share(false,'island','2');
 const network=h.calls.filter(c=>['fetch','issue'].includes(c[0]));
 assert.equal(network.length,2);assert.equal(network[0][1],'https://game.example/island/');assert.equal(network[0][2].method,'HEAD');
 assert.equal(network[0][2].credentials,'same-origin');assert.equal(network[0][2].redirect,'error');assert.equal(network[0][2].cache,'no-store');
 assert.equal(network[1][1],'room');assert.equal(network[1][2].slot,'2');assert.equal(network[1][2].heroName,'Synthetic Hero');
 const url=h.calls.find(c=>c[0]==='navigate')[1];assert.equal(url,'https://game.example/island/?slot=2#room-ticket='+nonce);assert.ok(!url.includes('Synthetic'));
 assert.deepEqual(h.calls.filter(c=>['select','grant'].includes(c[0])),[['select',2],['grant','2']]);
});
test('same-origin first adventure preserves starter.html routing',async()=>{
 const h=launchHarness('http://localhost:3005/labs/cloudhaven-link?launch=1&slot=2');await h.share(false,'start','2');
 assert.equal(h.calls.find(c=>c[0]==='navigate')[1],'http://localhost:3005/island/starter.html?slot=2#room-ticket='+nonce);
});
test('unreachable same-origin island never creates a ticket or changes the active slot/grant',async()=>{
 const h=launchHarness('https://game.example/labs/cloudhaven-link?launch=1',{headOK:false});await h.share(false,'island','2');
 assert.equal(h.calls.filter(c=>['issue','select','grant','navigate'].includes(c[0])).length,0);
});
test('an Auth redirect cannot masquerade as a healthy 200 island or issue a browser ticket',async()=>{
 const h=launchHarness('https://game.example/labs/cloudhaven-link?launch=1&slot=2',{headRedirect:true});await h.share(false,'island','2');
 const check=h.calls.find(c=>c[0]==='fetch');assert.equal(check[2].credentials,'same-origin');assert.equal(check[2].redirect,'error');
 assert.equal(h.calls.filter(c=>['issue','select','grant','navigate'].includes(c[0])).length,0);
});
test('legacy local launch keeps the loopback ticket POST',async()=>{
 const h=launchHarness('http://localhost:3000/labs/cloudhaven-link?launch=1');await h.share(false,'island','2');
 const fetches=h.calls.filter(c=>c[0]==='fetch');assert.equal(fetches.length,1);assert.equal(fetches[0][1],'http://127.0.0.1:3002/room-link');assert.equal(fetches[0][2].method,'POST');
 assert.equal(h.calls.filter(c=>c[0]==='issue').length,0);assert.match(h.calls.find(c=>c[0]==='navigate')[1],/^http:\/\/localhost:3002\//);
});
test('a 127.0.0.1 main entry never redirects to the different localhost save origin',async()=>{
 const h=launchHarness('http://127.0.0.1:3000/labs/cloudhaven-link?launch=1');await h.share(false,'island','2');
 const fetches=h.calls.filter(c=>c[0]==='fetch');assert.equal(fetches.length,1);assert.equal(fetches[0][1],'http://127.0.0.1:3000/island/');assert.equal(fetches[0][2].method,'HEAD');
 assert.equal(h.calls.find(c=>c[0]==='navigate')[1],'http://127.0.0.1:3000/island/?slot=2#room-ticket='+nonce);
 const down=launchHarness('http://127.0.0.1:3000/labs/cloudhaven-link?launch=1',{headOK:false});await down.share(false,'island','2');assert.equal(down.calls.filter(c=>['issue','select','grant','navigate'].includes(c[0])).length,0);
});
test('profile guard prevents ticket creation before a hero is chosen',async()=>{
 const h=launchHarness('https://game.example/labs/cloudhaven-link?launch=1',{profile:false});await h.share(false,'island','2');assert.equal(h.calls.length,0);
});
test('popup origin query is validated against the runtime, not trusted as an arbitrary target',async()=>{
 const sent=[],opener={postMessage:(...args)=>sent.push(args)};
 const bad=launchHarness('https://game.example/labs/cloudhaven-link?origin=https%3A%2F%2Fevil.example&nonce='+nonce,{targetWindow:opener});await bad.share(false,'island','2');assert.equal(sent.length,0);
 const good=launchHarness('https://game.example/labs/cloudhaven-link?origin=https%3A%2F%2Fgame.example&nonce='+nonce,{targetWindow:opener});await good.share(false,'island','2');assert.equal(sent.length,1);assert.equal(sent[0][1],'https://game.example');assert.equal(sent[0][0].payload.slot,'2');
});
test('grant computation is lazy, slot-specific, and supports an old loopback grant only in legacy mode',()=>{
 let checks=0;const r=runtime('https://game.example/'),localStorage=storage();
 const deps={
  './rescuedSpirits':{rescuedSpirits:()=>[],rescuedSpiritReturnVisits:()=>[]},
  '@/modules/Room/catalog':{ROOM_ACCESSORIES:[],ROOM_AVATARS:[]},
  '@/modules/Speaking/speakingLevels':{isSpeakingLevel:()=>false},
  '@/modules/Save/storage':{DEFAULT_SAVE:{room:{}}},
  '@/modules/Save/playerProfile':{normalizePlayerProfile:()=>null},
  '@/modules/Save/speakingHealth':{speakingHealthSummary:()=>({version:1,points:0})},
  '@/modules/Network/siteRuntime.mjs':{...r,gameUrls:()=>{checks++;return r.gameUrls();}},
 };
 const bp=load(files[5],{deps,globals:{localStorage}});assert.equal(checks,0);bp.allowCloudhaven('2',localStorage);
 assert.equal(bp.cloudhavenAllowed('2',localStorage),true);assert.equal(bp.cloudhavenAllowed('1',localStorage),false);assert.equal(JSON.parse(localStorage.getItem(bp.CLOUDHAVEN_GRANT)).origin,'https://game.example');
 localStorage.setItem(bp.CLOUDHAVEN_GRANT,JSON.stringify({origin:'http://localhost:3002',slots:['1']}));assert.equal(bp.cloudhavenAllowed('1',localStorage),false);
 const local=load(files[5],{deps:{...deps,'@/modules/Network/siteRuntime.mjs':runtime('http://localhost:3000/')},globals:{localStorage}});assert.equal(local.cloudhavenAllowed('1',localStorage),true);assert.equal(local.cloudhavenAllowed('2',localStorage),false);
});
test('same-origin rewards consume a browser ticket, credit only its own slot, and reject reuse',async()=>{
 const initial=JSON.stringify({missions:{inventory:{'Poké Coin':10}}}),localStorage=storage({'pokemon-adventure-save-v2-slot-1':initial,'pokemon-adventure-save-v2-slot-2':initial});
 const realWallet=load('src/modules/Save/adventureWallet.ts'),calls=[];let available=true;
 const page=load(files[1],{deps:{react:hooks(),'@/modules/Save/adventureWallet':realWallet,'@/modules/Adventure/cloudhavenBackpack':{validCloudhavenSlot:s=>typeof s==='string'&&['1','2','3','test'].includes(s)},'@/modules/Network/siteRuntime.mjs':{...runtime('https://game.example/'),consumeBrowserTicket:async(kind,ticket)=>{calls.push([kind,ticket]);if(!available)return null;available=false;return{slot:'2',receipts:[{id:'synthetic:reward-1',slot:'2',date:new Date().toISOString().slice(0,10),amount:1}]};}}},globals:{location:new URL('https://game.example/labs/cloudhaven-rewards#ticket='+nonce),localStorage,fetch:()=>{throw Error('Network API not allowed');}}});
 const button=findButton(page.default());await button.props.onClick();await button.props.onClick();
 assert.equal(localStorage.getItem('pokemon-adventure-save-v2-slot-1'),initial);assert.equal(JSON.parse(localStorage.getItem('pokemon-adventure-save-v2-slot-2')).missions.inventory['Poké Coin'],11);assert.deepEqual(calls,[['rewards',nonce],['rewards',nonce]]);
});
test('sync retains parent-window, current-origin, nonce and slot guards',async()=>{
 const effects=[],listeners={},sent=[],credits=[],parent={postMessage:(data,origin)=>sent.push({data,origin})},window={parent,addEventListener:(key,fn)=>{listeners[key]=fn;},removeEventListener(){}};
 const page=load(files[2],{deps:{react:hooks(effects),'@/modules/Save/adventureWallet':load('src/modules/Save/adventureWallet.ts'),'@/modules/Adventure/cloudhavenBackpack':{backpackFor:slot=>({slot}),cloudhavenAllowed:()=>true,cloudhavenOrigin:()=> 'https://game.example',CLOUDHAVEN_GRANT:'grant',validCloudhavenSlot:s=>['1','2','3','test'].includes(s)},'@/modules/Adventure/cloudhavenCredit':{creditCloudhaven:(_storage,slot)=>{credits.push(slot);return{receiptIds:[],payload:{slot}};}},'@/modules/Adventure/cloudhavenAppearance':{syncIslandArmor(){}},'@/modules/Save/speakingPreference':{saveSpeakingPreference(){}},'@/modules/Speaking/speakingLevels':{isSpeakingLevel:()=>false}},globals:{window,location:new URL('https://game.example/labs/cloudhaven-sync#nonce='+nonce+'&slot=2'),localStorage:storage()}});
 page.default();effects[0]();assert.equal(sent[0].origin,'https://game.example');
 const event={source:parent,origin:'https://game.example',data:{type:'cloudhaven-claim',nonce,slot:'2',requestId:'synthetic-claim',receipts:[]}};
 listeners.message({...event,origin:'https://evil.example'});listeners.message({...event,source:{}});listeners.message({...event,data:{...event.data,slot:'1'}});listeners.message({...event,data:{...event.data,nonce:'wrong'}});assert.equal(credits.length,0);
 await listeners.message(event);assert.deepEqual(credits,['2']);assert.equal(sent.at(-1).data.payload.slot,'2');assert.equal(sent.at(-1).origin,'https://game.example');
});
test('speaking page origins stay runtime-validated and static loopback navigation is absent',()=>{
 for(const file of files.slice(3,5)){const text=fs.readFileSync(path.join(projectRoot,file),'utf8');assert.match(text,/isIslandOrigin\(origin\)/);assert.doesNotMatch(text,/https?:\/\/(?:localhost|127\.0\.0\.1):3002/);assert.match(text,/islandURL\(/);}
 const link=fs.readFileSync(path.join(projectRoot,files[0]),'utf8');assert.match(link,/Check your connection and try again/);
});
