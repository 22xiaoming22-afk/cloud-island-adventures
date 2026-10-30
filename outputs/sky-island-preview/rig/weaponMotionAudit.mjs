// Save-free QA. Import the production renderer; never duplicate its poses.
import {createAdventureRig,adventureEquipment} from './adventureRig.mjs';
import {HAND_EQUIPMENT} from './handEquipment.mjs';
import {rareArmorLoadout} from './rareGearUI.mjs';
import {adventureArtwork} from './decodedArtwork.mjs';
import {equipmentGesture} from './equipmentAction.mjs';
import {prepareRig} from './rigPreparation.mjs';
const weapons=[{id:'practice',name:'Practice Sword'},...HAND_EQUIPMENT,{id:'mist-flower-sword',name:'Flower Sword'},{id:'sky-seal-sword',name:'Star Sword'}];
const outfits=adventureEquipment.filter(i=>i.slot==='outfit'),views=['front','back','left','right'],$=id=>document.getElementById(id),canvas=document.querySelector('canvas'),c=canvas.getContext('2d');
const wardrobe=new URLSearchParams(location.search).get('wardrobe')==='1',samples=['practice','jade-training-axe','cloud-trident','cloud-folding-fan','star-wand','jade-flute','dragon-hand-drum','pearl-maraca','moon-lantern'],reviewWeapons=wardrobe?samples.map(id=>weapons.find(w=>w.id===id)):weapons,batch=wardrobe?9:5;
if(wardrobe){canvas.width=1350;canvas.height=800;canvas.setAttribute('aria-label','Nine gesture families across four directions');}
const warmButton=document.createElement('button');warmButton.textContent='Check first-use preparation';$('scan').after(warmButton);
for(const item of outfits)$('outfit').append(new Option(item.name,item.id));$('outfit').value='waterfall-jade-armor';
for(let page=0;page<Math.ceil(reviewWeapons.length/batch);page++)$('page').append(new Option(`${page+1} / ${Math.ceil(reviewWeapons.length/batch)}`,String(page)));
let rigs=Array.from({length:batch*4},()=>createAdventureRig()),play=false,start=0,scanning=false;
for(const id of ['outfit','page'])$(id).onchange=()=>{rigs=Array.from({length:batch*4},()=>createAdventureRig());start=performance.now();};
$('play').onclick=()=>{play=!play;start=performance.now();$('play').textContent=play?'Freeze':'Play transitions';};
function gear(outfit,weapon){return rareArmorLoadout({loadout:{outfit},weapon,rareGear:{owned:['waterfall-jade-armor','mist-flower-sword','sky-seal-sword'],armor:outfit==='waterfall-jade-armor'?outfit:null}});}
function draw(ms){
 if(!document.hidden&&!scanning){
  const time=(ms-start)/1000,cycle=time%2.8,moving=$('moving').checked&&(!play||cycle<2.35),phase=play?(cycle<.75||cycle>=1.45?0:1.45-cycle):Number($('pose').value),page=Number($('page').value),selected=reviewWeapons.slice(page*batch,page*batch+batch),records=[];
  c.clearRect(0,0,canvas.width,canvas.height);let ready=true;
  for(const [column,weapon]of selected.entries())for(const [row,facing]of views.entries()){
   const x=wardrobe?75+column*150:150+column*300,y=wardrobe?155+row*200:245+row*285;c.strokeStyle='#aac5ac';c.beginPath();c.moveTo(x-(wardrobe?60:90),y+1);c.lineTo(x+(wardrobe?60:90),y+1);c.stroke();
   rigs[column*4+row](c,{x,y},wardrobe?140:205,gear($('outfit').value,weapon.id),weapon.id,moving,facing==='left'?-1:1,time,phase,0,time*5,facing==='left'||facing==='right',{facing,running:false});
   ready&&=canvas.dataset.rigReady==='true';records.push({weapon:weapon.id,facing,gesture:equipmentGesture(weapon.id),authored:canvas.dataset.authoredCombat||'',outfitAction:canvas.dataset.outfitCombat||'',identity:canvas.dataset.characterIdentity,ready:canvas.dataset.rigReady});
   c.fillStyle='#244d43';c.font=(wardrobe?'10':'14')+'px Inter, Noto Sans TC, sans-serif';c.textAlign='center';c.fillText(weapon.name,x,y+(wardrobe?14:22));c.fillText(facing,x,y+(wardrobe?26:40));
  }
  canvas.dataset.ready=String(ready);canvas.dataset.records=JSON.stringify(records);canvas.dataset.phase=String(phase);canvas.dataset.moving=String(moving);
  $('status').textContent=`${ready?'Ready':'Loading'} · ${$('outfit').value} · ${selected.map(w=>w.id).join(', ')} · ${phase.toFixed(3)} · ${moving?'moving':'stopped'}`;
 }
 requestAnimationFrame(draw);
}requestAnimationFrame(draw);
warmButton.onclick=async()=>{
 scanning=true;warmButton.disabled=true;$('scan').disabled=true;const off=document.createElement('canvas');off.width=off.height=640;const brush=off.getContext('2d'),records=[],errors=[];
 try{
 for(const outfit of ['cloud-robes','waterfall-jade-armor'])for(const weapon of weapons){
  const rig=createAdventureRig(),loadout=gear(outfit,weapon.id),prepared=await prepareRig(rig,loadout,weapon.id);let maxCpu=0,draws=0;
  if(!prepared.ready)errors.push({outfit,weapon:weapon.id,kind:'preparation'});
  for(const facing of views)for(const moving of [false,true])for(const [frame,attack]of [0,.65,.511,.378,.15,0].entries()){
   await new Promise(requestAnimationFrame);const at=performance.now();brush.clearRect(0,0,640,640);rig(brush,{x:320,y:580},140,loadout,weapon.id,moving,facing==='left'?-1:1,frame/60,attack,0,frame/12,facing==='left'||facing==='right',{facing,running:false});maxCpu=Math.max(maxCpu,performance.now()-at);draws++;if(off.dataset.rigReady!=='true')errors.push({outfit,weapon:weapon.id,facing,frame,kind:'late-artwork'});
  }
  records.push({outfit,weapon:weapon.id,prepared,draws,maxCpuMs:+maxCpu.toFixed(2)});$('report').textContent=`First-use ${records.length}/90 · ${errors.length} errors`;await new Promise(r=>setTimeout(r,0));
 }
 $('report').dataset.warmReport=JSON.stringify({records,errors,preparationOwner:'exact prepared renderer atomically installed by island equipment changes',scope:'Actual 44-pose equipment preparation followed by 48 first-use draws on that same installed rig at native animation callbacks. CPU draw timings only, not full-scene FPS, a device benchmark or subjective animation acceptance.'});$('report').dataset.warmComplete='true';
 }catch(error){$('report').textContent='Stopped: '+error;}
 scanning=false;warmButton.disabled=false;$('scan').disabled=false;
};
$('scan').onclick=async()=>{
 scanning=true;$('scan').disabled=true;const off=document.createElement('canvas');off.width=off.height=640;off.dataset.rigAudit='true';const brush=off.getContext('2d'),rig=createAdventureRig({auditReadbacks:true}),errors=[],records=[],started=performance.now();let poses=0;
 try{
 for(const outfit of outfits)for(const weapon of weapons){
  const loadout=gear(outfit.id,weapon.id);let maxDraw=0;
  for(const facing of views)for(const moving of [false,true])for(const phase of [0,.65,.511,.378,.15]){
   let ready=false;const deadline=performance.now()+20000;
   do{brush.clearRect(0,0,640,640);const at=performance.now();rig(brush,{x:320,y:570},190,loadout,weapon.id,moving,facing==='left'?-1:1,poses*.02,phase,0,1,facing==='left'||facing==='right',{facing,running:false});maxDraw=Math.max(maxDraw,performance.now()-at);ready=off.dataset.rigReady==='true';if(!ready)await new Promise(r=>setTimeout(r,40));}while(!ready&&performance.now()<deadline);
   const key=[outfit.id,weapon.id,facing,moving,phase].join('|');if(!ready)errors.push({kind:'load',key});if(off.dataset.rigClipped==='true')errors.push({kind:'clipped',key});if(ready&&off.dataset.characterIdentity!=='canonical')errors.push({kind:'identity',key});if(ready&&weapon.id.endsWith('-sword')&&['mist-flower-sword','sky-seal-sword'].includes(weapon.id)&&off.dataset.rigHandAsset!==weapon.id)errors.push({kind:'quest-item',key});
   poses++;
  }
  records.push({outfit:outfit.id,weapon:weapon.id,maxDrawMs:+maxDraw.toFixed(2)});$('report').textContent=`${records.length} / ${outfits.length*weapons.length} sets · ${poses} poses · ${errors.length} errors`;
  $('report').dataset.progress=JSON.stringify({sets:records.length,total:outfits.length*weapons.length,poses,errors:errors.length});await new Promise(r=>setTimeout(r,0));
 }
 $('report').dataset.report=JSON.stringify({weapons:weapons.map(w=>w.id),outfits:outfits.map(o=>o.id),poses,errors,records,seconds:+((performance.now()-started)/1000).toFixed(1),cache:adventureArtwork.stats(),scope:'All outfit/weapon pairs, four directions, standing/moving, five key states. Structural readiness, clipping and canonical identity only; not a subjective naturalness certificate.'});$('report').dataset.complete='true';
 }catch(error){$('report').dataset.failure=String(error);$('report').textContent='Stopped: '+error;}
 scanning=false;$('scan').disabled=false;
};
