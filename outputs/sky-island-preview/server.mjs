import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {pipeline} from 'node:stream';
import {createGzip} from 'node:zlib';
import {TRAIL_REVIEW_CATALOG as trailCatalog} from './rig/trailReviewCatalog.mjs';
import {createRoomLinks} from './room-links.mjs';
import {animationStems,roomSceneStems,terrainDeliveryStems,losslessRigDeliveryStems,islandEntranceWebP} from './rig/entryAtlas.mjs';
const animationFiles=new Map([...animationStems,...roomSceneStems,...terrainDeliveryStems,...losslessRigDeliveryStems].map(stem=>['/assets/'+stem+'.png','/assets/island-entry-v1/'+stem.replaceAll('/','--')+'.webp']));
import {randomUUID} from 'node:crypto';
import {preferredAssetPath} from './server-assets.mjs';
import {snowDeliveryImages} from './rig/snowPreparation.mjs';
const defaultRoot=path.dirname(fileURLToPath(import.meta.url));
function acceptsGzip(value=''){
 return value.split(',').some(item=>{const [encoding,...params]=item.trim().toLowerCase().split(';');return encoding.trim()==='gzip'&&!params.some(parameter=>/^\s*q\s*=\s*0(?:\.0*)?\s*$/.test(parameter));});
}

export function islandServerSettings(env=process.env){
 const rawPort=env.CLOUDHAVEN_PORT??'3002';
 if(!/^\d{1,5}$/.test(rawPort)||Number(rawPort)<1||Number(rawPort)>65535)throw Error('CLOUDHAVEN_PORT must be an integer from 1 to 65535');
 const requestedHost=env.CLOUDHAVEN_HOST??'127.0.0.1';
 if(!['127.0.0.1','localhost','::1','[::1]'].includes(requestedHost))throw Error('CLOUDHAVEN_HOST must be loopback');
 // The Next rewrite deliberately targets IPv4 loopback, never an arbitrary URL.
 return {port:Number(rawPort),host:'127.0.0.1',networkPreview:env.CLOUD_ISLAND_NETWORK_PREVIEW==='1'};
}

export function createIslandRequestHandler({previewRoot=defaultRoot,publicRoot=path.resolve(previewRoot,'../../public'),assetRoot=process.env.CLOUDHAVEN_ASSET_ROOT,networkPreview=process.env.CLOUD_ISLAND_NETWORK_PREVIEW==='1'}={}){
 // Public traffic never allocates a process-wide store for player payloads.
 const roomLinks=networkPreview?null:createRoomLinks();
 const rewards=networkPreview?null:new Map();
 const islands=networkPreview?null:new Map();
 const root=previewRoot,localAssets=publicRoot;
const deliveryFile=path.join(root,'artwork-delivery.json');
const delivery=fs.existsSync(deliveryFile)?JSON.parse(fs.readFileSync(deliveryFile,'utf8')).assets:{};
// The launcher may use its already-synced local artwork copy when Documents
// is managed by cloud storage. No runtime asset needs an external URL.
const assets=assetRoot?path.resolve(assetRoot):localAssets;
const allowed=new Set(Object.values(islandEntranceWebP));
allowed.add('/assets/cultivation/first-steps-v1/snow-zh.mp3');
for(const word of Object.values(trailCatalog.words)){allowed.add(word.image);allowed.add(word.audio.url);}
allowed.add('/assets/room/cloudhaven-audio/audio-v2.sources.json');
allowed.add('/assets/room/decorations/woodland-loft-home-v3.webp');
allowed.add('/assets/room/decorations/woodland-loft-night-home-v3.webp');
for(const name of ['forest-mat','forest-stairs'])allowed.add('/assets/room/decorations/'+name+'-home-v2.webp');
for(const name of ['sunny-shore','shady-tree','sunny-court'])allowed.add(`/assets/cultivation/starter-choices/${name}-v1.png`);
for(const outfit of ['cloud-robes','forest-explorer'])allowed.add(`/assets/room/avatars/motion-v2/${outfit}.png`);
for(const name of ['adventure','build','gear','spirits'])for(const suffix of ['-v1.png','-288-v1.webp'])allowed.add(`/assets/room/cloudhaven-ui/${name}${suffix}`);
for(const name of ['soft-leaves','warm-stone'])allowed.add(`/assets/room/cloudhaven-story/${name}-v1.png`);
for(const name of ['hero-combat-v1','hero-fan-v1','hero-fan-v2','hero-ice-v1','creature-walk-v1','village-props-v1','ground-materials-v1'])allowed.add(`/assets/room/cloudhaven-preview/${name}.png`);
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json; charset=utf-8','.png':'image/png','.webp':'image/webp','.ogg':'audio/ogg','.wav':'audio/wav','.flac':'audio/flac','.mp3':'audio/mpeg'};
Object.assign(types,{'.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8','.m4a':'audio/mp4'});
return (req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  if(networkPreview){
   res.setHeader('X-Frame-Options','SAMEORIGIN');
   res.setHeader('Content-Security-Policy',"frame-ancestors 'self'; object-src 'none'; base-uri 'self'");
   res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  }
  let url;try{url=new URL(req.url,'http://localhost');}catch{res.writeHead(400);res.end('Bad request');return;}
  const legacyPath=/^\/(?:room-link|rewards|island-link)(?:\/|$)/.test(url.pathname);
  if(networkPreview&&legacyPath){res.writeHead(404,{'Cache-Control':'no-store'});res.end('Not found');req.resume();return;}
  if(!legacyPath&&!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD','Cache-Control':'no-store'});res.end('Method not allowed');req.resume();return;}
  // Dynamic allowlist matches belong to this request, not a growing global set.
  const requestAllowed=new Set(allowed);
  if(animationFiles.has(url.pathname))requestAllowed.add(url.pathname);
  let file;
  if(url.pathname==='/companion-help.mjs'||url.pathname==='/cave-ui.mjs'||url.pathname==='/cave.css'||url.pathname==='/realm.css'||url.pathname==='/quest-board.css'||/^\/cave\/[A-Za-z]+\.mjs$/.test(url.pathname)){file=path.join(root,url.pathname);try{const content=fs.readFileSync(file);res.writeHead(200,{'Content-Type':types[path.extname(file)],'Cache-Control':'no-store'});res.end(content);}catch{res.writeHead(404);res.end('Not found');}return;}
  if(/^\/assets\/ui\/jade-v1\/[a-z-]+\.(webp|svg)$/.test(url.pathname))requestAllowed.add(url.pathname);
  if(/^\/assets\/cultivation\/field-guide-v1\/[a-z-]+\.webp$/.test(url.pathname))requestAllowed.add(url.pathname);
  if(/^\/assets\/room\/catalog-card-v1\/cultivation\/cave-(glowtail-rescued|crystal-pip|moss-puff)-v1\.webp$/.test(url.pathname))requestAllowed.add(url.pathname);
  if(/^\/fonts\/(?:game-font-\d+\.woff2|game-fonts\.css|Inter-OFL\.txt|NotoSansTC-OFL\.txt)$/.test(url.pathname)||url.pathname==='/jade-ui.css'){
   const target=path.join(localAssets,url.pathname);fs.readFile(target,(error,content)=>{res.writeHead(error?404:200,{'Content-Type':types[path.extname(target)]||'text/plain','Cache-Control':'no-cache'});res.end(error?'Not found':content);});return;
  }
  if(/^\/assets\/room\/cloudhaven-audio\/(impact|rpg|music)\/[A-Za-z0-9_-]+\.ogg$/.test(url.pathname))requestAllowed.add(url.pathname);
  if(/^\/assets\/room\/cloudhaven-audio\/music\/[A-Za-z0-9_-]+\.mp3$/.test(url.pathname))requestAllowed.add(url.pathname);
  if(url.pathname==='/assets/room/cloudhaven-audio/music/cloudrunner-battle-v1.wav')requestAllowed.add(url.pathname);
  if(url.pathname==='/assets/room/cloudhaven-audio/music/bamboo-charge-v1.m4a')requestAllowed.add(url.pathname);
  if(/^\/assets\/room\/cloudhaven-audio\/creatures\/[A-Za-z0-9_-]+\.(wav|ogg|flac)$/.test(url.pathname))requestAllowed.add(url.pathname);
  if(/^\/assets\/cultivation\/snow-island\/[a-zA-Z0-9_-]+\.png$/.test(url.pathname))requestAllowed.add(url.pathname);
  if(/^\/assets\/cultivation\/guided-adventure\/[a-zA-Z0-9_-]+\.png$/.test(url.pathname))requestAllowed.add(url.pathname);
  if(['/guided-adventure.css','/guided-adventure-review.html','/starter.html','/starter.css','/starter-island.css'].includes(url.pathname)){file=path.join(root,url.pathname);fs.readFile(file,(err,content)=>{res.writeHead(err?404:200,{'Content-Type':types[path.extname(file)],'Cache-Control':'no-store'});res.end(err?'Not found':content);});return;}
  if(/^\/assets\/room\/avatars\/weapon-actions-v[123]\/(trident|axe|silver-blade|gold-blade)\.png$/.test(url.pathname))requestAllowed.add(url.pathname);
  if(url.pathname==='/assets/room/avatars/weapon-actions-v4/trident.png')requestAllowed.add(url.pathname);
  if(!networkPreview&&url.pathname==='/equipment-redraw-review.html'){file=path.join(root,url.pathname);fs.readFile(file,(err,content)=>{res.writeHead(err?404:200,{'Content-Type':types['.html'],'Cache-Control':'no-store'});res.end(err?'Not found':content);});return;}
  if(/^\/assets\/room\/flight-attack-v1\/(?:cloud-robes|water-armor)-(?:boy|girl)-(?:sword(?:-front)?|instruments|sweep|tools|paddle|flute|cast(?:-front)?)\.webp$/.test(url.pathname))requestAllowed.add(url.pathname);
  if(/^\/assets\/room\/avatars\/outfit-actions-v2\/[a-z][a-z0-9-]+\.png$/.test(url.pathname))requestAllowed.add(url.pathname);
  if(/^\/assets\/cultivation\/scenes\/(courtyard|grove|mountain|shore)-v1\.png$/.test(url.pathname))requestAllowed.add(url.pathname);
  if(/^\/assets\/cultivation\/speaking-friends-v1\/[a-zA-Z0-9_-]+\.png$/.test(url.pathname))requestAllowed.add(url.pathname);
  if(['/snow-island.css','/art-direction.css'].includes(url.pathname)){file=path.join(root,url.pathname);fs.readFile(file,(err,content)=>{res.writeHead(err?404:200,{'Content-Type':'text/css','Cache-Control':'no-store'});res.end(err?'Not found':content);});return;}
  if(/^\/assets\/room\/cloudhaven-audio\/(foley\/swishes\/swish-\d+\.wav|blade\/blade-\d+\.ogg|clash\/sword_clash\.\d+\.ogg)$/.test(url.pathname))requestAllowed.add(url.pathname);
  if(url.pathname==='/island-link'&&req.method==='POST'){
    if(req.headers.origin!=='http://127.0.0.1:3002'){res.writeHead(403);res.end();return;}
    let body='',large=false;req.setEncoding('utf8');req.on('data',part=>{if(large)return;body+=part;if(body.length>2200000){large=true;body='';}});
    req.on('end',()=>{try{const data=JSON.parse(body);if(large||(data.save!==null&&(typeof data.save!=='string'||JSON.parse(data.save).format!=='cloudhaven-private-preview')))throw Error('invalid');for(const[k,v]of islands)if(v.expires<Date.now())islands.delete(k);if(islands.size>=8)throw Error('busy');const ticket=randomUUID();islands.set(ticket,{data,expires:Date.now()+60000});res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({ticket}));}catch{res.writeHead(400);res.end();}});return;
  }
  if(url.pathname.startsWith('/island-link/')){
    if(req.method!=='GET'||req.headers.host!=='localhost:3002'){res.writeHead(403);res.end();return;}
    const ticket=url.pathname.slice('/island-link/'.length),entry=islands.get(ticket);islands.delete(ticket);res.writeHead(entry&&entry.expires>Date.now()?200:410,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(entry&&entry.expires>Date.now()?entry.data:{error:'expired'}));return;
  }
  if(url.pathname==='/rewards'&&req.method==='POST'){
    if(req.headers.origin!=='http://127.0.0.1:3002'){res.writeHead(403);res.end();return;}
    let body='',large=false;req.setEncoding('utf8');req.on('data',part=>{if(large)return;body+=part;if(body.length>30000){large=true;body='';}});
    req.on('end',()=>{try{const data=JSON.parse(body);if(large||!['1','2','3','test'].includes(data.slot)||!Array.isArray(data.receipts)||data.receipts.length>100)throw Error('invalid');for(const[k,v]of rewards)if(v.expires<Date.now())rewards.delete(k);if(rewards.size>=16)throw Error('busy');const ticket=randomUUID();rewards.set(ticket,{data,expires:Date.now()+60000});res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({ticket}));}catch{res.writeHead(400);res.end();}});return;
  }
  if(url.pathname.startsWith('/rewards/')){
    if(req.headers.origin!=='http://localhost:3000'||req.method!=='GET'){res.writeHead(403);res.end();return;}
    const ticket=url.pathname.slice(9),entry=rewards.get(ticket);rewards.delete(ticket);res.writeHead(entry&&entry.expires>Date.now()?200:410,{'Access-Control-Allow-Origin':'http://localhost:3000','Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(entry&&entry.expires>Date.now()?entry.data:{error:'expired'}));return;
  }
  if(url.pathname==='/room-link'){
    if(req.headers.origin!=='http://localhost:3000'){res.writeHead(403);res.end('Forbidden');return;}
    const headers={'Access-Control-Allow-Origin':'http://localhost:3000','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Cache-Control':'no-store','Content-Type':'application/json','Vary':'Origin'};
    if(req.method==='OPTIONS'){res.writeHead(204,headers);res.end();return;}
    if(req.method!=='POST'){res.writeHead(405,headers);res.end('{}');return;}
    let body='',oversized=false;req.setEncoding('utf8');req.on('data',chunk=>{if(oversized)return;body+=chunk;if(body.length>500000){oversized=true;body='';}});
    req.on('end',()=>{try{if(oversized)throw Error('large');const ticket=roomLinks.issue(JSON.parse(body));res.writeHead(200,headers);res.end(JSON.stringify({ticket}));}catch{res.writeHead(400,headers);res.end(JSON.stringify({error:'Invalid backpack'}));}});return;
  }
  if(url.pathname.startsWith('/room-link/')){
    const ticket=url.pathname.slice('/room-link/'.length);if(req.method!=='GET'||!/^[a-f0-9-]{36}$/.test(ticket)){res.writeHead(400);res.end('{}');return;}
    const payload=roomLinks.consume(ticket);res.writeHead(payload?200:410,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(payload||{error:'Link expired'}));return;
  }
if(url.pathname==='/gender-fit.html'||url.pathname==='/speaking-friends.html'||url.pathname==='/audio-preview.html'||url.pathname==='/motion-preview.html'||url.pathname==='/sound.mjs'||url.pathname==='/creature-life.mjs'||url.pathname==='/charm-effects.mjs'||url.pathname==='/spirit-dialogue.mjs'||url.pathname==='/spirit-abilities.mjs'||url.pathname==='/layout.mjs'||url.pathname==='/equipment-fit.html'||url.pathname==='/rare-armor-fit.html'||url.pathname==='/profile-gallery.html'||url.pathname==='/entry.css'||url.pathname==='/boss-outcome.css'||url.pathname==='/speaking-invitation.css'||url.pathname==='/beginner-support.css'||/^\/rig\/[A-Za-z0-9]+\.mjs$/.test(url.pathname))file=path.join(root,url.pathname);
  else if(/^\/assets\/cultivation\/speech-mini-v1\/(?:manifest\.json|[a-f0-9]{24}\.wav)$/.test(url.pathname))file=path.join(localAssets,url.pathname);
  else if(/^\/assets\/cultivation\/coastal-wildlife-v1\/(?:cloud-owl|leaf-ray|sun-moth|sky-ray)-(?:flight\.png|portrait\.webp)$/.test(url.pathname))file=path.join(localAssets,url.pathname);
  else if(['/rear-attack-review.html','/armor-continuity-review.html','/coastal-wildlife-review.html','/combat-fit.html','/equipment-review.html','/tablet-review.html','/original-art-review.html','/weapon-action-review.html','/outfit-action-review.html','/character-identity-review.html','/creature-frame-review.html'].includes(url.pathname))file=path.join(root,url.pathname);
  else if(requestAllowed.has(url.pathname)||/^\/assets\/(cultivation|room\/(companions|avatars|accessories|shoes|decorations))\/[a-zA-Z0-9_-]+\.(png|webp)$/.test(url.pathname)||/^\/assets\/room\/avatars\/flight-rear-v1\/[a-zA-Z0-9_-]+\.png$/.test(url.pathname)||/^\/assets\/room\/labs\/hero-dress-walk-v1\/(hero|headwear)\.png$/.test(url.pathname)) file=path.join(assets,url.pathname);
  else if(['/','/index.html','/game.mjs','/world.mjs','/animation.mjs','/building.mjs','/house-layout.mjs','/construction.mjs','/persistence.mjs','/equipment.mjs','/backpack-ui.mjs','/spirits.mjs','/spirits-ui.mjs','/economy.mjs','/homestead.mjs','/homestead-ui.mjs','/style.css'].includes(url.pathname)) file=path.join(root,url.pathname==='/'?'index.html':url.pathname);
  else {res.writeHead(404);res.end('Not found');return;}
  // Preview delivery can use lighter equivalents without changing catalog IDs,
  // original art or the main app. New local art needs no live-server overwrite.
  const verified=animationFiles.get(url.pathname)||snowDeliveryImages[url.pathname],variant=delivery[url.pathname];
  if(url.pathname.startsWith('/assets/'))file=preferredAssetPath(localAssets,assets,url.pathname);
  // Keep original alpha edges for wearable artwork; some older optimized
  // accessories contain streaked/empty transparency despite decoding normally.
  if(/image\/webp/.test(req.headers.accept||'')){
   const fallback=!url.pathname.startsWith('/assets/room/accessories/')&&variant?.file;
   for(const source of [verified,fallback]){
    if(!source)continue;
    const optimized=preferredAssetPath(localAssets,assets,source);
    if(fs.existsSync(optimized)){file=optimized;break;}
   }
  }
  if(url.pathname.startsWith('/assets/')&&!fs.existsSync(file)&&fs.existsSync(path.join(localAssets,url.pathname)))file=path.join(localAssets,url.pathname);
  fs.stat(file,(err,stat)=>{
   // Switching equipment/scene may cancel this request while stat runs.
   // Do not construct a pipeline to a response that has already closed.
   if(res.destroyed||res.writableEnded||req.aborted)return;
   if(err){res.writeHead(404);res.end('Missing asset');return;}
   const isArt=url.pathname.startsWith('/assets/'),etag=`"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`,kind=path.extname(file);
   const compressible=!isArt&&kind==='.mjs'&&stat.size>=12288,gzip=compressible&&acceptsGzip(req.headers['accept-encoding']);
   const headers={'Content-Type':types[kind]||'text/plain','Cache-Control':isArt?'private, max-age=0, must-revalidate':'no-store',...(isArt?{'ETag':etag,'Vary':'Accept'}:compressible?{'Vary':'Accept-Encoding'}:{})};
   if(kind==='.m4a')headers['Accept-Ranges']='bytes';
   if(isArt&&req.headers['if-none-match']===etag){res.writeHead(304,headers);res.end();return;}
   // WebKit probes audio with a byte range; keep this limited to the AAC cue.
   if(kind==='.m4a'&&req.method==='GET'&&(!req.headers['if-range']||req.headers['if-range']===etag)){
    const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
    if(range&&(range[1]||range[2])){
     const start=range[1]?Number(range[1]):Math.max(0,stat.size-Number(range[2]));
     const end=Math.min(stat.size-1,range[1]&&range[2]?Number(range[2]):stat.size-1);
     if(!Number.isSafeInteger(start)||start>end){res.writeHead(416,{...headers,'Content-Range':`bytes */${stat.size}`});res.end();return;}
     res.writeHead(206,{...headers,'Content-Range':`bytes ${start}-${end}/${stat.size}`,'Content-Length':end-start+1});
     pipeline(fs.createReadStream(file,{start,end}),res,()=>{});return;
    }
   }
   res.writeHead(200,{...headers,...(gzip?{'Content-Encoding':'gzip'}:{'Content-Length':stat.size})});if(req.method==='HEAD'){res.end();return;}
   const stream=fs.createReadStream(file);if(gzip)pipeline(stream,createGzip({level:4}),res,()=>{});else pipeline(stream,res,()=>{});});
};
}

export function createIslandServer(options={}){return http.createServer(createIslandRequestHandler(options));}

export function startIslandServer({env=process.env,log=console.log}={}){
 const settings=islandServerSettings(env);
 const server=createIslandServer({networkPreview:settings.networkPreview,assetRoot:env.CLOUDHAVEN_ASSET_ROOT});
 server.listen(settings.port,settings.host,()=>log('Isolated preview: http://127.0.0.1:'+settings.port+(settings.networkPreview?' — same-origin network preview; legacy handoffs disabled':' — independent local save, no API or live-game changes')));
 return server;
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{startIslandServer().on('error',error=>{console.error('Island server could not start ('+(error.code||'error')+').');process.exitCode=1;});}
 catch(error){console.error(error.message);process.exitCode=1;}
}
