import {SNOW_ART,SNOW_BUILDINGS,SNOW_CREATURES,newSnowHallRun} from '../cave/snowIsland.mjs';
import {SNOW_WALK_ART} from './snowMotion.mjs';
import {SNOW_LAKE_ART} from './snowLake.mjs';

// One inventory for loading, installation and HTTP acceptance. A successful
// source build alone cannot prove the running local copy contains these files.
export const SNOW_REQUIRED_ART=Object.freeze({
 lake:SNOW_LAKE_ART,
 ...Object.fromEntries(Object.entries(SNOW_WALK_ART).map(([id,url])=>[id+'-walk',url])),
 cliff:`${SNOW_ART}/cliff-ice-v1.png`,
 'ground-soft':`${SNOW_ART}/ground-soft-v3.png`,
 'hall-ground':`${SNOW_ART}/hall-stone-v2.png`,
 buildings:`${SNOW_ART}/buildings-v2.png`,
 ...Object.fromEntries(SNOW_CREATURES.map(d=>[d.id,`${SNOW_ART}/${d.id}-v1.png`])),
 ...Object.fromEntries(['pine','camp','portal','ground','rock'].map(id=>[id,`${SNOW_ART}/${id}-v1.png`])),
});

export const SNOW_ICE_GATE=SNOW_BUILDINGS.find(building=>building.name==='Ice Gate');
export const snowDeliveryImages=Object.freeze(Object.fromEntries(Object.values(SNOW_REQUIRED_ART).map(url=>[
 url,'/assets/island-entry-v1/'+url.slice('/assets/'.length).replaceAll('/','--').replace(/\.png$/,'.webp'),
])));
const shared=['cliff','rock','buildings'];
const regular=SNOW_CREATURES.filter(d=>!('boss' in d)).map(d=>d.id);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const bossArt=e=>[e.kind,e.kind+'-walk'];
let hallEntry=null;
// Keep normal enemies visible and targetable during optional gait downloads.
// Only nearby full animations, not the opposite map, gate entry.
export function snowEntryArtwork(run){
 const hall=run.layout.id==='snow-hall';
 return [...new Set([...shared,...(hall?['hall-ground']:['ground-soft','camp','pine','lake']),...regular,
  ...run.enemies.filter(e=>e.hp>0&&distance(run.hero,e)<=21).flatMap(e=>e.boss?bossArt(e):[e.kind+'-walk']),
  ...(!hall&&distance(run.hero,SNOW_ICE_GATE)<=11?['portal']:[]),
 ])];
}
export function snowApproachArtwork(run){
 const ids=new Set();
 for(const e of run.enemies)if(e.hp>0&&distance(run.hero,e)<=(e.boss?34:26)){
  for(const id of e.boss?bossArt(e):[e.kind+'-walk'])ids.add(id);
 }
 if(run.layout.id!=='snow-hall'&&distance(run.hero,SNOW_ICE_GATE)<=22){
  hallEntry??=snowEntryArtwork(newSnowHallRun(5));
  for(const id of hallEntry)ids.add(id);
  ids.add('portal');
 }
 return [...ids];
}

export async function loadConnectedSnowArtwork(run,load,timeoutMs=20000){
 let timer;
 try{
  const stills=snowEntryArtwork(run).filter(id=>!id.endsWith('-walk'));
  return await Promise.race([
   Promise.all(stills.map(id=>load(id))).then(images=>images.every(Boolean),()=>false),
   new Promise(resolve=>{timer=setTimeout(()=>resolve(false),timeoutMs);}),
  ]);
 }finally{clearTimeout(timer);}
}

export async function prepareSnowVisit({loadArt,prepareBody,cancelled=()=>false}){
 try{
  const loaded=await loadArt();
  if(cancelled())return{ready:false,loaded:!!loaded,cancelled:true,reason:'cancelled'};
  if(!loaded)return{ready:false,loaded:false,reason:'artwork'};
  const body=await prepareBody();
  if(cancelled()||body.cancelled)return{ready:false,loaded:true,cancelled:true,reason:'cancelled'};
  return{...body,loaded:true,...(!body.ready?{reason:'rig'}:{})};
 }catch{return{ready:false,loaded:false,reason:'preparation'};}
}
