import {SNOW_ART,SNOW_CREATURES} from '../cave/snowIsland.mjs';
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
