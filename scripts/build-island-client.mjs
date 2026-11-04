// Compile the same guarded entry and its module singletons once. No credentials,
// player data, browser sessions, or third-party URLs are used by this build.
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {readFile,writeFile} from 'node:fs/promises';
const root=fileURLToPath(new URL('../',import.meta.url));
const {webpack,LimitChunkCountPlugin}=createRequire(import.meta.url)('next/dist/compiled/webpack/webpack');
const island=path.join(root,'outputs/sky-island-preview');
const compiler=webpack({mode:'production',context:root,target:['web','es2020'],
 entry:path.join(island,'rig/gameBootstrap.mjs'),devtool:false,cache:false,
 resolve:{alias:{'/cloud-sync':path.join(root,'public/cloud-sync'),'/island':island}},
 output:{path:path.join(root,'public/island-client'),filename:'engine.js',asyncChunks:false},
 optimization:{splitChunks:false,runtimeChunk:false,minimize:false},
 plugins:[new LimitChunkCountPlugin({maxChunks:1})]});
try{
 const stats=await new Promise((yes,no)=>compiler.run((error,s)=>error?no(error):yes(s)));
 if(stats.hasErrors())throw Error(stats.toString({all:false,errors:true}));
 const files=Object.keys(stats.compilation.assets);
 if(files.length!==1||files[0]!=='engine.js')throw Error('Unexpected island build output: '+files.join(', '));
 const target=path.join(root,'public/island-client/engine.js');
 const {minify}=createRequire(import.meta.url)('next/dist/compiled/terser');
 const {code}=await minify(await readFile(target,'utf8'),{compress:false,mangle:true,keep_fnames:true,keep_classnames:true,format:{comments:'some'}});
 if(!code)throw Error('Missing island output');await writeFile(target,code);
 console.log('Built single island engine:',Buffer.byteLength(code),'bytes');
}finally{await new Promise((yes,no)=>compiler.close(e=>e?no(e):yes()));}
