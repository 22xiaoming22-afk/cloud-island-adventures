import {appURL} from './siteRuntime.mjs';
import {REALMS,REALM_GEAR,normalizeRareGear} from './realmState.mjs';
import {actionPose,jointPoint,HAND_ANCHORS,POSE_CENTERS,walkingFrame} from './adventureMotion.mjs';
export function rareGrip(p,size,id,facing,clock,attack,moving=false,walk=0,hurt=0,idleSide=false,realFace=null,rearHand=null){const side=facing==='front'?false:idleSide||moving,pose=actionPose(clock,moving,attack,hurt,id,side);if(rearHand&&facing==='back')return{x:p.x+(rearHand.x-POSE_CENTERS[0])*size/560,y:p.y+(rearHand.y-512)*size/560,mirror:1,angle:-.48+pose.bladeRotation};if(moving&&!pose.active&&!pose.hurt)pose.frame=walkingFrame(walk);if(!moving&&!pose.active&&!pose.hurt&&idleSide)pose.frame=2;if(facing==='front'&&!pose.active&&!pose.hurt)pose.frame=0;const hand=jointPoint(HAND_ANCHORS[pose.frame],pose),face=realFace??(facing==='left'?-1:1),mirror=pose.frame>=2||pose.active?-face:1;return{x:p.x+(hand.x-POSE_CENTERS[pose.frame])*mirror*size/560,y:p.y+(hand.y-(pose.frame>=3?493:512))*size/560,mirror,angle:(facing==='front'?-.27:-.46)+pose.bladeRotation};}
const swordFrames={'mist-flower-sword':{x:325,w:245},'sky-seal-sword':{x:750,w:305}};
const swordActionArtwork={'mist-flower-sword':'silver-blade','sky-seal-sword':'gold-blade'};
let wornSwords;
function wornSword(){if(!wornSwords){wornSwords=new Image();wornSwords.src='/assets/cultivation/realm-swords-worn-v2.png';}return wornSwords;}
const armorViews={
 'waterfall-jade-armor':'/assets/cultivation/realm-waterward-worn-v2.png',
};
const wornImages=new Map();
function wornArt(id){if(!armorViews[id])return null;if(!wornImages.has(id)){const im=new Image();im.src=armorViews[id];wornImages.set(id,im);}return wornImages.get(id);}
export function hasWaterwardArmor(state){return normalizeRareGear(state?.rareGear).armor==='waterfall-jade-armor';}
export function rareArmorLoadout(state){const loadout={...(state.loadout||{}),heroGender:state.backpack?.heroGender==='girl'?'girl':'boy'},gear=normalizeRareGear(state?.rareGear);if(loadout.heroGender==='girl'&&!loadout.outfit)loadout.outfit='cloud-robes';if(gear.armor==='waterfall-jade-armor'){loadout.bodyAtlas='/assets/cultivation/waterward-armor-hero-storyboard-v2.png';loadout.bodyMotion='/assets/cultivation/waterward-armor-motion-v3.png';loadout.bodyHandAnchors=[{x:177,y:338},{x:276,y:349},{x:119,y:350},{x:149,y:293},{x:346,y:291},{x:133,y:308}];if(gear.owned.includes(state.weapon))loadout.actionArtwork=swordActionArtwork[state.weapon];}const frame=swordFrames[state?.weapon];if(frame&&gear.owned.includes(state.weapon))loadout.handAsset={id:state.weapon,image:'/assets/cultivation/realm-swords-worn-v2.png',crop:[frame.x,0,frame.w,1182],grip:[.5,.72],height:465,angle:-.27,frontAngle:-.27,sideAngle:-.46};return loadout;}
export function rareArmorFrame(facing){return facing==='back'?2:facing==='left'||facing==='right'?1:0;}
// The three paintings are separated by unequal transparent gutters. Dividing
// the atlas into thirds cuts off the front/back shoulders and leaks fragments
// from both of them into the profile view.
export const RARE_ARMOR_REGIONS=[
 {x:41,y:80,w:775,h:552},
 {x:904,y:68,w:413,h:571},
 {x:1378,y:84,w:770,h:562},
];
export function rareArmorFit(size,facing='front',clock=0,moving=false,attack=0,hurt=0,weapon='practice'){
 const side=facing==='left'||facing==='right',pose=actionPose(clock,moving,attack,hurt,weapon,side);
 const shiftX=pose.lean*size/560+(side?size*.012:0),shiftY=pose.crouch*size/560+(moving?Math.sin(clock*12)*size*.003:0);
 const frame=rareArmorFrame(facing),region=RARE_ARMOR_REGIONS[frame],height=size*.38;
 return{frame,region,width:height*region.w/region.h,height,top:-size*.62,shiftX,shiftY,mirror:facing==='left'};
}
export function drawRareArmor(c,p,size,armor,facing='front',clock=0,moving=false,attack=0,hurt=0,weapon='practice'){
 const im=wornArt(armor);if(!im?.naturalWidth||!im.naturalHeight)return false;
 const fit=rareArmorFit(size,facing,clock,moving,attack,hurt,weapon);
 c.save();c.translate(p.x+fit.shiftX,p.y+fit.shiftY);if(fit.mirror)c.scale(-1,1);
 // Tailor the plate to the shoulders and waist. The old uncropped rectangle
 // painted over the hands and looked like a loose sticker during attacks.
 const shoulder=size*(facing==='front'?.27:.25),waist=size*(facing==='front'?.175:.15);
 c.beginPath();c.moveTo(-shoulder,-size*.66);c.lineTo(shoulder,-size*.66);c.lineTo(shoulder,-size*.49);c.lineTo(waist,-size*.2);c.lineTo(-waist,-size*.2);c.lineTo(-shoulder,-size*.49);c.closePath();c.clip();
 const {x,y,w,h}=fit.region;c.drawImage(im,x,y,w,h,-fit.width/2,fit.top,fit.width,fit.height);
 c.restore();return true;
}
export function drawRareEquipment(c,p,size,s,facing='front',clock=0,attack=0,moving=false,walk=0,hurt=0,idleSide=false,realFace=null,rearHand=null,spriteWorn=false,handIntegrated=false){
 const q=normalizeRareGear(s.rareGear),armor=q.armor;if(armor&&!spriteWorn)drawRareArmor(c,p,size,armor,facing,clock,moving,attack,hurt,s.weapon||'practice');
 const g=REALM_GEAR.find(g=>g.id===s.weapon&&g.type==='weapon');if(!g||!q.owned.includes(g.id)||handIntegrated)return;const im=wornSword(),frame=swordFrames[g.id];if(!im.naturalWidth||!frame)return;const grip=rareGrip(p,size,s.weapon,facing,clock,attack,moving,walk,hurt,idleSide,realFace,rearHand),h=size*.83,w=h*frame.w/im.naturalHeight;
 c.save();c.translate(grip.x,grip.y);c.scale(grip.mirror,1);c.rotate(grip.angle);c.drawImage(im,frame.x,0,frame.w,im.naturalHeight,-w*.5,-h*.82,w,h);c.restore();
}
export function drawFlyingSword(c,p,size,heading){
 const im=wornSword(),frame=swordFrames['sky-seal-sword'];if(!im.naturalWidth)return;
 const h=size*1.5,w=h*frame.w/im.naturalHeight;
 c.save();c.translate(p.x,p.y+size*.01);c.rotate(heading+Math.PI/2);
 // Rigid mount rotation about the rider's feet, not about the tip or hilt.
 c.drawImage(im,frame.x,0,frame.w,im.naturalHeight,-w/2,-h/2,w,h);c.restore();
}
export function mountRareGear({getState,onEquip,online=false}){
 const sidebar=document.querySelector('aside');
 const card=document.createElement('section');
 card.className='save-panel backpack-panel realm-rewards';
 card.innerHTML='<h3>🎁 Special finds</h3><p>Gear you can find while exploring.</p><div class="realm-gear-list"></div>';
 sidebar.prepend(card);
 const list=card.querySelector('.realm-gear-list');
 if(online){
  const room=document.createElement('section');
  room.className='save-panel backpack-panel cloudhaven-room-gear';
  room.innerHTML='<h3>🎒 My Room gear</h3><p>Open My Room to see your other equipment and change what you wear.</p>';
  const link=document.createElement('a');
  link.href=appURL('/room');
  link.className='room-gear-link';
  link.textContent='Go to My Room';
  room.append(link);
  sidebar.prepend(room);
 }
 const stats=document.createElement('details');
 stats.className='save-panel parent-gear-stats';
 const statsTitle=document.createElement('summary');
 statsTitle.textContent='Special gear numbers · For parents';
 stats.append(statsTitle);
 for(const g of REALM_GEAR){
  const row=document.createElement('p');
  row.textContent=g.name+': '+g.description;
  stats.append(row);
 }
 sidebar.append(stats);
 let last='';
 return function update(){
  const s=getState();
  s.rareGear=normalizeRareGear(s.rareGear);
  const {owned,armor}=s.rareGear;
  const key=JSON.stringify([owned,armor,s.weapon]);
  if(key===last)return;
  last=key;
  list.replaceChildren();
  for(const g of REALM_GEAR){
   const found=owned.includes(g.id),isArmor=g.type==='armor';
   const item=document.createElement('article');
   item.className='realm-gear-card';
   const im=document.createElement('img');
   im.loading='lazy';
   im.decoding='async';
   im.src=g.image;
   im.alt='';
   im.width=80;
   im.height=100;
   const info=document.createElement('div'),name=document.createElement('strong');
   const desc=document.createElement('p'),button=document.createElement('button');
   name.textContent=g.name;
   desc.textContent=found?(isArmor?'🛡️ Helps keep you safe.':'⚔️ Helps you hit harder.'):'Find it in '+(REALMS.find(r=>r.id===g.source)?.name||'a new place')+'.';
   const equipped=isArmor?armor===g.id:s.weapon===g.id;
   button.type='button';
   button.textContent=!found?'Not found':equipped?(isArmor?'Take off':'✓ Using'):isArmor?'Wear':'Use';
   button.disabled=!found||equipped&&!isArmor;
   button.dataset.realmGear=g.id;
   button.dataset.wear=String(!equipped);
   button.onclick=()=>onEquip(g.id);
   info.append(name,desc,button);
   item.append(im,info);
   list.append(item);
  }
 };
}
