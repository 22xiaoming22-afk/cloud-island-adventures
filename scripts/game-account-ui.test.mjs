import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';

const read=relative=>fs.readFileSync(new URL('../'+relative,import.meta.url),'utf8');
const pages=['game-login','game-signup','game-recover'];
const files=['src/modules/ParentAccess/GameAccountForm.tsx',...pages.map(name=>'src/app/parents/'+name+'/page.tsx'),'src/app/parents/login/page.tsx','src/app/parents/page.tsx'];

test('all named-account pages require both server-only service and family bindings before showing a form',()=>{
 for(const name of pages){
  const source=read('src/app/parents/'+name+'/page.tsx');
  assert.match(source,/parentConfig\(process\.env\)\.configured&&gameAccountConfig\(\)\.configured/);
  assert.match(source,/ready\?<GameAccountForm/);assert.match(source,/:<GameAccountSetupNotice\/>/);
  assert.doesNotMatch(source,/['"]use client['"]|NEXT_PUBLIC_|getSession\(|user_metadata|resolveGameAccount\(/);
  assert.doesNotMatch(source,/GAME_ACCOUNT_.*EMAIL|\.email\b|\.accounts\b/);
 }
});

test('named forms submit only username/password flow fields and preserve auth-transition signaling',()=>{
 const source=read('src/modules/ParentAccess/GameAccountForm.tsx');
 assert.match(source,/import 'server-only'/);assert.match(source,/action="\/parents\/game-actions" method="post"/);
 assert.match(source,/<ParentAuthSignal\/>/);assert.match(source,/name="next" value=\{safeReturnPath\(next\)\}/);
 assert.match(source,/name="username" type="text" autoComplete="username"/);
 assert.match(source,/autoCapitalize="none" spellCheck=\{false\}/);assert.match(source,/maxLength=\{32\}/);
 assert.match(source,/<option value="nicolas"\/>/);assert.match(source,/<option value="GM"\/>/);
 assert.doesNotMatch(source,/name="email"|type="email"|defaultValue=|window\.|localStorage|indexedDB|fetch\(|signUp\(|signInWithPassword\(/);
});

test('credential errors use safe username wording without reflecting query fields or provider details',()=>{
 const source=read('src/modules/ParentAccess/GameAccountForm.tsx');
 assert.match(source,/login_failed:'登入未完成，請確認遊戲帳號與密碼後再試。'/);
 assert.match(source,/Object\.prototype\.hasOwnProperty\.call\(gameMessages,code\)/);
 assert.match(source,/parentPageParams\(Promise\.resolve\(query\)\)/);
 assert.doesNotMatch(source,/query\.(?:username|email|password|message)|JSON\.stringify|dangerouslySetInnerHTML/);
 for(const name of pages)assert.match(read('src/app/parents/'+name+'/page.tsx'),/message=\{params\.message\}/);
});

test('signup and recovery are explicitly parent-operated and preserve same-browser latest-mail PKCE instructions',()=>{
 const signup=read('src/app/parents/game-signup/page.tsx'),recover=read('src/app/parents/game-recover/page.tsx');
 for(const source of [signup,recover]){
  assert.match(source,/家長/);assert.match(source,/同一台裝置、同一個瀏覽器使用者設定檔/);assert.match(source,/最新的郵件連結/);
 }
 assert.match(signup,/<ParentPassword fresh\/>/);assert.match(signup,/<ParentConsent\/>/);
 assert.match(signup,/孩子不需要自己的信箱/);assert.match(signup,/登入並兌換有效邀請/);assert.match(signup,/不會啟用尚未開放的兒童即時語音/);
 assert.match(recover,/畫面不會透露帳號是否存在/);assert.doesNotMatch(recover,/<ParentPassword/);
});

test('named login keeps original email entry and makes browser-local account isolation clear',()=>{
 const shared=read('src/modules/ParentAccess/GameAccountForm.tsx');
 assert.match(shared,/<details><summary style=\{\{padding:'12px 0',cursor:'pointer'\}\}>給家長：兩組進度分開<\/summary>/);
 assert.doesNotMatch(shared,/<details[^>]*\bopen\b/);
 assert.match(shared,/必須使用不同的瀏覽器使用者設定檔/);assert.match(shared,/不會自動匯入、上傳或同步任何存檔/);
 assert.match(shared,/GM 只是測試帳號，沒有管理員權限/);assert.match(shared,/nicolas 預計接續 Slot 1/);
 assert.match(read('src/app/parents/login/page.tsx'),/<ParentForm action="login" next=\{params\.next\}><ParentEmail\/><ParentPassword\/>/);
 for(const file of ['src/app/parents/login/page.tsx','src/app/parents/page.tsx'])assert.match(read(file),/href="\/parents\/game-login"/);
});

test('all named UI components and added links transpile without JSX syntax errors',()=>{
 const ts=createRequire(import.meta.url)('typescript');
 for(const file of files){
  const output=ts.transpileModule(read(file),{fileName:file,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}});
  assert.deepEqual((output.diagnostics??[]).filter(item=>item.category===ts.DiagnosticCategory.Error),[],file);
 }
});
