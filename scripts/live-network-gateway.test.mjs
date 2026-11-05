import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {once} from 'node:events';
import WebSocket from 'ws';
import {startLiveGateway} from './live-network-gateway.mjs';
import {freshServerWorld} from '../src/modules/ServerProgress/world-engine.mjs';
import {packWorld} from '../src/modules/ServerProgress/world-service.mjs';

const uid='11111111-1111-4111-8111-111111111111',sid='22222222-2222-4222-8222-222222222222';
test('gateway proxies HTTP, strips forged bridge headers and authenticates WS through loopback only',async t=>{
 const secret='a'.repeat(64),requests=[];let claims=0;
 const next=http.createServer((req,res)=>{
  requests.push({url:req.url,bridge:req.headers['x-skysprig-live-bridge'],cookie:req.headers.cookie});
  res.setHeader('Content-Type','application/json');
  if(req.url==='/api/game-world/live-auth'){
   if(req.headers['x-skysprig-live-bridge']!==secret||req.headers.cookie!=='synthetic=yes'){res.writeHead(403);res.end('{}');return;}
   res.setHeader('Set-Cookie','synthetic=refreshed; HttpOnly; SameSite=Lax; Path=/');
   res.end(JSON.stringify({accountId:uid,sessionId:sid,expiresAt:Date.now()+60000}));return;
  }
  res.end(JSON.stringify({ok:true}));
 });
 await new Promise(resolve=>next.listen(0,'127.0.0.1',resolve));
 t.after(()=>new Promise(resolve=>next.close(resolve)));
 const reservation=http.createServer();await new Promise(resolve=>reservation.listen(0,'127.0.0.1',resolve));
 const port=reservation.address().port;await new Promise(resolve=>reservation.close(resolve));
 const origin=`http://127.0.0.1:${port}`,row={revision:1,roomRevision:1,room:{},snapshot:packWorld(freshServerWorld(Date.now()-1000))};
 const gateway=await startLiveGateway({PORT:String(port),HOSTNAME:'127.0.0.1',SKYSPRIG_NEXT_PORT:String(next.address().port),SKYSPRIG_WORLD_LIVE:'1',SKYSPRIG_LIVE_BRIDGE_SECRET:secret,SUPABASE_URL:'https://fixture.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic_fixture_only',CLOUD_ISLAND_SITE_URL:origin},{ioForIdentity:(account,session)=>{
  assert.equal(account,uid);assert.equal(session,sid);claims++;
  return {load:async()=>structuredClone(row),commit:async(id,base,room,command,snapshot)=>{assert.equal(base,row.revision);row.revision++;row.snapshot=structuredClone(snapshot);return {ok:true,replayed:false,revision:row.revision};}};
 }});
 t.after(()=>gateway.close());
 assert.equal((await fetch(origin+'/play')).status,200);
 const denied=await fetch(origin+'/api/game-world/live-auth',{headers:{'x-skysprig-live-bridge':secret,cookie:'synthetic=yes'}});
 assert.equal(denied.status,403);assert.equal(requests.at(-1).bridge,undefined);assert.equal(claims,0);
 const ws=new WebSocket(origin.replace('http:','ws:')+'/api/game-world/live',{headers:{origin,cookie:'synthetic=yes'}});
 let cookies;ws.on('upgrade',response=>{cookies=response.headers['set-cookie'];});
 const [bytes]=await once(ws,'message'),ready=JSON.parse(bytes);assert.equal(ready.type,'ready');assert.equal(ready.value.accountId,uid);
 assert.deepEqual(cookies,['synthetic=refreshed; HttpOnly; SameSite=Lax; Path=/']);assert.equal(requests.at(-1).bridge,secret);assert.equal(claims,1);
 const unauthorized=new WebSocket(origin.replace('http:','ws:')+'/api/game-world/live',{headers:{origin}});unauthorized.on('error',()=>{});
 await once(unauthorized,'error');assert.equal(claims,1);
 ws.close();await once(ws,'close');
 assert.equal(await gateway.close(),true);
});
