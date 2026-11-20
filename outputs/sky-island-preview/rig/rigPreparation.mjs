// Pre-render actual first-use grips and directional composites before releasing
// controls. No microphone, storage or additional renderer implementation.
import {warmSharedWeaponWalk} from './sharedWeaponWalk.mjs';
import {warmStarSwordSide} from './starSwordSide.mjs';
export async function prepareRig(rig,loadout,weapon,cancelled=()=>false,stage='all'){
 warmSharedWeaponWalk(loadout,weapon);
 warmStarSwordSide(loadout,weapon);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=640;const c=canvas.getContext('2d');
 const started=performance.now();let count=0;
 const poses=[...[0,1,2,3].map(walk=>({phase:0,walk,moving:true})),...[.65,.511,.378,.15].map(phase=>({phase,walk:1,moving:true})),{phase:0,walk:0,moving:false},{phase:0,walk:0,moving:false,airborne:true},{phase:0,walk:0,moving:false,hurt:1.85}];
 for(const facing of ['front','back','right','left'])for(const {phase,walk,moving,airborne=false,hurt=0} of poses){
  const entryPose=facing==='front'&&!airborne&&!hurt&&((!moving&&phase===0)||(moving&&walk===0&&phase===0)||phase===.65);
  if(stage==='entry'&&!entryPose||stage==='remaining'&&entryPose)continue;
  let ready=false;
  do{
   if(cancelled())return{ready:false,cancelled:true};
   c.clearRect(0,0,640,640);rig(c,{x:320,y:580},140,loadout,weapon,moving,facing==='left'?-1:1,count*.04,phase,hurt,walk,facing==='left'||facing==='right',{facing,running:false,airborne,stableBody:!airborne&&!hurt});
   ready=canvas.dataset.rigReady==='true'&&canvas.dataset.sharedWeaponWalkPending!=='true'&&canvas.dataset.sharedWeaponIdlePending!=='true'&&canvas.dataset.sharedSwordAttackPending!=='true';
   if(!ready)await new Promise(resolve=>setTimeout(resolve,24));
  }while(!ready&&performance.now()-started<20000);
  if(!ready)return{ready:false,cancelled:false};
  // Resolve deferred canvas uploads while the loading overlay is still up.
  // Never read pixels in the live draw loop; optional contexts can omit this.
  try{c.getImageData?.(320,320,1,1);}catch{/* Decoded local art can still draw. */}
  count++;await new Promise(resolve=>stage==='remaining'&&typeof requestIdleCallback==='function'?requestIdleCallback(resolve,{timeout:160}):setTimeout(resolve,0));
 }
 return{ready:true,poses:count,milliseconds:+(performance.now()-started).toFixed(1)};
}
