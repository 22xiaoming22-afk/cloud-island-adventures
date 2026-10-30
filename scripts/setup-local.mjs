import fs from 'node:fs';
import path from 'node:path';
import {PROJECT_ROOT,expectedRemote,findGitHubCli,git} from './workflow.mjs';
try{
 if(!expectedRemote(git(PROJECT_ROOT,['remote','get-url','origin'])))throw Error('請先人工核對並設定指定 origin，不會自動改遠端。');
 const existingHooks=git(PROJECT_ROOT,['config','--local','--get','core.hooksPath'],{allowFailure:true});
 if(existingHooks&&existingHooks!=='.githooks')throw Error('已存在其他本機 Git hooks 設定；請先人工核對，不會覆寫。');
 const gh=findGitHubCli(PROJECT_ROOT);
 const helper='!'+"'"+gh.replaceAll("'","'\\''")+"' auth git-credential";
 git(PROJECT_ROOT,['config','--local','credential.https://github.com.helper','']);
 git(PROJECT_ROOT,['config','--local','--add','credential.https://github.com.helper',helper]);
 git(PROJECT_ROOT,['config','--local','core.hooksPath','.githooks']);
 git(PROJECT_ROOT,['config','--local','http.version','HTTP/1.1']);
 git(PROJECT_ROOT,['config','--local','http.postBuffer','33554432']);
 for(const file of ['.githooks/pre-push','更新到GitHub.command','檢查專案.command'])fs.chmodSync(path.join(PROJECT_ROOT,file),0o755);
 console.log('本專案的上傳前檢查已啟用；沒有更改全域 Git 設定、登入權限或公開部署。');
}catch(error){console.error(error.message);process.exitCode=1;}
