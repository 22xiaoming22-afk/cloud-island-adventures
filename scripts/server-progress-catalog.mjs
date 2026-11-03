import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import {PHRASE_LESSONS} from '../src/modules/PhraseAdventure/content.mjs';
const root=new URL('../src/modules/Room/',import.meta.url).pathname;
const cache=new Map();
function load(name){
 const filename=path.resolve(root,name)+'.ts';
 if(!filename.startsWith(root))throw Error('Catalog import escaped Room');
 if(cache.has(filename))return cache.get(filename);
 const module={exports:{}};cache.set(filename,module.exports);
 const source=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(source,{module,exports:module.exports,require:name=>{if(!name.startsWith('./'))throw Error('Unexpected catalog dependency');return load(name.slice(2));}},{filename});
 return module.exports;
}
export function authorityCatalog(){
 const catalog=load('catalog'),floor=load('floorSpots');
 const items=[['avatar',catalog.ROOM_AVATARS],['accessory',catalog.ROOM_ACCESSORIES],['background',catalog.ROOM_BACKGROUNDS],['decoration',catalog.ROOM_DECORATIONS]].flatMap(([kind,rows])=>rows.map(item=>({kind,id:item.id,cost:item.cost,attachment:item.slot||null,floor:kind!=='decoration'||floor.canUseFloorSpot(item.id),purchasable:item.id!=='waterfall-jade-armor'})));
 const questions=PHRASE_LESSONS.flatMap(lesson=>{let previous=null;return lesson.phrases.flatMap(phrase=>phrase.questions.map(row=>{const question={id:row.id,answer:row.answer,choices:row.choices.map(c=>c.id),previous};previous=row.id;return question;}));});
 return{items,questions};
}
export function authorityCatalogSQL(){
 const {items,questions}=authorityCatalog();const q=value=>value===null?'null':"'"+String(value).replaceAll("'","''")+"'";
 return '-- Authored catalog seed; regenerate via authorityCatalogSQL and review before release.\n'+
 'insert into private.online_catalog(kind,item_id,cost,attachment,floor_allowed,purchasable) values\n'+items.map(r=>`(${q(r.kind)},${q(r.id)},${r.cost},${q(r.attachment)},${r.floor},${r.purchasable})`).join(',\n')+';\n'+
 'insert into private.online_questions(question_id,answer_id,choices,previous_id) values\n'+questions.map(r=>`(${q(r.id)},${q(r.answer)},${q(JSON.stringify(r.choices))}::jsonb,${q(r.previous)})`).join(',\n')+';\n';
}
