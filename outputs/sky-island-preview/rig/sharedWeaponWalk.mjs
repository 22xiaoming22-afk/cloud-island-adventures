import {isActiveGear} from './archivedGear.mjs';
import {HAND_EQUIPMENT,WOODEN_SWORD_PALM,WOODEN_SIDE_GUARD,adventureSheathedSwordPose,drawSheathedSword} from './handEquipment.mjs';
import {weaponPresentation,weaponRenderHeight} from './weaponPresentation.mjs';
import {starSwordWalkCel,starSwordWalkFrame,starSwordWalkProfile} from './starSwordWalk.mjs';
import {frontToolPalms,rearRightPalms,sideToolPalms,sharedIdleRegistrations,sharedWalkRegistrations} from './sharedWalkRegistrations.mjs';
import {depthCarryEdge} from './starSwordSide.mjs';
import {paintDepthSwordFingers,starSwordDepthAngle} from './starSwordDepth.mjs';

const shared = {
 sword:['practice','wooden-spirit-sword','bamboo-sheath-sword','mist-flower-sword','sky-seal-sword'],
 sheathed:['moon-practice-sword'],
 short:['lotus-ladle','moon-magnifier','ribbon-gym-baton','moon-tambourine','pearl-maraca','lotus-rattle','crystal-tuning-fork','pearl-hand-bell','feather-whisk','cloud-pinwheel'],
 pole:['bamboo-butterfly-net','jade-compass-staff','cloud-rake','silk-lantern-pole','amber-bell-staff','lotus-wand'],
 fan:['cloud-folding-fan'],
 lantern:['moon-lantern'],
 flute:['jade-flute'],
 paddle:['cloud-wood-paddle'],
};
const families=new Map(Object.entries(shared).flatMap(([type,ids])=>ids.map(id=>[id,type])));
const items=new Map(HAND_EQUIPMENT.map(item=>[item.id,item]));
const dirs=['back','left','right','front'];
const water='/assets/cultivation/waterward-armor-hero-storyboard-v2.png';
const swords='/assets/cultivation/realm-swords-worn-v2.png';
const rareItems={
 'sky-seal-sword':{image:swords,crop:[750,0,305,1182],grip:[141/305,832/1182],tip:[141/305,12/1182],height:465},
 'mist-flower-sword':{image:swords,crop:[325,0,245,1182],grip:[119/245,862/1182],tip:[119/245,12/1182],height:465}
};
const localSwordFits={
 // The attachment belongs in the centre of the wrapped handle, below the
 // guard. The transparent sprite's diagonal origin is not its contact point.
 'wooden-spirit-sword':{grip:WOODEN_SWORD_PALM,tip:[.908,.012],height:280},
 'bamboo-sheath-sword':{grip:[.5,.84],tip:[.527,.015],height:265},
};
const polePitch={'bamboo-butterfly-net':.73,'jade-compass-staff':.52,'cloud-rake':.54,'silk-lantern-pole':.58,'amber-bell-staff':.53,'lotus-wand':.55};
// Profile carries in radians from upright. Heads of bells, poles and flags
// stay up; the open fan presents its face and the paddle clears the feet.
const toolSidePitch={
 'cloud-folding-fan':.66,'lotus-ladle':.44,'bamboo-butterfly-net':.38,
 'cloud-wood-paddle':.82,'jade-compass-staff':.17,'ribbon-gym-baton':.52,
 'moon-tambourine':.20,'cloud-rake':.29,'silk-lantern-pole':.12,
 'pearl-maraca':.34,'lotus-rattle':.28,'jade-flute':.66,
 'crystal-tuning-fork':.28,'pearl-hand-bell':.10,'feather-whisk':.46,
 'cloud-pinwheel':.33,'amber-bell-staff':.16,
};
// Some profile paintings plant the holding hand behind the face. Carry a
// broad top lower across the body on those sheets so it clears the cheek.
const trailingToolPitch={'bamboo-butterfly-net':1.12,'cloud-wood-paddle':1.29,
 'jade-compass-staff':.91,'cloud-rake':1.06,'silk-lantern-pole':1.00,'amber-bell-staff':.94};
const isWoodenCarry=id=>id==='practice'||id==='wooden-spirit-sword';
// These two side sheets expose both fists. Register the same anatomical arm
// that lifts the blade in the authored strike rather than the other fist.
const woodenStrikeHand={
 'cloud-robes:boy:right':{stand:[140,291],walk:[[182,270],[174,269],[169,272],[179,277]]},
 'cloud-robes:girl:left':{stand:[112,291],walk:[[132,246],[135,253],[129,244],[132,251]]},
};

// Fist landmarks start at the authored hand registration. Small per-view
// corrections are in the drawing's own pixels, not a shift of the arm.
export function woodenPalm(loadout,facing,idle,gx,gy,frame=0){
 const armor=outfitOf(loadout)==='water-armor',girl=loadout.heroGender==='girl';
 const contact=woodenStrikeHand[outfitOf(loadout)+':'+(girl?'girl':'boy')+':'+facing];
 if(contact)return idle?contact.stand:contact.walk[frame];
 if(idle&&armor&&girl&&facing==='back')return [gx+10,gy+4];
 if(armor)return [gx+1,gy+2];
 if(facing==='right'||facing==='front')return [gx+2,gy+3];
 return [gx,gy+2];
}

export function sharedWalkFamily(id){return isActiveGear(id)?families.get(id):undefined;}
function outfitOf(loadout){
 if(loadout.back||loadout.shoes)return undefined;
 if(loadout.bodyAtlas===water||!loadout.bodyAtlas&&loadout.outfit==='waterfall-jade-armor')return 'water-armor';
 if(!loadout.bodyAtlas&&(loadout.outfit==='cloud-robes'||!loadout.outfit&&loadout.heroGender!=='girl'))return 'cloud-robes';
}
export function sharedWalkProfile(loadout,facing){
 const outfit=outfitOf(loadout),gender=loadout.heroGender==='girl'?'girl':'boy';
 if(!outfit||!dirs.includes(facing))return undefined;
 const old=starSwordWalkProfile(outfit,gender,facing);
 if(old)return {...old,dimensions:facing==='back'?[1254,1254]:[1536,1024],cel:frame=>starSwordWalkCel(facing,frame),original:true};
 const key=outfit+':'+gender+':'+facing,asset=sharedWalkRegistrations[key];
 if(!asset)return undefined;
 const [width,height]=asset.dimensions,front=facing==='front',cols=front?2:4;
 return {...asset,cel:frame=>{
  const col=front?frame%2:frame,row=front?Math.floor(frame/2):Number(facing==='right');
  const x=Math.round(col*width/cols),y=Math.round(row*height/2);
  return[x,y,Math.round((col+1)*width/cols)-x,Math.round((row+1)*height/2)-y];
 }};
}

const cache=new Map();
const decoding=new WeakSet();
function sprite(url){
 if(!cache.has(url)){
  const image=new Image();image.decoding='async';image.src=url;cache.set(url,image);
  if(typeof image.decode==='function'){
   // Intrinsic dimensions can arrive while Chrome still draws no pixels.
   if(typeof image.complete==='boolean')decoding.add(image);
   // Keep a failed URL pending; don't re-request it on every animation tick.
   void image.decode().then(()=>decoding.delete(image),()=>{});
  }
 }
 return cache.get(url);
}
function handItem(loadout,id){
 if(rareItems[id])return loadout.handAsset?.id===id&&loadout.handAsset.image===swords?rareItems[id]:undefined;
 const itemId=id==='practice'?'wooden-spirit-sword':id;
 const item=items.get(itemId),swordFit=localSwordFits[itemId];
 return swordFit?{...item,...swordFit}:item;
}
export function sharedWeaponIdleProfile(loadout,id,facing){
 const outfit=outfitOf(loadout),gender=loadout.heroGender==='girl'?'girl':'boy';
 if(!outfit||!sharedWalkFamily(id))return undefined;
 return sharedIdleRegistrations[outfit+':'+gender+':'+facing];
}
export function warmSharedWeaponWalk(loadout,id){
 if(typeof Image!=='function'||!sharedWalkFamily(id)||!outfitOf(loadout))return;
 const item=handItem(loadout,id);if(item)sprite(item.image);
 if(item&&depthCarryEdge(id))sprite(depthCarryEdge(id).image);
 for(const facing of dirs){
  const profile=sharedWalkProfile(loadout,facing);
  if(profile)sprite(profile.image);
  const idle=sharedWeaponIdleProfile(loadout,id,facing);
  if(idle)sprite(idle.image);
 }
}

export function walkingPlacement(id,facing,profile){
 const family=sharedWalkFamily(id),outward=facing==='front'||facing==='right'?1:-1;
 if(!family)return undefined;
 if(family==='sheathed')return{family,inFront:facing==='back'};
 const side=facing==='left'||facing==='right';
 // In profile the painted wrist can sit toward the back, not toward the
 // direction of travel. Keep one sign for the whole cycle to avoid popping.
 const outer=side?Math.sign(profile.frames.reduce((sum,[x,,grip])=>sum+grip-x,0))||outward:outward;
 // Both side sword cels show the registered fist in the foreground.
 // Draw the hilt over the torso and put those original fingers back over it.
 let inFront=facing==='front'||facing==='left',angle=outward*.45,flip=false;
 if(family==='sword'){
  // The fist owns the pivot, not the direction. In profile even a trailing
  // fist carries the blade forwards, slightly raised, through every step.
  angle=side?outward*WOODEN_SIDE_GUARD:isWoodenCarry(id)?outward*.48:starSwordDepthAngle(facing,0);
  if(side||isWoodenCarry(id))inFront=true;
 }else if(family==='pole')angle=outer*polePitch[id];
 else if(family==='short'){angle=outer*.78;inFront=facing!=='back';}
 else if(family==='fan'){angle=outer*.88;inFront=facing!=='back';}
 else if(family==='paddle')angle=outer*(side?1.38:1.18);
 else if(family==='flute'){angle=outer*.21;inFront=facing!=='back';}
 else if(family==='lantern'){angle=0;flip=outer>0;inFront=facing!=='back';}
 if(side&&Object.hasOwn(toolSidePitch,id)){
  const trailing=profile.frames.reduce((n,[,,gx,,hx])=>n+outward*(gx-hx),0)<0;
  angle=outward*((trailing&&trailingToolPitch[id])||toolSidePitch[id]);inFront=true;
  // The banner extends to one side of its pole. Keep the cloth in front
  // of the character in both profiles, without moving the grip on the shaft.
  flip=id==='silk-lantern-pole'&&facing==='left';
 }
 if(facing==='front'&&family!=='sword'){angle=-angle;if(id==='silk-lantern-pole')flip=true;}
 return{family,inFront,angle,flip};
}

// Each frame draws one non-deformed full figure. Only the weapon overlay
// rotates. Near-side overlays leave the original fist pixels in front.
export function drawSharedWeaponWalk(ctx,point,size,loadout,id,walk,facing,wear){
 return drawRegisteredWeaponPose(ctx,point,size,loadout,id,facing,sharedWalkProfile(loadout,facing),starSwordWalkFrame(walk),wear,false);
}
export function drawSharedWeaponIdle(ctx,point,size,loadout,id,facing,wear){
 return drawRegisteredWeaponPose(ctx,point,size,loadout,id,facing,sharedWeaponIdleProfile(loadout,id,facing),0,wear,true);
}
function drawRegisteredWeaponPose(ctx,point,size,loadout,id,facing,profile,frame,wear,idle){
 const equipped=handItem(loadout,id),edge=facing==='front'&&depthCarryEdge(id);
 const item=equipped&&(edge||equipped),placement=profile&&walkingPlacement(id,facing,idle?sharedWalkProfile(loadout,facing):profile);
 if(!item||!placement)return 'unused';
 const art=sprite(profile.image),weapon=sprite(item.image);
 if(art.complete===false||weapon.complete===false||decoding.has(art)||decoding.has(weapon)||
    art.naturalWidth!==profile.dimensions[0]||art.naturalHeight!==profile.dimensions[1]||!weapon.naturalWidth)return 'pending';
 const [x,sole,handX,handY,hx,hy]=profile.frames[frame];
 const side=facing==='left'||facing==='right',swordPalm=isWoodenCarry(id)||(side&&placement.family==='sword');
 const palmKey=outfitOf(loadout)+':'+(loadout.heroGender==='girl'?'girl':'boy');
 const tools=placement.family!=='sword'&&placement.family!=='sheathed';
 const rearRight=tools&&facing==='back'&&id!=='jade-flute';
 const toolPalm=tools&&((facing==='front'&&frontToolPalms[palmKey])||(rearRight&&rearRightPalms[palmKey])||(side&&id!=='jade-flute'&&sideToolPalms[palmKey+':'+facing]))?.[idle?0:1+frame];
 // On this single cel the far forearm passes entirely BEHIND the cuirass.
 const hiddenFist=tools&&id!=='jade-flute'&&palmKey==='water-armor:boy'&&facing==='left'&&!idle&&frame===2;
 if(hiddenFist)placement.inFront=false;
 const [gx,gy]=toolPalm|| (swordPalm?woodenPalm(loadout,facing,idle,handX,handY,frame):[handX,handY]);
 const k=size/profile.density,units=profile.density/560,crop=profile.cel(frame);
 const head={x:point.x+(hx-x)*k,y:point.y+(hy-sole)*k};
 wear?.(point,size,head,false);
 ctx.save();ctx.translate(point.x-x*k,point.y-sole*k);ctx.scale(k,k);
 const paintBody=()=>ctx.drawImage(art,...crop,0,0,crop[2],crop[3]);
 const paintItem=()=>{
  if(placement.family==='sheathed'){
   // The scabbard follows the shoulder blades, not the swinging fist.
   const height=id==='practice'||id==='wooden-spirit-sword'?245:268;
   drawSheathedSword(ctx,item,weapon,adventureSheathedSwordPose(facing,hx,hy,profile.density,height,!idle));
   return;
  }
  const fit=weaponPresentation(id),src=item.crop??[0,0,weapon.naturalWidth,weapon.naturalHeight];
  const h=(item.tip?item.height:weaponRenderHeight(id,item.height))*units,w=h*src[2]/src[3];
  const grip=item.tip?item.grip:fit?.grip??item.grip;
  // Carry angle describes the whole blade, even when the source art is
  // already diagonal, as with the Wooden Sword.
  const bladePitch=item.tip?Math.atan2((item.tip[0]-grip[0])*w,(grip[1]-item.tip[1])*h):0;
  ctx.save();
  ctx.translate(gx,gy);ctx.rotate(placement.angle-bladePitch);if(placement.flip)ctx.scale(-1,1);
  ctx.drawImage(weapon,...src,-grip[0]*w,-grip[1]*h,w,h);
  ctx.restore();
 };
 if(!placement.inFront)paintItem();
 paintBody();
 if(placement.inFront){
  paintItem();
  // Only the original grip pixels stay above the handle. The grip stencil
  // follows the authoring point; it never erases the item on clear pixels.
  if(edge)paintDepthSwordFingers(ctx,paintBody,facing,0,gx,gy,profile.density/sharedWeaponIdleProfile(loadout,id,facing).density);
  else if(placement.family!=='sheathed'){
   const handWidth=swordPalm?18:10,handHeight=swordPalm?20:12;
   ctx.save();ctx.beginPath();ctx.ellipse(gx,gy,handWidth*units,handHeight*units,0,0,Math.PI*2);ctx.clip();
   paintBody();ctx.restore();
  }
 }
 ctx.restore();
 wear?.(point,size,head,true);
 const data=ctx.canvas.dataset;
 data[idle?'sharedWeaponIdle':'sharedWeaponWalk']=JSON.stringify({id,family:placement.family,facing,frame,image:profile.image,inFront:placement.inFront,grip:[gx,gy],heading:placement.angle});
 if(!idle&&id==='sky-seal-sword'&&profile.original)data.starSwordWalk=JSON.stringify({facing,frame,image:profile.image});
 data.locomotionFrame=String(frame);data.bodyAtlasSprite=String(outfitOf(loadout)==='water-armor');
 data.rigHandAsset=id;data.rigReady='true';
 return 'drawn';
}
