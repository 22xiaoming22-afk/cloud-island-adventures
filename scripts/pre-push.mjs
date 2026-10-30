import fs from 'node:fs';
import {beforePush} from './workflow.mjs';
try{beforePush({remoteName:process.argv[2],remoteUrl:process.argv[3],input:fs.readFileSync(0,'utf8')});}
catch(error){console.error(error.message);process.exitCode=1;}
