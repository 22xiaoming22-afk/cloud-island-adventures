import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import * as phrases from '../src/modules/PhraseAdventure/content.mjs';
const root=new URL('../',import.meta.url).pathname;
export function progressTestModules(){
 const cache=new Map();
 function load(file){
  if(cache.has(file))return cache.get(file).exports;
  const module={exports:{}};cache.set(file,module);
  const source=ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
  const require=specifier=>{
   if(specifier.endsWith('PhraseAdventure/content.mjs'))return phrases;
   let relative=specifier.startsWith('@/')?'src/'+specifier.slice(2):path.posix.normalize(path.posix.join(path.posix.dirname(file),specifier));
   if(!relative.startsWith('src/'))throw Error('Unexpected test import');
   if(!path.extname(relative))relative+='.ts';
   return load(relative);
  };
  vm.runInNewContext(source,{module,exports:module.exports,require,structuredClone,console},{filename:file});return module.exports;
 }
 return {room:load('src/modules/ServerProgress/roomCommands.ts'),projection:load('src/modules/ServerProgress/projection.ts'),catalog:load('src/modules/Room/catalog.ts')};
}
