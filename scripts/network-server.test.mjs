import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {EventEmitter,once} from 'node:events';
import {createIslandServer,islandServerSettings} from '../outputs/sky-island-preview/server.mjs';
import {createNextConfig} from '../next.config.mjs';
import {networkSettings,runNetwork} from './start-network.mjs';
import {islandProxyPort,proxyIslandRequest} from '../src/modules/Network/islandProxy.mjs';
import {musicTracks} from '../outputs/sky-island-preview/rig/music.mjs';

function writeFixture(root,name,content){
 const target=path.join(root,name);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,content);
}

async function fixtureServer(t,networkPreview=true){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cloud-island-network-test-'));
 const previewRoot=path.join(dir,'preview'),publicRoot=path.join(dir,'public');
 writeFixture(previewRoot,'index.html','<!doctype html><script type="module" src="./game.mjs"></script>');
 writeFixture(previewRoot,'game.mjs','export const synthetic=true;');
 writeFixture(previewRoot,'companion-help.mjs','export const helper=true;');
 writeFixture(previewRoot,'style.css','body{color:green}');
 writeFixture(publicRoot,'fonts/Inter-OFL.txt','Synthetic license fixture');
 writeFixture(publicRoot,'jade-ui.css','body{background:green}');
 writeFixture(publicRoot,'assets/cultivation/field-guide-v1/mist-bat.webp','small creature thumbnail');
 writeFixture(publicRoot,'assets/room/catalog-card-v1/cultivation/cave-glowtail-rescued-v1.webp','small cave thumbnail');
 writeFixture(publicRoot,musicTracks.battle.slice(1),'0123456789');
 writeFixture(publicRoot,'assets/room/companions/cloud-fox-v2.png','original-png');
 writeFixture(publicRoot,'assets/room/accessories/synthetic.png','original-alpha');
 writeFixture(publicRoot,'assets/optimized/synthetic.webp','optimized-webp');
 writeFixture(previewRoot,'artwork-delivery.json',JSON.stringify({assets:{
  '/assets/room/companions/cloud-fox-v2.png':{file:'/assets/optimized/synthetic.webp'},
  '/assets/room/accessories/synthetic.png':{file:'/assets/optimized/synthetic.webp'},
 }}));
 const server=createIslandServer({previewRoot,publicRoot,networkPreview});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 t.after(async()=>{await new Promise(resolve=>server.close(resolve));fs.rmSync(dir,{recursive:true,force:true});});
 return server.address().port;
}

function request(port,url,{method='GET',headers={},body}={}){
 return new Promise((resolve,reject)=>{
  const req=http.request({hostname:'127.0.0.1',port,path:url,method,headers,agent:false},res=>{
   const chunks=[];res.on('data',chunk=>chunks.push(chunk));res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks).toString()}));
  });req.on('error',reject);req.end(body);
 });
}

test('island server delivers the small creature and cave cards as WebP',async t=>{
 for(const online of [false,true]){
  const port=await fixtureServer(t,online);
  for(const path of ['/assets/cultivation/field-guide-v1/mist-bat.webp','/assets/room/catalog-card-v1/cultivation/cave-glowtail-rescued-v1.webp']){
   const result=await request(port,path);
   assert.equal(result.status,200,path);
   assert.equal(result.headers['content-type'],'image/webp',path);
  }
 }
});

test('the island serves the new battle cue as AAC with WebKit byte-range support',async t=>{
 for(const online of [false,true]){
  const port=await fixtureServer(t,online),url=musicTracks.battle;
  const info=await request(port,url,{method:'HEAD'});
  assert.equal(info.status,200);assert.equal(info.headers['content-type'],'audio/mp4');
  assert.equal(info.headers['accept-ranges'],'bytes');assert.equal(info.headers['content-length'],'10');
  const partial=await request(port,url,{headers:{range:'bytes=0-1'}});
  assert.equal(partial.status,206);assert.equal(partial.headers['content-range'],'bytes 0-1/10');assert.equal(partial.body,'01');
  const end=await request(port,url,{headers:{range:'bytes=-3'}});
  assert.equal(end.status,206);assert.equal(end.body,'789');
  const missing=await request(port,url,{headers:{range:'bytes=10-'}});
  assert.equal(missing.status,416);assert.equal(missing.headers['content-range'],'bytes */10');
  assert.equal((await request(port,url,{headers:{range:'bytes=0-1','if-range':'"old"'}})).body,'0123456789');
 }
});

test('production ports and island loopback are validated before listening',()=>{
 assert.deepEqual(islandServerSettings({}),{port:3002,host:'127.0.0.1',networkPreview:false});
 assert.deepEqual(islandServerSettings({CLOUDHAVEN_PORT:'4302',CLOUDHAVEN_HOST:'::1',CLOUD_ISLAND_NETWORK_PREVIEW:'1'}),{port:4302,host:'127.0.0.1',networkPreview:true});
 assert.deepEqual(networkSettings({}),{port:3000,islandPort:3002,hostname:'0.0.0.0',islandHost:'127.0.0.1'});
 assert.equal(networkSettings({PORT:'4300',CLOUDHAVEN_PORT:'4302',HOSTNAME:'0.0.0.0'}).port,4300);
 for(const value of ['', '0','-1','65536','3.5','3002/path','3002;echo injected','https://example.invalid']){
  assert.throws(()=>islandServerSettings({CLOUDHAVEN_PORT:value}));
  assert.throws(()=>networkSettings({PORT:value}));
  assert.throws(()=>islandProxyPort({CLOUDHAVEN_PORT:value}));
 }
 for(const host of ['0.0.0.0','192.0.2.1','https://example.invalid']){
  assert.throws(()=>islandServerSettings({CLOUDHAVEN_HOST:host}));
  assert.throws(()=>networkSettings({CLOUDHAVEN_HOST:host}));
 }
 assert.throws(()=>networkSettings({PORT:'3002'}));
 assert.throws(()=>networkSettings({HOSTNAME:'0.0.0.0;echo injected'}));
});

test('ordinary builds retain a directory redirect without baking in an internal port or rewrite',async()=>{
 const config=createNextConfig();
 assert.equal(config.experimental.webpackBuildWorker,false);
 assert.equal(config.skipTrailingSlashRedirect,true);
 assert.equal(config.redirects,undefined);
 const rewrite=await config.rewrites();assert.deepEqual(rewrite.afterFiles,[]);assert.deepEqual(rewrite.fallback,[]);
 assert.ok(rewrite.beforeFiles.length>0);for(const rule of rewrite.beforeFiles){assert.match(rule.source,/^\/assets\/[\w/-]+\.png$/);assert.match(rule.destination,/^\/assets\/island-entry-v1\/[\w-]+\.webp$/);assert.deepEqual(rule.has,[{type:'header',key:'accept',value:'.*image/webp.*'}]);}
});

test('streaming proxy reads the port per request and never forwards credentials or third-party origins',async()=>{
 const calls=[],fetcher=async(target,options)=>{calls.push({url:String(target),options});return new Response('synthetic module',{headers:{'content-type':'text/javascript','cache-control':'no-store','set-cookie':'should-not-leak=1'}});};
 const request=new Request('https://game.example/island/rig/siteRuntime.mjs?v=2',{headers:{Cookie:'synthetic=private',Authorization:'synthetic-secret',Origin:'https://evil.example',Accept:'text/javascript'}});
 for(const port of ['4302','4306']){const response=await proxyIslandRequest(request,['rig','siteRuntime.mjs'],{CLOUD_ISLAND_NETWORK_PREVIEW:'1',CLOUDHAVEN_PORT:port},fetcher);assert.equal(response.status,200);assert.equal(await response.text(),'synthetic module');assert.equal(response.headers.get('set-cookie'),null);assert.equal(calls.at(-1).url,'http://127.0.0.1:'+port+'/rig/siteRuntime.mjs?v=2');}
 for(const call of calls){for(const name of ['cookie','authorization','origin','host'])assert.equal(call.options.headers.get(name),null);assert.equal(call.options.headers.get('accept'),'text/javascript');assert.equal(call.options.redirect,'error');}
 let fetched=false;const forbidden=()=>{fetched=true;throw Error('must not fetch');};
 assert.equal((await proxyIslandRequest(request,[],{},forbidden)).status,404);
 for(const parts of [['..','server.mjs'],['%2e%2e'],['a/b'],['https:'],['\\evil']])assert.equal((await proxyIslandRequest(request,parts,{CLOUD_ISLAND_NETWORK_PREVIEW:'1'},forbidden)).status,400);
 assert.equal((await proxyIslandRequest(new Request(request.url,{method:'POST',body:'synthetic'}),[],{CLOUD_ISLAND_NETWORK_PREVIEW:'1'},forbidden)).status,405);assert.equal(fetched,false);
 assert.equal((await proxyIslandRequest(request,[],{CLOUD_ISLAND_NETWORK_PREVIEW:'1'},async()=>{throw Error('do not expose internal detail');})).status,502);
});

test('only the exact bare island URL redirects; its directory URL streams without a loop',async()=>{
 const env={CLOUD_ISLAND_NETWORK_PREVIEW:'1'};let fetched=0;
 const fetcher=async()=>{fetched++;return new Response('synthetic island');};
 const bare=await proxyIslandRequest(new Request('https://game.example/island?slot=test'),[],env,fetcher);
 assert.equal(bare.status,307);assert.equal(bare.headers.get('location'),'/island/?slot=test');assert.equal(fetched,0);
 const directory=await proxyIslandRequest(new Request('https://game.example/island/?slot=test'),[],env,fetcher);
 assert.equal(directory.status,200);assert.equal(directory.headers.get('location'),null);assert.equal(await directory.text(),'synthetic island');assert.equal(fetched,1);
});

test('production proxy keeps local QA entry points private without blocking the actual game',async()=>{
 const production={CLOUD_ISLAND_NETWORK_PREVIEW:'1',NODE_ENV:'production'};let calls=0;
 const fetcher=async()=>{calls++;return new Response('synthetic island');};
 for(const [url,parts] of [
  ['/island?tour=meadow',[]],['/island/index.html?stress=attack-aim',['index.html']],
  ['/island/?rig%2daudit',[]],['/island/equipment-redraw-review.html',['equipment-redraw-review.html']],
  ['/island/weapon-action-review.html',['weapon-action-review.html']],
 ]){
  for(const method of ['GET','HEAD'])assert.equal((await proxyIslandRequest(new Request('https://game.example'+url,{method}),parts,production,fetcher)).status,404);
 }
 assert.equal(calls,0);
 assert.equal((await proxyIslandRequest(new Request('https://game.example/island/'),[],production,fetcher)).status,200);
 assert.equal((await proxyIslandRequest(new Request('https://game.example/island/index.html?tour=meadow&stress=attack-aim'),['index.html'],{...production,NODE_ENV:'development'},fetcher)).status,200);
 assert.equal(calls,2);
});

test('a slow artwork stream survives the header deadline but still honors client cancellation',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 let streamController,signal;
 const upstream=new ReadableStream({start(controller){streamController=controller;}});
 const client=new AbortController();
 const response=await proxyIslandRequest(new Request('https://game.example/island/game.mjs',{signal:client.signal}),['game.mjs'],{CLOUD_ISLAND_NETWORK_PREVIEW:'1'},async(_target,options)=>{signal=options.signal;return new Response(upstream);});
 t.mock.timers.tick(15001);assert.equal(signal.aborted,false);
 streamController.enqueue(new TextEncoder().encode('slow synthetic content'));streamController.close();assert.equal(await response.text(),'slow synthetic content');
 client.abort();assert.equal(signal.aborted,true);
});

test('network mode denies all legacy ticket paths and methods before accepting a payload',async t=>{
 const port=await fixtureServer(t);
 for(const endpoint of ['room-link','rewards','island-link'])for(const suffix of ['', '/synthetic-ticket'])for(const method of ['GET','HEAD','POST','OPTIONS']){
  const response=await request(port,'/'+endpoint+suffix,{method,headers:{origin:'http://localhost:3000','content-type':'application/json'},body:method==='POST'?'{"slot":"test","synthetic":true}':undefined});
  assert.equal(response.status,404,endpoint+' '+suffix+' '+method);
  assert.equal(response.headers['cache-control'],'no-store');
  assert.equal(response.headers['access-control-allow-origin'],undefined);
 }
});

test('static requests support HEAD, same-origin headers and do not expose source/config paths',async t=>{
 const port=await fixtureServer(t);
 for(const url of ['/','/game.mjs','/style.css','/companion-help.mjs','/fonts/Inter-OFL.txt','/jade-ui.css']){
  const get=await request(port,url),head=await request(port,url,{method:'HEAD'});
  assert.equal(get.status,200,url);assert.equal(head.status,200,url);assert.equal(head.body,'');
  assert.equal(head.headers['content-type'],get.headers['content-type']);
  assert.equal(get.headers['x-content-type-options'],'nosniff');
  assert.equal(get.headers['referrer-policy'],'no-referrer');
  assert.equal(get.headers['cross-origin-resource-policy'],'same-origin');
  assert.equal(get.headers['x-frame-options'],'SAMEORIGIN');
 }
 assert.equal((await request(port,'/',{method:'POST',body:'synthetic'})).status,405);
 for(const url of ['/.env','/server.mjs','/artwork-delivery.json','/review.html','/../server.mjs'])assert.equal((await request(port,url)).status,404,url);
});

test('asset optimization, alpha exceptions, ETag and HEAD behavior are retained',async t=>{
 const port=await fixtureServer(t);
 const art='/assets/room/companions/cloud-fox-v2.png';
 const original=await request(port,art);assert.equal(original.body,'original-png');
 const optimized=await request(port,art,{headers:{accept:'image/webp'}});assert.equal(optimized.body,'optimized-webp');assert.equal(optimized.headers['content-type'],'image/webp');
 assert.equal(optimized.headers.vary,'Accept');assert.ok(optimized.headers.etag);
 const cached=await request(port,art,{headers:{accept:'image/webp','if-none-match':optimized.headers.etag}});assert.equal(cached.status,304);assert.equal(cached.body,'');
 const head=await request(port,art,{method:'HEAD',headers:{accept:'image/webp'}});assert.equal(head.body,'');assert.equal(head.headers['content-length'],String(Buffer.byteLength('optimized-webp')));
 assert.equal((await request(port,'/assets/room/accessories/synthetic.png',{headers:{accept:'image/webp'}})).body,'original-alpha');
});

test('legacy local mode retains single-use room, reward and island tickets',async t=>{
 const port=await fixtureServer(t,false);
 const room=await request(port,'/room-link',{method:'POST',headers:{origin:'http://localhost:3000'},body:JSON.stringify({format:'cloudhaven-room-link',version:1,slot:'test',coins:0,accessories:[],avatars:[],spirits:[]})});
 assert.equal(room.status,200);const roomTicket=JSON.parse(room.body).ticket;
 assert.equal(JSON.parse((await request(port,'/room-link/'+roomTicket)).body).slot,'test');
 assert.equal((await request(port,'/room-link/'+roomTicket)).status,410);
 const reward=await request(port,'/rewards',{method:'POST',headers:{origin:'http://127.0.0.1:3002'},body:JSON.stringify({slot:'test',receipts:[]})});
 assert.equal(reward.status,200);const rewardTicket=JSON.parse(reward.body).ticket;
 assert.equal((await request(port,'/rewards/'+rewardTicket,{headers:{origin:'http://localhost:3000'}})).status,200);
 assert.equal((await request(port,'/rewards/'+rewardTicket,{headers:{origin:'http://localhost:3000'}})).status,410);
 const island=await request(port,'/island-link',{method:'POST',headers:{origin:'http://127.0.0.1:3002'},body:JSON.stringify({slot:'test',save:null})});
 assert.equal(island.status,200);const islandTicket=JSON.parse(island.body).ticket;
 assert.equal((await request(port,'/island-link/'+islandTicket,{headers:{host:'localhost:3002'}})).status,200);
 assert.equal((await request(port,'/island-link/'+islandTicket,{headers:{host:'localhost:3002'}})).status,410);
});

class FakeChild extends EventEmitter{
 kills=[];
 constructor({ignoreTerm=false}={}){super();this.ignoreTerm=ignoreTerm;}
 kill(signal){this.kills.push(signal);if(!this.ignoreTerm||signal==='SIGKILL')queueMicrotask(()=>this.emit('exit',null,signal));return true;}
}

function fakeLauncher(options={}){
 const children=[],calls=[],signals=new EventEmitter(),messages=[];
 const promise=runNetwork({env:{},projectRoot:path.resolve('synthetic-project'),signals,log:message=>messages.push(message),spawnChild:(command,args,spawnOptions)=>{const child=new FakeChild(options);children.push(child);calls.push({command,args,options:spawnOptions});return child;},...options});
 return {promise,children,calls,signals,messages};
}

test('launcher uses no shell and forces the network gate and fixed loopback for both owned children',async()=>{
 const run=fakeLauncher({env:{PORT:'4300',CLOUDHAVEN_PORT:'4302',HOSTNAME:'0.0.0.0',CLOUD_ISLAND_NETWORK_PREVIEW:'0'}});
 assert.equal(run.calls.length,2);
 for(const call of run.calls){assert.equal(call.command,process.execPath);assert.equal(call.options.shell,false);assert.equal(call.options.env.CLOUD_ISLAND_NETWORK_PREVIEW,'1');assert.equal(call.options.env.CLOUDHAVEN_HOST,'127.0.0.1');assert.equal(call.options.env.PORT,'4300');assert.equal(call.options.env.CLOUDHAVEN_PORT,'4302');}
 assert.deepEqual(run.calls[1].args.slice(1),['start','--hostname','0.0.0.0','--port','4300']);
 run.signals.emit('SIGTERM');assert.equal(await run.promise,143);
 for(const child of run.children)assert.deepEqual(child.kills,['SIGTERM']);
 assert.equal(run.signals.listenerCount('SIGINT'),0);assert.equal(run.signals.listenerCount('SIGTERM'),0);
});

test('development mode uses the same launcher and child cleanup',async()=>{
 const run=fakeLauncher({dev:true});assert.equal(run.calls[1].args[1],'dev');assert.ok(run.calls[1].args.includes('--webpack'));
 run.signals.emit('SIGINT');assert.equal(await run.promise,130);
});
test('live launcher keeps Next on loopback and drains its gateway before closing dependencies',async()=>{
 const run=fakeLauncher({env:{PORT:'4300',CLOUDHAVEN_PORT:'4302',SKYSPRIG_WORLD_LIVE:'1',SKYSPRIG_NEXT_PORT:'4301'}});
 assert.equal(run.calls.length,3);assert.deepEqual(run.calls[1].args.slice(1),['start','--hostname','127.0.0.1','--port','4301']);
 assert.match(run.calls[2].args[0],/live-network-gateway\.mjs$/);
 const secret=run.calls[0].options.env.SKYSPRIG_LIVE_BRIDGE_SECRET;
 assert.equal(secret.length,64);assert.ok(run.calls.every(c=>c.options.env.SKYSPRIG_LIVE_BRIDGE_SECRET===secret));
 const order=[];for(const [index,child] of run.children.entries()){const kill=child.kill.bind(child);child.kill=signal=>{order.push(index);return kill(signal);};}
 run.signals.emit('SIGTERM');
 assert.equal(await run.promise,143);assert.deepEqual(order,[2,0,1]);assert.deepEqual(run.children[1].kills,['SIGTERM']);
 await assert.rejects(runNetwork({env:{SKYSPRIG_WORLD_LIVE:'1',SKYSPRIG_NEXT_PORT:'3000'}}),/separate/);
});

test('child failure stops only the other owned child and does not log error contents',async()=>{
 const run=fakeLauncher();run.children[0].emit('error',new Error('synthetic-sensitive-error-must-not-be-logged'));
 assert.equal(await run.promise,1);assert.deepEqual(run.children[0].kills,[]);assert.deepEqual(run.children[1].kills,['SIGTERM']);
 assert.ok(!run.messages.join('\n').includes('synthetic-sensitive-error'));
});

test('unexpected clean child exit still fails the launcher and closes its sibling',async()=>{
 const run=fakeLauncher();run.children[1].emit('exit',0,null);
 assert.equal(await run.promise,1);assert.deepEqual(run.children[0].kills,['SIGTERM']);assert.deepEqual(run.children[1].kills,[]);
});

test('a child ignoring TERM is escalated only through its own ChildProcess object',async()=>{
 const run=fakeLauncher({ignoreTerm:true,stopTimeoutMs:5});run.signals.emit('SIGTERM');
 assert.equal(await run.promise,143);for(const child of run.children)assert.deepEqual(child.kills,['SIGTERM','SIGKILL']);
});

test('spawn failures and invalid settings leave no signal handlers or extra child',async()=>{
 const signals=new EventEmitter(),messages=[];let calls=0;
 assert.equal(await runNetwork({env:{},signals,log:message=>messages.push(message),spawnChild:()=>{calls++;throw Error('synthetic-sensitive-spawn-error');}}),1);
 assert.equal(calls,1);assert.equal(signals.listenerCount('SIGTERM'),0);assert.ok(!messages.join('\n').includes('synthetic-sensitive-spawn-error'));
 await assert.rejects(runNetwork({env:{PORT:'3002'},spawnChild:()=>{throw Error('must not spawn');}}),/different/);
});
