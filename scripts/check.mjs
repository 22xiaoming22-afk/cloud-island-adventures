import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const npm=process.platform==='win32'?'npm.cmd':'npm';
const tests=fs.readdirSync(new URL('./',import.meta.url)).filter(name=>name.endsWith('.test.mjs')).sort().map(name=>'scripts/'+name);
const steps=[
 ['私密資料檢查',process.execPath,['scripts/check-repository-security.mjs','--root','.']],
 ['更新保護測試',process.execPath,['--test',...tests]],
 ['程式規則',npm,['run','lint']],
 ['TypeScript',npm,['run','typecheck']],
 ['素材與模組完整性',process.execPath,['scripts/check-runtime-assets.mjs','--root','.']],
 ['正式建置',npm,['run','build']],
];
for(const[label,command,args]of steps){
 console.log('\n檢查：'+label);
 const result=spawnSync(command,args,{cwd:root,stdio:'inherit',env:{...process.env,NEXT_TELEMETRY_DISABLED:'1'}});
 if(result.error||result.status!==0){console.error('檢查未通過：'+label+'。不會繼續提交或上傳。');process.exit(result.status||1);}
}
console.log('\n全部檢查通過。這只是本機驗證，沒有自動上傳或部署。');
