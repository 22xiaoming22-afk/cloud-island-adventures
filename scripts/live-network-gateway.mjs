// Optional same-port WebSocket gateway. Next remains on loopback; no extra
// public port, database credential, cookie or player snapshot is logged.
import http from 'node:http';
import {pipeline} from 'node:stream';
import {attachWorldSocket} from '../src/modules/ServerProgress/world-socket.mjs';
import {openLiveWorld} from '../src/modules/ServerProgress/world-live.mjs';
import {worldIO} from '../src/modules/ServerProgress/world-worker.mjs';
import {parentConfig} from '../src/modules/ParentAccess/policy.mjs';

export async function startLiveGateway(env=process.env,{ioForIdentity=worldIO}={}){
 const config=parentConfig(env),port=Number(env.PORT),nextPort=Number(env.SKYSPRIG_NEXT_PORT),secret=env.SKYSPRIG_LIVE_BRIDGE_SECRET;
 if(!config.configured||env.SKYSPRIG_WORLD_LIVE!=='1'||!secret||secret.length!==64||![port,nextPort].every(p=>Number.isSafeInteger(p)&&p>0&&p<=65535)||port===nextPort)throw Error('invalid_gateway_config');
 const server=http.createServer((req,res)=>{
  const headers={...req.headers};delete headers['x-skysprig-live-bridge'];
  const upstream=http.request({hostname:'127.0.0.1',port:nextPort,path:req.url,method:req.method,headers},response=>{
   res.writeHead(response.statusCode||502,response.headers);pipeline(response,res,()=>{});
  });
  upstream.on('error',()=>{if(!res.headersSent){res.writeHead(503,{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'});res.end('The game is getting ready. Please retry.');}else res.destroy();});
  req.on('aborted',()=>upstream.destroy());pipeline(req,upstream,()=>{});
 });
 const refreshedCookies=new WeakMap();
 const live=attachWorldSocket(server,{origin:config.siteUrl,
  authorize:async req=>{
   const response=await fetch(`http://127.0.0.1:${nextPort}/api/game-world/live-auth`,{headers:{cookie:req.headers.cookie||'','x-skysprig-live-bridge':secret},redirect:'error',signal:AbortSignal.timeout(7000)});
   if(!response.ok)throw Error('access_required');refreshedCookies.set(req,response.headers.getSetCookie());return response.json();
  },
  responseHeaders:req=>(refreshedCookies.get(req)||[]).map(cookie=>'Set-Cookie: '+cookie),
  createActor:(identity,onEvent)=>openLiveWorld({...identity,io:ioForIdentity(identity.accountId,identity.sessionId),onEvent})});
 // Never leave unknown WebSocket paths hanging or proxy them to an unrelated API.
 server.on('upgrade',(req,socket)=>{if(req.url!=='/api/game-world/live')socket.destroy();});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,env.HOSTNAME||'0.0.0.0',resolve);});
 return {async close(){const closing=new Promise(resolve=>server.close(resolve));const saved=await live.close();server.closeAllConnections();await closing;return saved;}};
}
if(process.argv[1]?.endsWith('/live-network-gateway.mjs')){
 startLiveGateway().then(gateway=>{
  let stopping=false;const close=()=>{if(stopping)return;stopping=true;const deadline=setTimeout(()=>process.exit(1),22000);deadline.unref();
   void gateway.close().then(saved=>{clearTimeout(deadline);process.exit(saved?0:1);}).catch(()=>process.exit(1));};
  process.once('SIGTERM',close);process.once('SIGINT',close);
  console.log('Live game gateway ready.');
 }).catch(()=>{console.error('Live game gateway could not start.');process.exitCode=1;});
}
