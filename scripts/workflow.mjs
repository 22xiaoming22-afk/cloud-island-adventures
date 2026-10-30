import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {scanRepositorySecurity,inspectText} from './check-repository-security.mjs';

export const EXPECTED_REPOSITORY='22xiaoming22-afk/cloud-island-adventures';
export const EXPECTED_REMOTE='https://github.com/'+EXPECTED_REPOSITORY+'.git';
export const PROJECT_ROOT=fileURLToPath(new URL('../',import.meta.url));
const ZERO=/^0+$/;
const npmCommand=process.platform==='win32'?'npm.cmd':'npm';

export function expectedRemote(value){return value===EXPECTED_REMOTE||value===EXPECTED_REMOTE.slice(0,-4);}
export function postBufferFor(bytes){
 if(!Number.isFinite(bytes)||bytes<0)throw Error('Invalid outgoing size');
 if(bytes>1400*1024*1024)throw Error('本次更新素材太多，請分批提交與上傳；不會強制傳送。');
 return Math.max(32*1024*1024,Math.ceil(bytes*1.1)+4*1024*1024);
}
export function validatePushRefs(input){
 const rows=input.trim()?input.trim().split('\n'):[];
 if(!rows.length)throw Error('沒有可驗證的上傳版本。');
 for(const row of rows){const fields=row.trim().split(/\s+/);if(fields.length!==4||fields[2]!=='refs/heads/main'||!/^([a-f0-9]{40}|[a-f0-9]{64})$/.test(fields[1])||!/^([a-f0-9]{40}|[a-f0-9]{64})$/.test(fields[3]||'')||ZERO.test(fields[1]))throw Error('只允許正常更新 main；不刪除遠端版本或推送其他分支。');}
 return true;
}
export function validatePublication({input,head,base,commits,fastForward}){
 validatePushRefs(input);
 const rows=input.trim().split('\n').map(row=>row.trim().split(/\s+/));
 if(rows.length!==1||rows[0][1]!==head||rows[0][3]!==base)throw Error('待上傳版本與本次檢查版本不同，或 GitHub 已更新；已停止。');
 if(commits!==1)throw Error('每次只上傳一個經檢查的版本；多個既有提交須先人工核對歷史，避免已刪除的私密資料仍被上傳。');
 if(fastForward!==true)throw Error('不允許改寫已上傳的歷史；請人工核對，不會強制覆寫 main。');
 return true;
}

function run(root,command,args,{input,inherit=false,allowFailure=false}={}){
 const result=spawnSync(command,args,{cwd:root,input,encoding:'utf8',maxBuffer:64*1024*1024,stdio:inherit?['inherit','inherit','inherit']:['pipe','pipe','pipe'],env:{...process.env,GIT_TERMINAL_PROMPT:'0'}});
 if(result.error||result.status!==0){if(allowFailure)return result;throw Error(command+' 執行失敗；已停止，沒有略過檢查。');}
 return result;
}
export function git(root,args,options){return run(root,'git',args,options).stdout?.trim()||'';}
function assertProject(root){
 const top=git(root,['rev-parse','--show-toplevel']);
 if(fs.realpathSync(top)!==fs.realpathSync(root))throw Error('請從固定專案根目錄執行。');
 const fetchUrls=git(root,['remote','get-url','--all','origin']).split('\n');
 const pushUrls=git(root,['remote','get-url','--push','--all','origin']).split('\n');
 if(fetchUrls.length!==1||pushUrls.length!==1||!expectedRemote(fetchUrls[0])||!expectedRemote(pushUrls[0]))throw Error('讀取或上傳遠端不是唯一指定的私人遊戲程式庫；已停止。');
 if(git(root,['branch','--show-current'])!=='main')throw Error('目前不是 main；請先人工確認分支，不會自動切換。');
}
export function findGitHubCli(root=PROJECT_ROOT){
 const candidates=[process.env.CLOUD_ISLAND_GH,path.join(os.homedir(),'.local','bin','gh'),'gh'].filter(Boolean);
 for(const candidate of candidates){const r=run(root,candidate,['--version'],{allowFailure:true});if(r.status===0&&/^gh version /m.test(r.stdout||''))return candidate;}
 throw Error('找不到 GitHub 官方工具；請安裝 gh 並完成官方登入，不要把權杖貼進聊天或程式碼。');
}
export function ensurePrivateRemote(root=PROJECT_ROOT){
 assertProject(root);
 const gh=findGitHubCli(root);
 const response=run(root,gh,['api','repos/'+EXPECTED_REPOSITORY,'--jq','{name: .full_name, private: .private, push: .permissions.push}']);
 let metadata;try{metadata=JSON.parse(response.stdout);}catch{throw Error('無法核對私人程式庫；已停止。');}
 if(metadata.name!==EXPECTED_REPOSITORY||metadata.private!==true||metadata.push!==true)throw Error('私人狀態、擁有者或上傳權限不符；已停止。');
 return gh;
}
function safety(root){
 const report=scanRepositorySecurity({root});
 if(!report.ok){for(const item of report.findings)console.error(item.file+': '+item.rule);throw Error('私密資料／檔案安全檢查未通過。');}
}
function cleanWorktree(root){
 return !git(root,['diff','--name-only'])&&!git(root,['ls-files','--others','--exclude-standard']);
}
function runChecks(root){run(root,npmCommand,['run','check'],{inherit:true});}
function outgoingBytes(root){
 const ids=git(root,['rev-list','--objects','--no-object-names','origin/main..HEAD']).split('\n').filter(Boolean);
 if(!ids.length)return 0;
 const output=run(root,'git',['cat-file','--batch-check=%(objectsize)'],{input:ids.join('\n')+'\n'}).stdout.trim().split('\n');
 if(output.some(value=>!/^\d+$/.test(value)))throw Error('無法確認本次傳送大小。');
 return output.reduce((total,value)=>total+Number(value),0);
}

/** Testable ordering: no commit or upload happens when checks fail. */
export async function checkedUpdate({stage,check,verify,commit,push}){
 await stage();await check();await verify();await commit();return push();
}

export async function synchronize({root=PROJECT_ROOT,dryRun=false,message}={}){
 assertProject(root);safety(root);
 if(git(root,['config','--local','--get','core.hooksPath'],{allowFailure:true})!=='.githooks')throw Error('上傳前保護尚未啟用，請先執行 npm run setup:local。');
 const gh=ensurePrivateRemote(root);
 const gitDirectory=git(root,['rev-parse','--absolute-git-dir']);
 const lock=path.join(gitDirectory,'cloud-island-sync.lock');
 let descriptor;
 try{descriptor=fs.openSync(lock,'wx');}catch{throw Error('另一個更新流程可能正在執行；請不要同時啟動兩次。');}
 try{
  const helper='!'+"'"+gh.replaceAll("'","'\\''")+"' auth git-credential";
  const authentication=['-c','credential.helper=','-c','credential.helper='+helper];
  git(root,[...authentication,'fetch','origin','main']);
  const fastForward=run(root,'git',['merge-base','--is-ancestor','origin/main','HEAD'],{allowFailure:true});
  if(fastForward.status!==0)throw Error('GitHub 有較新或不同的版本；請先人工核對，不會自動合併或覆寫。');
  const changes=git(root,['status','--short']);
  const ahead=git(root,['rev-list','--count','origin/main..HEAD']);
  if(Number(ahead)>1||Number(ahead)===1&&changes)throw Error('已有未上傳的提交。請先人工核對並只同步那個版本，再繼續新的修改；不會把未驗證歷史一起上傳。');
  if(!changes&&ahead==='0'){console.log('GitHub 已是最新版本，沒有建立空提交。');return {upToDate:true};}
  if(changes)console.log('本次檔案變更：\n'+changes);
  if(dryRun){runChecks(root);console.log('預演檢查通過；沒有提交或上傳。');return {dryRun:true};}
  let tree,verifiedHead;const initialHead=git(root,['rev-parse','HEAD']);
  return await checkedUpdate({
   stage(){git(root,['add','--all']);tree=git(root,['write-tree']);},
   check(){runChecks(root);},
   verify(){if(git(root,['rev-parse','HEAD'])!==initialHead||git(root,['write-tree'])!==tree||!cleanWorktree(root))throw Error('檢查期間版本或檔案發生變更；請重跑，不會上傳未驗證版本。');safety(root);},
   commit(){
    const changed=run(root,'git',['diff','--cached','--quiet'],{allowFailure:true});
    if(changed.status===0)return;
    if(changed.status!==1)throw Error('無法確認待提交差異。');
    const title=message||'Verified local update '+new Date().toISOString().slice(0,19)+'Z';
    if(inspectText('commit-message.txt',title).length)throw Error('版本說明含可能的私密資訊；請使用一般更新描述。');
    git(root,['commit','-m',title]);
    if(git(root,['rev-parse','HEAD^{tree}'])!==tree)throw Error('提交版本和已驗證檔案不一致；已停止。');
   },
   push(){
    if(!cleanWorktree(root))throw Error('提交後檔案有變更；已停止。');
    verifiedHead=git(root,['rev-parse','HEAD']);
    if(git(root,['rev-parse',verifiedHead+'^{tree}'])!==tree||git(root,['rev-list','--count','origin/main..'+verifiedHead])!=='1')throw Error('待上傳版本不是唯一的已驗證提交；已停止。');
    const buffer=postBufferFor(outgoingBytes(root));
    console.log('檢查通過，現在上傳本次變更。Git 在傳送前會再做一次保險檢查。');
    run(root,'git',['-c','http.version=HTTP/1.1','-c','http.postBuffer='+buffer,'-c','pack.threads=2',...authentication,'push','--progress','origin',verifiedHead+':refs/heads/main'],{inherit:true});
    console.log('更新已上傳到私人 GitHub；沒有公開部署。');return {uploaded:true};
   },
  });
 }finally{if(descriptor!==undefined){fs.closeSync(descriptor);fs.unlinkSync(lock);}}
}

export function beforePush({root=PROJECT_ROOT,remoteName,remoteUrl,input}={}){
 if(remoteName!=='origin'||!expectedRemote(remoteUrl))throw Error('只允許推送到已指定的 origin。');
 if(!input.trim())return;
 validatePushRefs(input);assertProject(root);safety(root);
 const head=git(root,['rev-parse','HEAD']),tree=git(root,['rev-parse','HEAD^{tree}']),base=git(root,['rev-parse','origin/main']);
 validatePublication({input,head,base,commits:Number(git(root,['rev-list','--count',base+'..'+head])),fastForward:run(root,'git',['merge-base','--is-ancestor',base,head],{allowFailure:true}).status===0});
 if(!cleanWorktree(root)||git(root,['diff','--cached','--name-only']))throw Error('工作目錄或暫存區尚有未提交變更；請使用 npm run sync。');
 ensurePrivateRemote(root);runChecks(root);
 if(git(root,['rev-parse','HEAD'])!==head||git(root,['rev-parse','HEAD^{tree}'])!==tree||git(root,['rev-parse','origin/main'])!==base||!cleanWorktree(root)||git(root,['diff','--cached','--name-only']))throw Error('檢查期間版本或檔案變更；上傳已停止。');
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2);let dryRun=false,message;
 try{
  for(let i=0;i<args.length;i++){if(args[i]==='--dry-run')dryRun=true;else if(args[i]==='--message'&&args[i+1])message=args[++i];else throw Error('不支援的參數。使用 npm run sync 或 npm run sync -- --dry-run。');}
  await synchronize({dryRun,message});
 }catch(error){console.error(error.message);process.exitCode=1;}
}
