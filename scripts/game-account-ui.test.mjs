import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';

const adjacentRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const root=fs.existsSync(path.join(adjacentRoot,'src/modules/ParentAccess/policy.mjs'))?adjacentRoot:process.cwd();
const dependencyRoot=fs.existsSync(path.join(root,'node_modules'))?root:process.cwd();
const require=createRequire(path.join(dependencyRoot,'package.json'));
const ts=require('typescript'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const policy=await import(pathToFileURL(path.join(root,'src/modules/ParentAccess/policy.mjs')).href);
const read=relative=>fs.readFileSync(path.join(root,relative),'utf8');
const publicPages=['src/app/account/page.tsx','src/app/login/page.tsx','src/app/signup/page.tsx','src/app/forgot-password/page.tsx'];
const publicSourceFiles=()=>[...sourceFiles(path.join(root,'src/app/parents')),...publicPages.map(file=>path.join(root,file)),path.join(root,'src/modules/ParentAccess/AccountPages.tsx'),path.join(root,'src/modules/ParentAccess/ParentForm.tsx')];
const retiredPages=['game-login','game-signup','game-recover'].map(name=>'src/app/parents/'+name+'/page.tsx');
const forbidden=/nicolas|\bGM\b|game-account-names|<datalist|\/parents\/game-(?:login|signup|recover)|兩組(?:遊戲)?帳號/iu;

function fixture(access={configured:true,status:'signed-out',active:false},{usernames=false,ownName={available:true,username:null}}={}){
 const cache=new Map(),calls=[];
 function resolve(name,owner){
  const base=name.startsWith('@/')?path.join(root,'src',name.slice(2)):path.resolve(path.dirname(owner),name);
  for(const candidate of [base,base+'.ts',base+'.tsx'])if(fs.existsSync(candidate))return candidate;
  throw Error('Unexpected or retired source import: '+name);
 }
 function load(relative){
  const filename=path.isAbsolute(relative)?relative:path.join(root,relative);
  if(cache.has(filename))return cache.get(filename).exports;
  const compiled=ts.transpileModule(fs.readFileSync(filename,'utf8'),{fileName:filename,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}});
  assert.deepEqual((compiled.diagnostics??[]).filter(d=>d.category===ts.DiagnosticCategory.Error),[],relative);
  const module={exports:{}};cache.set(filename,module);
  function imported(name){
   if(name==='server-only')return{};
   if(name==='react')return React;
   if(name==='react/jsx-runtime')return require('react/jsx-runtime');
   if(name==='next/link')return{__esModule:true,default:({prefetch,replace,scroll,...props})=>React.createElement('a',props)};
   if(name.endsWith('.module.css'))return{__esModule:true,default:new Proxy({},{get:(_,name)=>String(name)})};
   if(name==='@/modules/ParentAccess/server'||name==='./server')return{async getParentAccess(){calls.push('getParentAccess');return access;}};
   if(name.endsWith('/player-login')||name==='./player-login')return{playerLoginConfigured:()=>usernames};
   if(name.endsWith('/username-account')||name==='./username-account')return{async getOwnPlayerUsername(){calls.push('getOwnPlayerUsername');return ownName;}};
   if(name.endsWith('/ParentAuthSignal')||name==='./ParentAuthSignal')return{ParentAuthSignal:()=>null};
   if(name==='next/navigation')return{redirect(destination){const error=Error('Synthetic Next redirect');error.destination=destination;throw error;}};
   if(name.endsWith('policy.mjs'))return policy;
   if(name.startsWith('@/')||name.startsWith('.'))return load(resolve(name,filename));
   throw Error('Unexpected test import: '+name);
  }
  vm.runInNewContext(compiled.outputText,{module,exports:module.exports,require:imported,process:{env:{NODE_ENV:'production'}},URL,URLSearchParams,Map,Set,console:{log(){throw Error('UI logging forbidden');},error(){throw Error('UI logging forbidden');}},fetch(){throw Error('Network forbidden in offline SSR regression');}},{filename});
  return module.exports;
 }
 async function render(relative,query={}){
  const page=load(relative).default;
  return renderToStaticMarkup(await page({searchParams:Promise.resolve(query)}));
 }
 return{load,render,calls};
}

function sourceFiles(directory){
 return fs.readdirSync(directory,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?sourceFiles(path.join(directory,entry.name)):entry.name.endsWith('.tsx')?[path.join(directory,entry.name)]:[]);
}

test('public account pages and shared form source contain no family identity or test-login disclosure',()=>{
 for(const file of publicSourceFiles()){
  const source=fs.readFileSync(file,'utf8');
  assert.doesNotMatch(source,/nicolas|\bGM\b|game-account-names|<datalist/iu,path.relative(root,file));
 }
 for(const file of [...publicPages,'src/modules/ParentAccess/AccountPages.tsx'])assert.doesNotMatch(read(file),/href=["']\/parents\/game-(?:login|signup|recover)/,file);
});

test('actual public SSR markup does not advertise fixed identities when configured or unavailable',async()=>{
 for(const access of [{configured:true,status:'signed-out',active:false},{configured:false,status:'unconfigured',active:false}]){
  for(const relative of publicPages){
   const pageAccess=relative==='src/app/account/page.tsx'&&access.configured?{...access,userId:'11111111-2222-4333-8444-555555555555',status:'pending'}:access;
   const f=fixture(pageAccess),html=await f.render(relative);
   assert.match(html,/<main\b/);assert.doesNotMatch(html,forbidden,relative);
   assert.doesNotMatch(html,/name="username"[^>]*value=|data-(?:username|account-name)=/i);
  }
 }
});

test('public SSR does not reflect username, email, password or arbitrary status query values',async()=>{
 const query={username:'nicolas',email:'synthetic-secret@example.test',password:'Synthetic-long-pass-12',message:'ATTACKER_TEXT',error:'GM',next:'https://wrong.example/steal'};
 for(const relative of publicPages){
  const access=relative==='src/app/account/page.tsx'?{configured:true,active:false,status:'pending',userId:'11111111-2222-4333-8444-555555555555'}:undefined;
  const html=await fixture(access).render(relative,query);
  assert.doesNotMatch(html,forbidden,relative);
  assert.doesNotMatch(html,/synthetic-secret|Synthetic-long-pass|ATTACKER_TEXT|wrong\.example/);
 }
});

test('generic player login retains the real email auth flow and password protections until username Auth exists',async()=>{
 const shared=read('src/modules/ParentAccess/ParentForm.tsx');
 assert.match(shared,/<ParentAuthSignal\s*\/>/);
 assert.match(shared,/name="next" value=\{safeReturnPath\(next\)\}/);
 const html=await fixture().render('src/app/login/page.tsx',{next:'/island/?slot=1'});
 assert.match(html,/<h1>玩家登入<\/h1>/);
 assert.match(html,/<form\b(?=[^>]*action="\/parents\/actions")(?=[^>]*method="post")[^>]*>/);
 assert.match(html,/<input\b(?=[^>]*name="email")(?=[^>]*type="email")[^>]*>/);
 assert.match(html,/<input\b(?=[^>]*name="password")(?=[^>]*type="password")[^>]*>/);
 assert.match(html,/autoComplete="current-password"/i);
 assert.match(html,/minLength="8"/i);assert.match(html,/maxLength="128"/i);
 assert.match(html,/name="next"[^>]*value="\/island\/\?slot=1"/);
 for(const href of ['/signup','/forgot-password'])assert.ok(html.includes('href="'+href+'"'));
 assert.doesNotMatch(html,/admin|administrator|管理員登入|GM入口|測試帳號/iu);
});

test('enabled username UI uses generic account input, keeps parent recovery and does not reflect query identities',async()=>{
 const f=fixture(undefined,{usernames:true}),html=await f.render('src/app/login/page.tsx',{identifier:'PRIVATE_NAME',email:'private@example.test'});
 assert.match(html,/<input\b(?=[^>]*name="identifier")(?=[^>]*type="text")(?=[^>]*autoComplete="username")[^>]*>/i);assert.doesNotMatch(html,/PRIVATE_NAME|private@example|nicolas|\bGM\b/i);assert.match(html,/家長信箱/);assert.match(html,/href="\/forgot-password"/);assert.deepEqual(f.calls,['getParentAccess']);
});
test('only verified own-account screen offers a one-time username with distinct persistence disclosure',async()=>{
 const access={configured:true,status:'inactive',active:false,userId:'11111111-2222-4333-8444-555555555555'};
 const f=fixture(access,{usernames:true}),html=await f.render('src/app/account/page.tsx');assert.match(html,/name="action" value="claim-username"/);assert.match(html,/name="username"/);assert.match(html,/不能自行更改/);assert.match(html,/保存於伺服器/);assert.match(html,/不是人物暱稱/);assert.deepEqual(f.calls,['getParentAccess','getOwnPlayerUsername']);
 const saved=await fixture(access,{usernames:true,ownName:{available:true,username:'adventurer_7'}}).render('src/app/account/page.tsx');assert.match(saved,/adventurer_7/);assert.doesNotMatch(saved,/name="action" value="claim-username"/);
 const unverified=fixture({...access,status:'unverified'},{usernames:true}),closed=await unverified.render('src/app/account/page.tsx');assert.doesNotMatch(closed,/name="username"/);assert.deepEqual(unverified.calls,['getParentAccess']);
 const outage=await fixture(access,{usernames:true,ownName:{available:false,username:null}}).render('src/app/account/page.tsx');assert.doesNotMatch(outage,/name="username"/);assert.match(outage,/原有家長信箱登入仍可使用/);
});

test('retired named page sources contain redirect-only compatibility, not a hidden form or credential handler',()=>{
 for(const relative of retiredPages){
  const source=read(relative);
  assert.match(source,/redirect\(/,relative);
  assert.doesNotMatch(source,/GameAccountForm|GameAccountUsername|gameAccountConfig|resolveGameAccount|<form|<ParentForm|signUp\(|signInWithPassword\(|resetPasswordForEmail\(/,relative);
 }
});

test('signup explains the email limit in both sign-in modes',async()=>{
 for(const usernames of [true,false]){
  const html=await fixture(undefined,{usernames}).render('src/app/signup/page.tsx');
  assert.match(html,/請使用成年家長的電子郵件註冊。同一個信箱只能註冊一個玩家帳號。/);
  assert.match(html,usernames?/登入帳號名稱可在帳號設定中補填。/:/登入時請使用家長信箱。/);
 }
});

test('signup and recovery still identify parent-operated verification and preserve same-browser PKCE guidance',async()=>{
 const signup=await fixture().render('src/app/signup/page.tsx'),recover=await fixture().render('src/app/forgot-password/page.tsx');
 for(const html of [signup,recover]){
  assert.match(html,/家長/);assert.match(html,/同一台裝置、同一個瀏覽器使用者設定檔/);assert.match(html,/最新的郵件連結/);
 }
 assert.match(signup,/<input\b(?=[^>]*type="checkbox")(?=[^>]*name="consent")[^>]*>/);
 assert.match(signup,/autoComplete="new-password"/i);assert.match(signup,/minLength="12"/i);
 assert.match(signup,/兒童即時語音尚未開放/);
 assert.match(recover,/不會透露帳號是否存在/);assert.doesNotMatch(recover,/type="password"/);
});

test('account screens keep one short privacy reminder and link to the full policy outside the form',async()=>{
 for(const route of publicPages.slice(1)){
  const html=await fixture().render(route);
  const footer=html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1];
  assert.ok(footer,route);
  assert.match(footer,/不用填孩子的真名、生日或信箱。/);
  assert.match(footer,/<a href="\/privacy">隱私說明<\/a>/);
  assert.doesNotMatch(footer,/雲端存檔|里程碑|口說歷程/);
  assert.ok(html.indexOf('</form>')<html.indexOf('<footer'));
 }
});
test('remaining public account modules transpile without JSX syntax errors',()=>{
 for(const file of publicSourceFiles()){
  const output=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}});
  assert.deepEqual((output.diagnostics??[]).filter(d=>d.category===ts.DiagnosticCategory.Error),[],path.relative(root,file));
 }
});
test('account settings requires an authenticated user but remains available before membership activates',async()=>{
 await assert.rejects(fixture().render('src/app/account/page.tsx'),error=>error.destination==='/login?next=%2Faccount');
 for(const access of [{configured:true,active:false,status:'pending',userId:'11111111-2222-4333-8444-555555555555'},{configured:true,active:true,status:'active',userId:'11111111-2222-4333-8444-555555555555'}]){
  const html=await fixture(access).render('src/app/account/page.tsx');assert.match(html,/<h1>帳號設定<\/h1>/);assert.doesNotMatch(html,forbidden);assert.match(html,/name="action"[^>]*value="logout"/);
 }
});
