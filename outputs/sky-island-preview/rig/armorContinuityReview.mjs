import {createAdventureRig} from './adventureRig.mjs';
import {prepareRig} from './rigPreparation.mjs';
import {rareArmorLoadout} from './rareGearUI.mjs';

// Explicit QA only: compare pixels through one renderer's actual cache state.
// No save, microphone, network API, or game-state access.
export async function checkArmorContinuity(report){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=400;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});let checks=0;
 const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
 for(const weapon of ['cloud-trident','jade-training-axe','mist-flower-sword','sky-seal-sword','practice','jade-flute']){
  const rig=createAdventureRig(),loadout=rareArmorLoadout({loadout:{outfit:'cloud-robes'},weapon,rareGear:{owned:['waterfall-jade-armor','mist-flower-sword','sky-seal-sword'],armor:'waterfall-jade-armor'}});
  const ready=await prepareRig(rig,loadout,weapon);if(!ready.ready)throw Error('Artwork unavailable: '+weapon);
  for(const facing of ['front','right','back','left'])for(const moving of [false,true]){
   const draw=(attack,hurt=0)=>{ctx.clearRect(0,0,400,400);rig(ctx,{x:200,y:350},160,loadout,weapon,moving,facing==='left'?-1:1,1,attack,hurt,1,facing==='left'||facing==='right',{facing});return ctx.getImageData(0,0,400,400).data;};
   const stand=draw(0);
   if(!stand.some((v,i)=>i%4===3&&v>180))throw Error('Empty initial body');
   for(const attack of [.65,.364,.119]){
    const strike=draw(attack),hit=draw(attack,2);
    if(!same(strike,hit))throw Error(`${weapon} ${facing}: impact changed costume or size`);
    if(!same(stand,draw(0)))throw Error(`${weapon} ${facing}: recovery changed or lost body`);
    checks+=2;
   }
  }
  report(`${checks} pixel checks passed`);
 }
 return checks;
}
