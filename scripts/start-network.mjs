import {spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes} from 'node:crypto';

const defaultRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');

function portValue(raw,name){
 if(!/^\d{1,5}$/.test(raw)||Number(raw)<1||Number(raw)>65535)throw Error(name+' must be an integer from 1 to 65535');
 return Number(raw);
}

export function networkSettings(env=process.env){
 const port=portValue(env.PORT??'3000','PORT');
 const islandPort=portValue(env.CLOUDHAVEN_PORT??'3002','CLOUDHAVEN_PORT');
 if(port===islandPort)throw Error('PORT and CLOUDHAVEN_PORT must be different');
 if(!['127.0.0.1','localhost','::1','[::1]'].includes(env.CLOUDHAVEN_HOST??'127.0.0.1'))throw Error('CLOUDHAVEN_HOST must be loopback');
 const hostname=env.HOSTNAME??'0.0.0.0';
 if(typeof hostname!=='string'||!hostname||hostname.length>253||!/^[a-zA-Z0-9_.:[\]-]+$/.test(hostname))throw Error('HOSTNAME must be a hostname or IP address');
 return {port,islandPort,hostname,islandHost:'127.0.0.1'};
}

// This launcher owns only the ChildProcess objects it creates. It never kills
// a PID found through a port, process list, shell, or another local session.
export async function runNetwork({env=process.env,dev=false,projectRoot=defaultRoot,spawnChild=spawn,signals=process,log=console.log,stopTimeoutMs=3000}={}){
 const settings=networkSettings(env);
 const childEnv={...env,PORT:String(settings.port),HOSTNAME:settings.hostname,CLOUDHAVEN_PORT:String(settings.islandPort),CLOUDHAVEN_HOST:settings.islandHost,CLOUD_ISLAND_NETWORK_PREVIEW:'1'};
 const live=env.SKYSPRIG_WORLD_LIVE==='1';
 const nextPort=live?portValue(env.SKYSPRIG_NEXT_PORT??'3001','SKYSPRIG_NEXT_PORT'):settings.port;
 if(live&&[settings.port,settings.islandPort].includes(nextPort))throw Error('SKYSPRIG_NEXT_PORT must be a separate loopback port');
 if(live){childEnv.SKYSPRIG_LIVE_BRIDGE_SECRET=randomBytes(32).toString('hex');childEnv.SKYSPRIG_NEXT_PORT=String(nextPort);}
 const children=[];
 let stopping=false,finish;
 const ended=new Promise(resolve=>{finish=resolve;});
 const requestStop=code=>{if(stopping)return;stopping=true;finish(code);};
 const interrupt=()=>requestStop(130),terminate=()=>requestStop(143);
 signals.on('SIGINT',interrupt);signals.on('SIGTERM',terminate);

 function start(label,args){
  let child;try{child=spawnChild(process.execPath,args,{cwd:projectRoot,env:childEnv,stdio:'inherit',shell:false});}
  catch{log(label+' could not start.');requestStop(1);return;}
  const record={child,label,finished:false,done:null};
  record.done=new Promise(resolve=>{
   child.once('error',()=>{record.finished=true;resolve();log(label+' could not start.');requestStop(1);});
   child.once('exit',(code)=>{record.finished=true;resolve();if(!stopping){log(label+' stopped; closing the network preview.');requestStop(Number.isInteger(code)&&code>0?code:1);}});
  });
  children.push(record);
 }

 async function stop(record){
  if(record.finished)return;
  try{record.child.kill('SIGTERM');}catch{}
  if(record.finished)return;
  const timer=setTimeout(()=>{if(!record.finished){try{record.child.kill('SIGKILL');}catch{}}},record.label==='Live gateway'?25000:stopTimeoutMs);
  try{await record.done;}finally{clearTimeout(timer);}
 }

 try{
  if(env.RENDER==='true'&&env.SKYSPRIG_WORLD_DATABASE_URL){
   const {checkWorldConnection}=await import('./check-world-connection.mjs');
   const status=await checkWorldConnection(env);log('World database preflight: '+status);
   if(status!=='verified'&&env.SKYSPRIG_SERVER_WORLD==='1')throw Error('World database preflight failed');
  }
  log('Starting same-origin network preview. External access requires an HTTPS reverse proxy.');
  start('Island server',[path.join(projectRoot,'outputs/sky-island-preview/server.mjs')]);
  if(!stopping)start('Next server',[path.join(projectRoot,'node_modules/next/dist/bin/next'),dev?'dev':'start',...(dev?['--webpack']:[]),'--hostname',live?'127.0.0.1':settings.hostname,'--port',String(nextPort)]);
  if(!stopping&&live)start('Live gateway',[path.join(projectRoot,'scripts/live-network-gateway.mjs')]);
  const code=await ended;
  // Drain accepted live actions before stopping its authenticated Next bridge.
  await Promise.all(children.filter(c=>c.label==='Live gateway').map(stop));
  await Promise.all(children.filter(c=>c.label!=='Live gateway').map(stop));
  return code;
 }finally{signals.removeListener('SIGINT',interrupt);signals.removeListener('SIGTERM',terminate);}
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2);
 if(args.some(arg=>arg!=='--dev')||args.length>1){console.error('Usage: node scripts/start-network.mjs [--dev]');process.exitCode=1;}
 else runNetwork({dev:args.includes('--dev')}).then(code=>{process.exitCode=code;}).catch(error=>{console.error(error.message);process.exitCode=1;});
}
