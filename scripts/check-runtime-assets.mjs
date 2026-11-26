#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {isLocalReviewOnly} from './local-review-only.mjs';

const DEFAULT_BASELINE=fileURLToPath(new URL('./runtime-assets.baseline.json',import.meta.url));
const ISLAND='outputs/sky-island-preview';
const DELIVERY=ISLAND+'/artwork-delivery.json';
const FONT_CSS='public/fonts/game-fonts.css';
const TTS=['speech-mini-v1','speech-zh-TW-v1'].map(name=>'public/assets/cultivation/'+name+'/manifest.json');
const CODE=/\.(?:[cm]?[jt]sx?|css|html|json)$/;
const ASSET=/\.(?:png|webp|svg|wav|ogg|mp3|m4a|flac|woff2|css|json)$/i;
const IGNORED=new Set(['.git','.next','node_modules','docs','backups']);
const hash=text=>createHash('sha256').update(text).digest('hex');
const unique=values=>[...new Set(values)].sort();

function walk(root,relative){
 const absolute=path.join(root,relative);if(!fs.existsSync(absolute))return[];
 return fs.readdirSync(absolute,{withFileTypes:true}).flatMap(entry=>{
  if(IGNORED.has(entry.name)||entry.name==='.env'||entry.name.startsWith('.env.'))return[];
  const next=path.posix.join(relative,entry.name);
  if(isLocalReviewOnly(next+(entry.isDirectory()?'/':'')))return[];
  return entry.isDirectory()?walk(root,next):entry.isFile()?[next]:[];
 });
}
function context(root){
 const resolved=path.resolve(root),real=fs.realpathSync(resolved);
 function local(relative){
  const absolute=path.resolve(resolved,relative),inside=absolute.startsWith(resolved+path.sep);
  if(!inside||path.isAbsolute(relative)||relative.split(/[\\/]/).includes('..'))throw Error('Unsafe project-relative path: '+relative);
  if(fs.existsSync(absolute)){
   const target=fs.realpathSync(absolute);if(!target.startsWith(real+path.sep))throw Error('External symlink is not a project asset: '+relative);
  }
  return absolute;
 }
 const files=unique([...walk(resolved,'src'),...walk(resolved,'outputs'),...walk(resolved,'public/cloud-sync')].filter(file=>CODE.test(file)));
 return{root:resolved,local,files,read:file=>fs.readFileSync(local(file),'utf8')};
}
function urlFile(url){
 if(typeof url!=='string'||!url.startsWith('/')||url.startsWith('//'))throw Error('Expected a local root-relative URL');
 let decoded;try{decoded=decodeURIComponent(url.split(/[?#]/)[0]);}catch{throw Error('Invalid URL encoding: '+url);}
 if(decoded.includes('\\')||decoded.split('/').includes('..')||decoded.includes('\0'))throw Error('Unsafe asset URL: '+url);
 return 'public'+decoded;
}
function imports(text){
 const found=[];
 for(const match of text.matchAll(/\b(import|export)\s+(type\s+)?(?:[^;'"`]*?\s+from\s*)?['"]([^'"\n]+)['"]/g))found.push({specifier:match[3],typeOnly:!!match[2]});
 for(const match of text.matchAll(/\bimport\s*\(\s*(?:\/\* webpackIgnore: true \*\/\s*)?['"]([^'"\n]+)['"]\s*(?:\)|,)/g))found.push({specifier:match[1],typeOnly:false});
 return found;
}
function resolveImport(ctx,from,specifier){
 if(specifier.startsWith('/cloud-sync/'))return 'public'+specifier;
 if(specifier.startsWith('/island/')&&from.startsWith('public/cloud-sync/'))return ISLAND+specifier.slice('/island'.length);
 if(!specifier.startsWith('.')&&!specifier.startsWith('@/'))return null;
 const clean=specifier.split(/[?#]/)[0];
 const base=clean.startsWith('@/')?'src/'+clean.slice(2):path.posix.normalize(path.posix.join(path.posix.dirname(from),clean));
 const candidates=[base,...['.ts','.tsx','.mjs','.js','.json','.css','/index.ts','/index.tsx','/index.mjs','/index.js'].map(suffix=>base+suffix)];
 return candidates.find(file=>{try{return fs.existsSync(ctx.local(file))&&fs.statSync(ctx.local(file)).isFile();}catch{return false;}})||base;
}
function graph(ctx){
 const edges=[],roots=new Set(),texts=new Map();
 for(const file of ctx.files){
  const text=ctx.read(file);texts.set(file,text);
  if(/^src\/(?:app|pages)\//.test(file)&&/\.[jt]sx?$/.test(file)||file==='src/proxy.ts'||file===ISLAND+'/server.mjs')roots.add(file);
  if(/\.[cm]?[jt]sx?$/.test(file))for(const entry of imports(text)){
   const target=resolveImport(ctx,file,entry.specifier);if(target)edges.push({from:file,target,...entry});
  }
  if(file.endsWith('.html')){
   roots.add(file);
   for(const match of text.matchAll(/<script\b[^>]*\bsrc=['"]([^'"]+)['"]/gi)){
    if(/^(?:https?:|\/\/)/.test(match[1]))continue;
    roots.add(match[1].startsWith('/')?path.posix.join(ISLAND,match[1]):path.posix.normalize(path.posix.join(path.posix.dirname(file),match[1])));
   }
  }
 }
 const active=new Set(),queue=[...roots];
 for(let i=0;i<queue.length;i++){const file=queue[i];if(active.has(file))continue;active.add(file);for(const edge of edges)if(edge.from===file&&!edge.typeOnly)queue.push(edge.target);}
 return{edges,roots:[...roots],active,texts};
}
function assetTokens(text){
 const found=[];
 for(let start=text.indexOf('/assets/');start>=0;start=text.indexOf('/assets/',start+8)){
  let end=start,depth=0;
  for(;end<text.length;end++){
   if(text[end]==='$'&&text[end+1]==='{'){depth++;end++;continue;}
   if(depth){if(text[end]==='{')depth++;else if(text[end]==='}')depth--;continue;}
   if(/[\s'"`<>);,\]?#]/.test(text[end]))break;
  }
  const value=text.slice(start,end);if(value&&!value.startsWith('/assets/pokemon/'))found.push(value);
 }
 return unique(found);
}
function interpolate(pattern){
 let result=[''];
 for(let i=0;i<pattern.length;){
  if(pattern[i]==='$'&&pattern[i+1]==='{'){
   let j=i+2,depth=1;for(;j<pattern.length&&depth;j++){if(pattern[j]==='{')depth++;else if(pattern[j]==='}')depth--;}
   const expression=pattern.slice(i+2,j-1),choices=unique([...expression.matchAll(/[?:]\s*['"]([^'"]+)['"]/g)].map(match=>match[1]));
   result=result.flatMap(prefix=>(choices.length?choices:['*']).map(choice=>prefix+choice));i=j;
  }else{result=result.map(prefix=>prefix+pattern[i]);i++;}
 }
 return result;
}
function inferredFamilies(text){
 return unique(assetTokens(text).flatMap(token=>{
  if(token.includes('${'))return interpolate(token).filter(value=>ASSET.test(value)&&value.includes('*'));
  // Prefix constants support constructed URLs. A plain directory is bounded
  // to one level, never a recursive keep-all of unrelated original artwork.
  if(!path.posix.extname(token)&&/^\/assets\/[\w/-]+\/?$/.test(token)&&token!=='/assets/'&&!token.includes('/speech-'))return[token.replace(/\/$/,'')+'/*'];
  return[];
 }));
}
function glob(pattern){return new RegExp('^'+pattern.replace(/[.+?^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'[^/]*')+'$');}
function jsonMetadata(ctx,file){return JSON.parse(ctx.read(file));}

/** Explicit maintenance operation, not part of normal validation or CI.
 * Regenerate after a reviewed runtime asset/content change, review the JSON
 * diff, then run the validator and browser smoke checks before committing. */
export function buildRuntimeBaseline({root}){
 const ctx=context(root),current=graph(ctx),generators={},patterns=new Set();
 for(const[file,text]of current.texts){
  if(!current.active.has(file))continue;const families=inferredFamilies(text);
  if(families.length){generators[file]=hash(text);families.forEach(value=>patterns.add(value));}
 }
 const publicUrls=walk(ctx.root,'public/assets').map(file=>'/'+file.slice('public/'.length));
 const assets=new Set();for(const pattern of patterns){const match=glob(pattern);for(const url of publicUrls)if(match.test(url)&&ASSET.test(url)&&!url.includes('/sources-v2/')&&!url.endsWith('/original-atlas.png'))assets.add(url);}
 // Sample banks join a URL prefix with nested relative paths. Keep their
 // reviewed runtime-ready media, not source downloads or prototype models.
 const audioPrefix='/assets/room/cloudhaven-audio/';
 if([...current.texts].some(([file,text])=>current.active.has(file)&&text.includes(audioPrefix)))for(const url of publicUrls)if(url.startsWith(audioPrefix)&&/\.(wav|ogg|mp3|m4a|flac)$/.test(url)&&!url.includes('/sources-v2/'))assets.add(url);
 const expected={deliveryMappings:Object.keys(jsonMetadata(ctx,DELIVERY).assets||{}).length,tts:Object.fromEntries(TTS.map(file=>[file,Object.keys(jsonMetadata(ctx,file).entries||{}).length])),fontUrls:[...ctx.read(FONT_CSS).matchAll(/url\(/g)].length};
 return{version:1,maintenance:'Generated from current runtime code and metadata. Never regenerate automatically in CI. After intentional asset changes, use --write-baseline, review added/removed URLs, validate, and smoke-test before committing.',expected,patterns:[...patterns].sort(),generators,assets:[...assets].sort()};
}

/** No network, microphone, subprocess, application-module execution, external
 * artwork cache, environment-file read, or project write is performed. */
export function validateRuntimeAssets({root,baselinePath=DEFAULT_BASELINE,baseline}={}){
 const ctx=context(root||process.cwd()),current=graph(ctx),issues=[],warnings=[],required=new Map();
 const issue=(kind,details)=>issues.push({kind,...details});
 function needFile(file,reason){const reasons=required.get(file)||new Set();reasons.add(reason);required.set(file,reasons);}
 function needUrl(url,reason){try{needFile(urlFile(url),reason);}catch(error){issue('unsafe-url',{url,reason,message:error.message});}}
 const data=baseline??JSON.parse(fs.readFileSync(baselinePath,'utf8'));
 if(data.version!==1)issue('baseline-version',{message:'Unsupported runtime baseline; regenerate it with the current checker.'});
 for(const url of data.assets||[])needUrl(url,'computed-asset-baseline');
 for(const[file,expectedHash]of Object.entries(data.generators||{})){
  if(!current.texts.has(file)||hash(current.texts.get(file))!==expectedHash)issue('computed-metadata-changed',{file,message:'Review asset changes, explicitly regenerate the baseline, then rerun checks.'});
 }
 const baselinePatterns=new Set(data.patterns||[]);
 for(const[file,text]of current.texts){
  if(!current.active.has(file))continue;
  for(const pattern of inferredFamilies(text))if(!baselinePatterns.has(pattern))issue('unreviewed-computed-family',{file,pattern});
  for(const token of assetTokens(text))if(!token.includes('${')){
   if(ASSET.test(token))needUrl(token,'runtime-literal:'+file);
   else if(token.endsWith('.glb'))issue('prototype-model-reference',{file,url:token,message:'Prototype models are not part of this runtime asset inventory.'});
  }
  if(/\.[cm]?[jt]sx?$/.test(file))for(const match of text.matchAll(/\bimport\s*\(\s*([^)]*)\)/g)){
   // Browser-only game validation uses the already shipped same-origin module.
   // Keep this exact: arbitrary ignored imports and computed paths still fail.
   if(/^\/\* webpackIgnore: true \*\/\s*['"]\/island\/persistence\.mjs['"]\s*$/.test(match[1]))needFile(ISLAND+'/persistence.mjs','browser-game-validator:'+file);
   else if(/^\/\* webpackIgnore: true \*\/\s*['"]\/cloud-sync\/browser\.mjs['"]\s*$/.test(match[1]))needFile('public/cloud-sync/browser.mjs','browser-cloud-sync:'+file);
   else if(!/^['"][^'"\n]+['"]\s*(?:,|$)/.test(match[1]))issue('nonliteral-module-import',{file,expression:match[1].slice(0,160)});
  }
  if(file.endsWith('.html'))for(const match of text.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)=['"]([^'"]+)['"]/gi)){
   const url=match[1];
   if(!url.startsWith('/')){
    if(!/^(?:[a-z]+:|\/\/)/i.test(url)&&/\.(mjs|css)$/.test(url))needFile(path.posix.normalize(path.posix.join(path.posix.dirname(file),url)),'html-relative-resource:'+file);
    continue;
   }
   if(url.startsWith('/assets/')||url.startsWith('/fonts/')||url==='/jade-ui.css')needUrl(url,'html-resource:'+file);
   else if(/\.(mjs|css)$/.test(url))needFile(path.posix.join(ISLAND,url),'html-resource:'+file);
  }
  if(file.startsWith(ISLAND+'/')){
   for(const match of text.matchAll(/\.href\s*=\s*['"]\.\/([^'"]+\.css)['"]/g))needFile(ISLAND+'/'+match[1],'island-controller-stylesheet:'+file);
   for(const match of text.matchAll(/\.href\s*=\s*islandURL\(['"]\/?([^'"]+\.css)['"]\)/g))needFile(ISLAND+'/'+match[1],'island-controller-stylesheet:'+file);
  }
 }
 for(const edge of current.edges){
  const absolute=ctx.local(edge.target),exists=fs.existsSync(absolute)&&fs.statSync(absolute).isFile();
  if(!exists)(current.active.has(edge.from)&&!edge.typeOnly?issues:warnings).push({kind:current.active.has(edge.from)&&!edge.typeOnly?'missing-active-import':'inactive-or-type-only-import',...edge});
 }
 for(const rootFile of current.roots)needFile(rootFile,'runtime-entry');
 let deliveryCount=0,fontCount=0;const ttsCounts={};
 function readMetadata(file,callback){needFile(file,'runtime-metadata');try{callback(jsonMetadata(ctx,file));}catch(error){issue('metadata-unreadable',{file,message:error.message});}}
 readMetadata(DELIVERY,delivery=>{
  if(!delivery.assets||typeof delivery.assets!=='object'||Array.isArray(delivery.assets)){issue('delivery-schema',{file:DELIVERY});return;}
  deliveryCount=Object.keys(delivery.assets).length;
  for(const[url,row]of Object.entries(delivery.assets)){needUrl(url,'delivery-original-fallback');needUrl(row?.file,'delivery-variant');}
  if(deliveryCount!==data.expected?.deliveryMappings)issue('delivery-count-changed',{expected:data.expected?.deliveryMappings,actual:deliveryCount});
 });
 for(const file of TTS)readMetadata(file,manifest=>{
  if(!manifest.entries||typeof manifest.entries!=='object'||Array.isArray(manifest.entries)){issue('tts-schema',{file});return;}
  const entries=Object.values(manifest.entries),prefix='/'+file.slice('public/'.length).replace(/manifest\.json$/,'');ttsCounts[file]=entries.length;
  for(const clip of entries){
   if(typeof clip?.url!=='string'||!clip.url.startsWith(prefix)||!new RegExp('^'+prefix.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'[a-f0-9]{24}\\.wav$').test(clip.url)){issue('tts-clip-url',{file,url:clip?.url});continue;}
   needUrl(clip.url,'tts-manifest-clip:'+file);
  }
  if(entries.length!==data.expected?.tts?.[file])issue('tts-count-changed',{file,expected:data.expected?.tts?.[file],actual:entries.length});
 });
 needFile(FONT_CSS,'font-stylesheet');
 try{
  const fontCss=ctx.read(FONT_CSS);for(const match of fontCss.matchAll(/url\(\s*['"]?([^)'"\s]+)['"]?\s*\)/g)){
   fontCount++;const url=match[1];if(url.startsWith('/'))needUrl(url,'font-css-url');else if(/^(?:https?:|\/\/)/.test(url))issue('remote-font-url',{url});else needFile(path.posix.normalize(path.posix.join('public/fonts',decodeURIComponent(url))),'font-css-relative-url');
  }
  if(fontCount!==data.expected?.fontUrls)issue('font-count-changed',{expected:data.expected?.fontUrls,actual:fontCount});
 }catch(error){issue('font-css-unreadable',{message:error.message});}
 for(const[file,text]of current.texts)if(file.endsWith('.css')&&current.active.has(file))for(const match of text.matchAll(/url\(\s*['"]?([^)'"\s]+)['"]?\s*\)/g)){
  if(match[1].startsWith('/assets/')||match[1].startsWith('/fonts/'))needUrl(match[1],'css-url:'+file);
 }
 const missing=[],empty=[],external=[],checked=[];
 for(const[file,reasons]of required){
  try{
   const absolute=ctx.local(file);if(!fs.existsSync(absolute)||!fs.statSync(absolute).isFile()){missing.push({file,requiredBy:[...reasons]});continue;}
   const size=fs.statSync(absolute).size;if(size<=0)empty.push({file,requiredBy:[...reasons]});else checked.push({file,size});
  }catch(error){external.push({file,message:error.message});}
 }
 return{ok:issues.length===0&&missing.length===0&&empty.length===0&&external.length===0,externalAssetFallbackUsed:false,counts:{sourceFiles:ctx.files.length,activeFiles:current.active.size,imports:current.edges.length,requiredFiles:required.size,checkedFiles:checked.length,checkedBytes:checked.reduce((sum,row)=>sum+row.size,0),deliveryMappings:deliveryCount,fontUrls:fontCount,tts:ttsCounts},issues,missing,empty,external,warnings};
}

function usage(){console.log(`Offline runtime asset checks (Node built-ins only)
  node check-runtime-assets.mjs --root .
  node check-runtime-assets.mjs --root . --baseline ./runtime-assets.baseline.json
  node check-runtime-assets.mjs --root . --write-baseline ./runtime-assets.baseline.json

Normal validation is read-only and never uses an external artwork cache.
Explicit baseline maintenance: first add/review the intended runtime files,
regenerate, review the JSON diff, rerun checks and smoke-test before committing.
Never run --write-baseline automatically in CI; it records the reviewed asset
inventory, dynamic-generator hashes, delivery/TTS/font counts. Original PNG
fallbacks remain required even when optimized WebP variants exist.
`);}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const args=process.argv.slice(2),options={root:process.cwd()};let write;
  for(let i=0;i<args.length;i++){
   const arg=args[i];if(arg==='--help'||arg==='-h'){usage();process.exit(0);}
   if(!['--root','--baseline','--write-baseline'].includes(arg)||!args[i+1])throw Error('Unknown or incomplete option: '+arg);
   const value=args[++i];if(arg==='--root')options.root=value;else if(arg==='--baseline')options.baselinePath=value;else write=value;
  }
  if(write){fs.writeFileSync(write,JSON.stringify(buildRuntimeBaseline(options),null,2)+'\n');console.log('Baseline written. Review its diff and run validation before committing.');}
  else{const result=validateRuntimeAssets(options);console.log(JSON.stringify(result,null,2));if(!result.ok)process.exitCode=1;}
 }catch(error){console.error('Runtime validation failed: '+error.message);process.exitCode=1;}
}
