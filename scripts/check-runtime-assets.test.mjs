import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {buildRuntimeBaseline,validateRuntimeAssets} from './check-runtime-assets.mjs';

const ISLAND='outputs/sky-island-preview';
const EN='public/assets/cultivation/speech-mini-v1';
const ZH='public/assets/cultivation/speech-zh-TW-v1';
const CLIP='0123456789abcdef01234567.wav';
function fixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'runtime-asset-test-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const put=(file,text='fixture')=>{fs.mkdirSync(path.dirname(path.join(root,file)),{recursive:true});fs.writeFileSync(path.join(root,file),text);};
 put('src/app/page.tsx',"import data from '../data.json'; const id='two'; const image=`/assets/items/${id}.png`; export default function Page(){throw new Error('Validator must never execute application code');}\n");
 put('src/data.json',JSON.stringify({image:'/assets/literal/小屋.png'}));
 put(ISLAND+'/index.html','<link href="/style.css"><link href="/fonts/game-fonts.css"><script type="module" src="/rig/bootstrap.mjs"></script>');
 put(ISLAND+'/server.mjs',"import './routes.mjs';\n");put(ISLAND+'/routes.mjs','export const route=true;');
 put(ISLAND+'/rig/bootstrap.mjs',"import '../game.mjs';\n");
 put(ISLAND+'/game.mjs',"import './live.mjs'; const link={}; link.href='./cave.css';\n");put(ISLAND+'/live.mjs','export const alive=true;');
 put(ISLAND+'/style.css',"body{background:url('/assets/literal/%E5%B0%8F%E5%B1%8B.png')}");put(ISLAND+'/cave.css','body{color:white}');
 put(ISLAND+'/artwork-delivery.json',JSON.stringify({assets:{'/assets/original.png':{file:'/assets/optimized.webp'}}}));
 put('public/assets/original.png');put('public/assets/optimized.webp');put('public/assets/literal/小屋.png');
 put('public/assets/items/one.png');put('public/assets/items/two.png');
 put('public/assets/room/models/prototype.glb','not a runtime asset');
 for(const dir of [EN,ZH]){put(dir+'/'+CLIP,'audio');put(dir+'/manifest.json',JSON.stringify({entries:{hello:{text:'Hello',url:'/'+dir.slice(7)+'/'+CLIP,seconds:1}}}));}
 put('public/fonts/game-fonts.css',"@font-face{src:url('/fonts/%E5%AD%97%E5%9E%8B.woff2')}");put('public/fonts/字型.woff2','font');
 const baseline=buildRuntimeBaseline({root});
 return{root,put,baseline,check:()=>validateRuntimeAssets({root,baseline}),remove:file=>fs.unlinkSync(path.join(root,file))};
}

test('complete local project passes without executing app code or adding old GLB',t=>{
 const f=fixture(t),result=f.check();assert.equal(result.ok,true,JSON.stringify(result));
 assert.equal(result.externalAssetFallbackUsed,false);assert.equal(result.counts.deliveryMappings,1);assert.equal(result.counts.fontUrls,1);
 assert.ok(f.baseline.assets.includes('/assets/items/two.png'));assert.ok(f.baseline.assets.every(url=>!url.endsWith('.glb')));
 assert.ok(!JSON.stringify(f.baseline).includes(f.root),'baseline carries no machine path');
});
test('local-only review pages cannot become runtime roots or require their draft artwork',t=>{
 const f=fixture(t);
 f.put(ISLAND+'/equipment-redraw-review.html','<script src="./rig/equipmentRedrawReview.mjs"></script>');
 f.put(ISLAND+'/rig/equipmentRedrawReview.mjs',"import './local-qa-module.mjs';const art='/assets/room/avatars/local-draft.png';");
 f.put(ISLAND+'/weapon-action-review.html','<img src="/assets/room/avatars/local-draft.png">');
 assert.equal(f.check().ok,true);
 assert.deepEqual(buildRuntimeBaseline({root:f.root}),f.baseline);
});
test('missing computed member is caught even when other files still match its family',t=>{
 const f=fixture(t);f.remove('public/assets/items/two.png');const result=f.check();assert.equal(result.ok,false);
 assert.ok(result.missing.some(row=>row.file==='public/assets/items/two.png'&&row.requiredBy.includes('computed-asset-baseline')));
});
test('changed generator metadata or a new family requires an explicit reviewed baseline refresh',t=>{
 const f=fixture(t);f.put('src/app/page.tsx',"const image=`/assets/new-family/${'new'}.png`; export default function Page(){}\n");
 const result=f.check();assert.equal(result.ok,false);assert.ok(result.issues.some(row=>row.kind==='computed-metadata-changed'));
 assert.ok(result.issues.some(row=>row.kind==='unreviewed-computed-family'));
});
test('an active prototype model reference is reported, never silently added to the baseline',t=>{
 const f=fixture(t);f.put(ISLAND+'/live.mjs',"export const image='/assets/room/models/prototype.glb';\n");
 const result=f.check();assert.equal(result.ok,false);assert.ok(result.issues.some(row=>row.kind==='prototype-model-reference'));
});
test('delivery requires both original fallback and optimized variant',t=>{
 for(const file of ['public/assets/original.png','public/assets/optimized.webp']){
  const f=fixture(t);f.remove(file);const result=f.check();assert.equal(result.ok,false);assert.ok(result.missing.some(row=>row.file===file));
 }
});
test('all TTS hash-named clips must exist and retain nonempty bytes',t=>{
 const f=fixture(t);f.remove(EN+'/'+CLIP);f.put(ZH+'/'+CLIP,'');const result=f.check();
 assert.equal(result.ok,false);assert.ok(result.missing.some(row=>row.file===EN+'/'+CLIP));assert.ok(result.empty.some(row=>row.file===ZH+'/'+CLIP));
});
test('a malformed TTS hash URL or unexpected manifest truncation is rejected',t=>{
 const f=fixture(t);f.put(EN+'/manifest.json',JSON.stringify({entries:{hello:{url:'/assets/cultivation/speech-mini-v1/not-a-hash.wav'}}}));
 f.put(ZH+'/manifest.json',JSON.stringify({entries:{}}));const result=f.check();
 assert.equal(result.ok,false);assert.ok(result.issues.some(row=>row.kind==='tts-clip-url'));assert.ok(result.issues.some(row=>row.kind==='tts-count-changed'));
});
test('Chinese and percent-encoded paths resolve without changing their characters',t=>{
 const f=fixture(t);assert.equal(f.check().ok,true);f.remove('public/fonts/字型.woff2');f.remove('public/assets/literal/小屋.png');
 const result=f.check();assert.ok(result.missing.some(row=>row.file==='public/fonts/字型.woff2'));assert.ok(result.missing.some(row=>row.file==='public/assets/literal/小屋.png'));
});
test('active relative and dynamic imports fail, inactive legacy imports are explicit warnings',t=>{
 const f=fixture(t);f.put(ISLAND+'/rig/archive.mjs',"import './missing-old.mjs';\n");let result=f.check();
 assert.equal(result.ok,true);assert.ok(result.warnings.some(row=>row.kind==='inactive-or-type-only-import'&&row.target.endsWith('missing-old.mjs')));
 f.remove(ISLAND+'/live.mjs');result=f.check();assert.equal(result.ok,false);assert.ok(result.issues.some(row=>row.kind==='missing-active-import'&&row.target===ISLAND+'/live.mjs'));
 f.put(ISLAND+'/live.mjs',"export async function load(){return import('./missing-now.mjs');}\n");result=f.check();assert.equal(result.ok,false);assert.ok(result.issues.some(row=>row.target===ISLAND+'/missing-now.mjs'));
});
test('nonliteral imports are not silently treated as a complete graph',t=>{
 const f=fixture(t);f.put(ISLAND+'/live.mjs','export async function load(name){return import(name);}\n');
 const result=f.check();assert.equal(result.ok,false);assert.ok(result.issues.some(row=>row.kind==='nonliteral-module-import'));
});
test('ignored browser validator must be an exact shipped path, not a computed or remote module',t=>{
 const f=fixture(t);f.put(ISLAND+'/live.mjs',"export const validate=()=>import(/* webpackIgnore: true */ '/island/persistence.mjs');");
 let result=f.check();assert.equal(result.ok,false);assert.ok(result.missing.some(row=>row.file===ISLAND+'/persistence.mjs'));
 f.put(ISLAND+'/persistence.mjs','export const validateSaveSnapshot=()=>{};');assert.equal(f.check().ok,true);
 for(const target of ['path',"'https://elsewhere.example/persistence.mjs'","'/island/unknown.mjs'"]){f.put(ISLAND+'/live.mjs',`export const validate=()=>import(/* webpackIgnore: true */ ${target});`);result=f.check();assert.equal(result.ok,false);assert.ok(result.issues.some(row=>row.kind==='nonliteral-module-import'));}
});
test('controller CSS, font CSS references and literal assets are checked independently',t=>{
 const f=fixture(t);f.remove(ISLAND+'/cave.css');f.remove('public/assets/literal/小屋.png');const result=f.check();
 assert.equal(result.ok,false);assert.ok(result.missing.some(row=>row.file===ISLAND+'/cave.css'));assert.ok(result.missing.some(row=>row.file==='public/assets/literal/小屋.png'));
});
test('browser cloud sync and its public module dependencies are checked as active code',t=>{
 const f=fixture(t);f.put(ISLAND+'/live.mjs',"export const start=()=>import(/* webpackIgnore: true */ '/cloud-sync/browser.mjs');");
 let result=f.check();assert.equal(result.ok,false);assert.ok(result.missing.some(row=>row.file==='public/cloud-sync/browser.mjs'));
 f.put('public/cloud-sync/browser.mjs',"import './engine.mjs'; export const start=()=>{};");
 result=f.check();assert.equal(result.ok,false);assert.ok(result.issues.some(row=>row.kind==='missing-active-import'&&row.target==='public/cloud-sync/engine.mjs'));
 f.put('public/cloud-sync/engine.mjs','export const sync=()=>{};');assert.equal(f.check().ok,true);
});
test('external artwork env cannot conceal a missing local file',t=>{
 const f=fixture(t),old=process.env.CLOUDHAVEN_ASSET_ROOT;
 try{process.env.CLOUDHAVEN_ASSET_ROOT=os.tmpdir();f.remove('public/assets/original.png');const result=f.check();assert.equal(result.ok,false);assert.equal(result.externalAssetFallbackUsed,false);}
 finally{if(old===undefined)delete process.env.CLOUDHAVEN_ASSET_ROOT;else process.env.CLOUDHAVEN_ASSET_ROOT=old;}
});
test('same-origin relative HTML styles and URL-helper controller CSS are still checked',t=>{
 const f=fixture(t);
 f.put(ISLAND+'/index.html','<link href="./style.css"><script type="module" src="./rig/bootstrap.mjs"></script>');
 f.put(ISLAND+'/game.mjs',"import './live.mjs'; const link={}; link.href=islandURL('/cave.css');\n");
 assert.equal(f.check().ok,true);
 f.remove(ISLAND+'/style.css');f.remove(ISLAND+'/cave.css');
 const result=f.check();assert.equal(result.ok,false);
 assert.ok(result.missing.some(row=>row.file===ISLAND+'/style.css'));
 assert.ok(result.missing.some(row=>row.file===ISLAND+'/cave.css'));
});
test('external symlinks and traversal URLs are rejected rather than used as fallbacks',t=>{
 const f=fixture(t);f.baseline.assets.push('/assets/../outside.png');let result=f.check();assert.equal(result.ok,false);assert.ok(result.issues.some(row=>row.kind==='unsafe-url'));
 if(process.platform==='win32')return;
 const outside=fs.mkdtempSync(path.join(os.tmpdir(),'runtime-external-test-'));t.after(()=>fs.rmSync(outside,{recursive:true,force:true}));fs.writeFileSync(path.join(outside,'original.png'),'outside');
 f.remove('public/assets/original.png');fs.symlinkSync(path.join(outside,'original.png'),path.join(f.root,'public/assets/original.png'));
 result=f.check();assert.equal(result.ok,false);assert.ok(result.external.some(row=>row.file==='public/assets/original.png'));
});
