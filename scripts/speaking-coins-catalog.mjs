import {existsSync,readFileSync} from 'node:fs';
import {dirname,extname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';

const root=fileURLToPath(new URL('../',import.meta.url));
const sourceRoot=resolve(root,'src');
const dataRoots=['Cultivation','Speaking','UI'].map(name=>resolve(sourceRoot,'modules',name)+sep);
const compiled=new Map();
// Local development does not start Next just to read authored quest data.
// All module roots and imports are server-controlled; URLs/forms never load code.
function authored(file){
 const key=resolve(file);
 if(!dataRoots.some(dir=>key.startsWith(dir))||!['.ts','.json'].includes(extname(key)))throw Error('Unexpected authored module');
 if(compiled.has(key))return compiled.get(key).exports;
 const source=readFileSync(key,'utf8'),record={exports:{}};
 if(key.endsWith('.json')){record.exports=JSON.parse(source);compiled.set(key,record);return record.exports;}
 compiled.set(key,record);
 try{
  const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
  new Function('require','module','exports',js)(name=>{
   if(!name.startsWith('@/')&&!name.startsWith('.'))throw Error('Unexpected external authored dependency');
   const base=name.startsWith('@/')?resolve(sourceRoot,name.slice(2)):resolve(dirname(key),name);
   return authored(extname(base)?base:base+'.ts');
  },record,record.exports);
  return record.exports;
 }catch(error){compiled.delete(key);throw error;}
}
const cultivation=name=>authored(resolve(sourceRoot,'modules/Cultivation',name+'.ts'));
export const realCoinMission=authored(resolve(sourceRoot,'modules/Speaking/coinMissionCatalog.ts')).coinMission;
const notes=JSON.parse(readFileSync(resolve(sourceRoot,'modules/Cultivation/questionReview.generated.json'),'utf8'));
const manifest=JSON.parse(readFileSync(resolve(root,'public/assets/cultivation/speech-mini-v1/manifest.json'),'utf8'));
const noteMap=new Map(notes.scenes.map(scene=>[scene.world+':'+scene.id,scene]));
const norm=t=>t.toLowerCase().replace(/[^a-z0-9 ]/g,'').replace(/\s+/g,' ').trim();
const clipByText=new Map();
for(const clip of Object.values(manifest.entries)){
 if(!/^\/assets\/cultivation\/speech-mini-v1\/[a-f0-9]{24}\.wav$/.test(clip.url))continue;
 const file=resolve(root,'public'+clip.url);
 if(existsSync(file))clipByText.set(norm(clip.text),file);
}
const fallback='/assets/cultivation/cloud-fox.png';
const publicImage=url=>{
 if(typeof url!=='string'||!/^\/assets\/(?:[a-z0-9-]+\/)+[a-z0-9-]+\.(?:png|webp|jpg|jpeg)$/i.test(url))return publicImage(fallback);
 const file=resolve(root,'public'+url);
 if(existsSync(file))return file;
 if(url===fallback)throw Error('Missing local portrait');
 return publicImage(fallback);
};
const localAliases=new Map([
 ['cultivation-cloud-fox-water',['cloud-fox-level-4','幫雲狐找水']],
 ['cultivation-g1-everyday-snack',['berry-hamster-level-4','幫莓果倉鼠準備點心']],
]);
export const areaLabels={palace:'Sky Palace',island:'空島',cave:'洞穴',guided:'新手引導'};
export function buildSpeakingCoinCatalog(){
 const {CULTIVATION_QUESTS}=cultivation('cultivationContent');
 const {palaceQuestsForLevel}=cultivation('leveledContent');
 const {CAVES,leveledCaveQuest}=cultivation('caveContent');
 const {HELP_PLACES,leveledHelpQuest}=cultivation('companionHelp');
 const {ISLAND_TASKS}=cultivation('islandTaskContent');
 const {BUDDY_REQUESTS}=cultivation('buddyRequestContent');
 const {GUIDED_LESSONS,GUIDED_FRIEND}=cultivation('guidedAdventure');
 const {helpFriend}=cultivation('companionHelpVoice');
 const {SPEAKING_LEVELS}=authored(resolve(sourceRoot,'modules/Speaking/speakingLevels.ts'));
 const missions=new Map(),artwork=new Map(),audioFiles=new Map();
 function add(world,sceneKey,level,quest,title,art,friend){
  const alias=world==='palace'&&level===4?localAliases.get(sceneKey):null;
  const id=alias?.[0]??`${world}-${sceneKey}-level-${level===2.5?'2a':level}`;
  if(!/^[a-z0-9][a-z0-9-]{0,127}$/.test(id)||missions.has(id)||!quest||quest.turns.length<1||quest.turns.length>20)
   throw Error('Invalid mission catalog entry: '+id);
  const turns=quest.turns.map((t,index)=>{
   if(!t.id||!t.prompt||!t.goal||!t.hints[1])throw Error('Invalid authored turn: '+id);
   const clip=clipByText.get(norm(t.prompt)),audio=clip?'/audio/'+id+'/'+index:'';
   if(clip)audioFiles.set(audio,clip);
   return {id:t.id,prompt:t.prompt,goal:t.goal,model:t.hints[1],audio};
  });
  const artURL='/art/'+id;
  artwork.set(artURL,publicImage(art||fallback));
  missions.set(id,{id,sceneKey,world,level,title:alias?.[1]??title,friend,opening:quest.speakingOpening??quest.opening,turns,art:artURL});
 }
 for(const {level} of SPEAKING_LEVELS){
  for(const quest of palaceQuestsForLevel(CULTIVATION_QUESTS,level))
   add('palace',quest.id,level,quest,quest.title,quest.beastImage,quest.beastName);
  for(const p of [...HELP_PLACES,...ISLAND_TASKS,...BUDDY_REQUESTS]){
   const src=noteMap.get('island:'+p.id);
   const recordedFriend=src?.entry?.startsWith('/labs/companion-help?')?new URL(src.entry,'http://127.0.0.1').searchParams.get('friend'):null;
   const friend=helpFriend(p.id,recordedFriend,undefined,true)||helpFriend(p.id,GUIDED_FRIEND.id,undefined,true);
   add('island',p.id,level,leveledHelpQuest(p.id,level),p.name,friend?.image,friend?.name??'');
  }
  for(const c of CAVES.filter(c=>!('dungeon' in c))){
   const quest=leveledCaveQuest(level,c.id);
   add('cave',c.id,level,quest,quest.title,c.spirit.trappedImage||c.spirit.image,c.spirit.name);
  }
  for(const g of GUIDED_LESSONS)
   add('guided',g.id,level,leveledHelpQuest(g.id,level),g.name,GUIDED_FRIEND.image,GUIDED_FRIEND.name);
 }
 return {missions,artwork,audioFiles,levels:SPEAKING_LEVELS};
}
