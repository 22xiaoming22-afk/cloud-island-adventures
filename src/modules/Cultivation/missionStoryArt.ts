import beginner from './storyArtPalaceBeginner.generated.json';
import advanced from './storyArtPalaceAdvanced.generated.json';
import island from './storyArtIsland.generated.json';

export type StoryCharacter={name:string;image:string};
export type StoryAnchor={x:number;y:number;width:number};
export type MissionStoryArt={sceneId:string;image:string;alt:string;caption:string;characterOverlay?:StoryCharacter&{anchor:StoryAnchor};presentation?:'scene'|'portrait'};
type PaintedPhase={image:string;alt:string;caption:string;provenance?:string};
export type StoryArtEntry={sceneId:string;image:string;alt:string;caption:string;character:StoryCharacter;turns:Record<string,'problem'|'resolved-portrait'|PaintedPhase>;provenance:string;dynamicCharacter?:boolean;characterAnchor?:StoryAnchor;openingByLevel?:Record<string,PaintedPhase>};
type StoryArgs={sceneId?:string;turnId?:string;character?:StoryCharacter;level?:number};
const own=<T,>(record:Record<string,T>,key:string|undefined)=>key&&Object.hasOwn(record,key)?record[key]:undefined;
const validCharacter=(value:StoryCharacter|undefined)=>value&&/^\/assets\/cultivation\/[a-zA-Z0-9/_-]+\.(png|webp)$/.test(value.image)&&value.name.trim()?value:undefined;

export const CLOUD_FOX_DRY_SPRING:MissionStoryArt={
 sceneId:'cultivation-cloud-fox-water',image:'/assets/cultivation/mission-scenes/cloud-fox-dry-spring-v1.webp',
 alt:'Cloud Fox looks thirsty beside a dry mountain spring. Its rocky pool is empty and the earth is cracked.',caption:'The spring is dry. I am thirsty.',
};
const cloudEntry:StoryArtEntry={...CLOUD_FOX_DRY_SPRING,character:{name:'Cloud Fox',image:'/assets/cultivation/cloud-fox.png'},provenance:'docs/cloud-fox-dry-spring-artwork-v1.json',turns:{
 'cultivation-cloud-fox-ask-level-1':'problem','cultivation-cloud-fox-ask-level-2':'problem','cultivation-cloud-fox-offer-level-3':'problem',
 'cultivation-cloud-fox-ask':'problem','cultivation-cloud-fox-offer':'problem','cultivation-cloud-fox-explain':{
  image:'/assets/cultivation/mission-scenes/turn-v2/cloud-fox-spring-restored.webp',
  alt:'The rocky spring now contains clear water and a small flowing cascade. Cloud Fox remains beside it with its original white-blue coat and jade pendant; the dry cracked basin is replaced by the restored pool.',
  caption:'The spring shines again. Cloud Fox feels better.',provenance:'docs/mission-turn-refinement-v2/art/cloud-fox-spring-restored.json',
 },
}};
// Only finished local assets are registered. Exact turn IDs, not keywords or
// array positions, select each painted state. Unknown states never borrow art.
export const STORY_ART_ENTRIES:StoryArtEntry[]=[cloudEntry,...beginner.entries,...advanced.entries,...island.entries] as StoryArtEntry[];
const entries:Record<string,StoryArtEntry>={};
const turns:Record<string,{entry:StoryArtEntry;state:StoryArtEntry['turns'][string]}>={};
for(const entry of STORY_ART_ENTRIES){
 if(Object.hasOwn(entries,entry.sceneId))throw Error('Duplicate story scene: '+entry.sceneId);
 entries[entry.sceneId]=entry;
 for(const [id,state] of Object.entries(entry.turns)){
  if(Object.hasOwn(turns,id))throw Error('Duplicate story turn: '+id);
  turns[id]={entry,state};
 }
}
export const MISSION_STORY_ART:Record<string,MissionStoryArt>=Object.fromEntries(STORY_ART_ENTRIES.map(e=>[e.sceneId,{sceneId:e.sceneId,image:e.image,alt:e.alt,caption:e.caption}]));
export const STORY_ART_TURNS:Record<string,string>=Object.fromEntries(Object.entries(turns).filter(([,r])=>r.state!=='resolved-portrait').map(([id,r])=>[id,r.entry.sceneId]));
function find({sceneId,turnId}:StoryArgs){
 if(turnId){const result=own(turns,turnId);return result&&(!sceneId||sceneId===result.entry.sceneId)?result:null;}
 const entry=own(entries,sceneId);return entry?{entry,state:'problem' as const}:null;
}
export function hasMissionStoryArt(sceneId:string){return Object.hasOwn(entries,sceneId);}
export function missionStoryArt(args:StoryArgs):MissionStoryArt|null{
 const result=find(args);if(!result||result.state==='resolved-portrait')return null;
 const {entry,state}=result,paint=typeof state==='object'?state:(!args.turnId&&args.level&&entry.openingByLevel?own(entry.openingByLevel,String(args.level)):undefined)||entry;
 const character=entry.dynamicCharacter?(validCharacter(args.character)||validCharacter(entry.character)):undefined;
 return{sceneId:entry.sceneId,image:paint.image,alt:paint.alt,caption:paint.caption,presentation:'scene',...(character?{characterOverlay:{...character,anchor:entry.characterAnchor||{x:.64,y:.8,width:.38}}}:{})};
}
export function missionStoryAfterArt(args:StoryArgs):MissionStoryArt|null{
 const result=find(args);if(!result||result.state!=='resolved-portrait')return null;
 const {entry}=result,character=(entry.dynamicCharacter&&validCharacter(args.character))||entry.character;
 return{sceneId:entry.sceneId,image:character.image,alt:entry.sceneId===CLOUD_FOX_DRY_SPRING.sceneId?'Cloud Fox looks comfortable after receiving help. The mountain spring is no longer shown dry.':character.name+' after this part of the story. The earlier problem is not shown as the current state.',caption:entry.sceneId===CLOUD_FOX_DRY_SPRING.sceneId?'The spring shines again.':character.name,presentation:'portrait'};
}
