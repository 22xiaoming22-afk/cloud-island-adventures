import {adventureEquipment,createAdventureRig} from './adventureRig.mjs';
import {HAND_EQUIPMENT} from './handEquipment.mjs';
import {equipmentPairs} from './equipmentCoverage.mjs';
import {adventureArtwork} from './decodedArtwork.mjs';
import {rareArmorLoadout} from './rareGearUI.mjs';
const views=['front','back','left','right'],outfits=adventureEquipment.filter(i=>i.slot==='outfit').map(i=>i.id),weapons=['practice',...HAND_EQUIPMENT.map(i=>i.id),'mist-flower-sword','sky-seal-sword'];
const groups={outfit:outfits,weapon:weapons,...Object.fromEntries(['head','back','aura','shoes'].map(slot=>[slot,['',...adventureEquipment.filter(i=>i.slot===slot).map(i=>i.id)]]))};
const status=document.querySelector('#coverage-status'),button=document.querySelector('#coverage-scan');
export const equipmentCoverageGroups=groups;
const yieldFrame=()=>new Promise(resolve=>setTimeout(resolve,0));
button.onclick=async()=>{
 button.disabled=true;delete status.dataset.complete;document.documentElement.dataset.coverageRunning='true';
 const canvas=document.createElement('canvas');canvas.width=canvas.height=640;canvas.dataset.rigAudit='true';
 const c=canvas.getContext('2d'),rig=createAdventureRig({auditReadbacks:true}),errors=[],started=performance.now();let poses=0,cases=0,maxDraw=0;
 async function check(item,facing,moving,phase,airborne=false){
  const weapon=item.weapon,gear=Object.fromEntries(Object.entries(item).filter(([slot])=>slot!=='weapon'));
  const loadout=rareArmorLoadout({loadout:gear,weapon,rareGear:{owned:['mist-flower-sword','sky-seal-sword','waterfall-jade-armor'],armor:item.outfit==='waterfall-jade-armor'?'waterfall-jade-armor':null}});
  const deadline=performance.now()+20000;let ready=false;
  do{c.clearRect(0,0,640,640);const at=performance.now();rig(c,{x:320,y:580},170,loadout,weapon,moving,facing==='left'?-1:1,poses*.04,phase,0,poses%4,facing==='left'||facing==='right',{facing,running:false,airborne});maxDraw=Math.max(maxDraw,performance.now()-at);ready=canvas.dataset.rigReady==='true';if(!ready)await new Promise(resolve=>setTimeout(resolve,30));}while(!ready&&performance.now()<deadline);
  const key=[item.outfit,weapon,item.head,item.back,item.aura,item.shoes,facing,moving,phase,airborne].join('|');
  if(!ready)errors.push({kind:'load',key});if(canvas.dataset.rigClipped==='true')errors.push({kind:'clipped',key});
  if((weapon==='mist-flower-sword'||weapon==='sky-seal-sword')&&ready&&canvas.dataset.rigHandAsset!==weapon)errors.push({kind:'quest-hand',key});
  poses++;if(poses%12===0)await yieldFrame();
 }
 const describe=label=>{status.textContent=`${label} · ${cases} sets · ${poses} poses · ${errors.length} errors`;status.dataset.progress=JSON.stringify({label,cases,poses,errors:errors.length});};
 try{
  // Every outfit/weapon pair, all headings, walk → windup → contact → release.
  for(const outfit of outfits)for(const weapon of weapons){for(const facing of views)for(const phase of [0,.65,.378,.15])await check({outfit,weapon},facing,true,phase);cases++;describe('Outfits × weapons');}
  const pairs=equipmentPairs(groups);
  for(const [index,item]of pairs.entries()){
   for(const facing of views)await check(item,facing,true,.378);
   // Each accessory pair is also checked with a non-attacking ground or flight
   // pose. Flight must not retain a planted attack body.
   await check(item,views[index%4],true,0,index%2===0);cases++;describe('Accessory pair coverage');
  }
  const report={kind:'desktop-equipment-coverage',groups:Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v.length])),outfitWeaponPairs:outfits.length*weapons.length,accessoryPairRows:pairs.length,cases,poses,errors,seconds:+((performance.now()-started)/1000).toFixed(1),maxDrawMs:+maxDraw.toFixed(1),cache:adventureArtwork.stats(),scope:'Every outfit/weapon pair at four headings and four phases; every cross-slot accessory pair in a strength-two 53×53 covering array. Not the full Cartesian product and not subjective visual certification.'};
  status.dataset.report=JSON.stringify(report);status.dataset.complete='true';status.textContent=`Complete · ${cases} sets · ${poses} poses · ${errors.length} errors`;
 }catch(error){status.dataset.report=JSON.stringify({error:String(error),cases,poses,errors});status.textContent='Stopped: '+error.message;}
 document.documentElement.dataset.coverageRunning='false';button.disabled=false;
};
