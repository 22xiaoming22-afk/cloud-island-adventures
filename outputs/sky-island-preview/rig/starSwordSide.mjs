// Side strikes use full, weaponless drawings. The same Star Sword icon is
// registered to the closed fist, with the body drawn over the grip.
import {paintDepthSwordFingers, starSwordDepthAngle, starSwordDepthProfile} from './starSwordDepth.mjs';
import {starSwordWalkCel,starSwordWalkFrame,starSwordWalkProfile} from './starSwordWalk.mjs';
import {HAND_EQUIPMENT,adventureSheathedSwordPose,drawSheathedSword} from './handEquipment.mjs';
import {sharedIdleRegistrations} from './sharedWalkRegistrations.mjs';
export const STAR_SWORD_ID = 'sky-seal-sword';
export const STAR_SWORD_IMAGE = '/assets/cultivation/realm-swords-worn-v2.png';
const BLADE = { x: 750, y: 0, w: 305, h: 1182, gripX: 141, gripY: 832 };
const VIEW = { left: 0, right: 1 };
const ARC = [.36, -.64, 2.06, .89];

// Each pose: [body origin X, sole Y, fist X/Y, hair centre X/Y]. Coordinates
// are in the original cell. Use one display scale for the entire action.
const armor = {
 boy: {
  image: '/assets/room/avatars/star-sword-water-armor-boy-sides-v1.webp',
  density: 528,
  arc: {left: [-.5, -.64, 2.06, -.65], right: [-.5, -.64, 2.06, -.65]},
  left: [[201,458,246,302,213,105],[178,458,232,107,177,104],[191,457,71,286,158,133],[172,457,222,303,187,105]],
  right: [[212,457,160,305,198,105],[179,457,111,107,169,104],[193,457,312,284,227,138],[177,457,156,299,171,105]],
 },
 girl: {
  image: '/assets/room/avatars/star-sword-water-armor-girl-sides-v1.webp',
  density: 575,
  arc: {right: [-.5, -.64, 2.06, .89]},
  left: [[201,493,137,321,228,112],[187,493,119,122,220,112],[188,490,63,303,179,143],[197,493,132,298,211,113]],
  right: [[190,491,140,324,179,111],[194,491,178,132,182,112],[183,489,300,291,204,141],[204,491,190,306,184,112]],
 },
};
const cloud = {
 boy: {
  image: '/assets/room/avatars/star-sword-cloud-robes-boy-sides-v1.webp',
  density: 529,
  arc: {left: [-.5, -.64, 2.06, -.65], right: [-.5, -.64, 2.06, -.65]},
  left: [[190,465,257,292,196,96],[190,465,245,115,202,96],[190,466,69,283,166,131],[190,465,257,292,196,96]],
  right: [[207,465,140,291,198,96],[205,465,143,115,197,96],[185,466,310,284,212,131],[207,465,141,291,198,96]],
 },
 girl: {
  image: '/assets/room/avatars/star-sword-cloud-robes-girl-sides-v1.webp',
  density: 557,
  arc: {left: [.36, -.68, 2.06, .89], right: [.36, .21, 2.06, .89]},
  left: [[187,485,112,291,203,102],[187,485,97,112,203,102],[196,484,78,287,206,132],[187,485,112,291,203,102]],
  right: [[201,485,273,291,177,101],[197,485,287,115,178,101],[190,484,309,285,188,131],[201,485,273,291,177,101]],
 },
};

export function starSwordSideProfile(loadout, weapon) {
 if (weapon !== STAR_SWORD_ID || loadout.handAsset?.id !== STAR_SWORD_ID || loadout.handAsset.image !== STAR_SWORD_IMAGE || loadout.back) return undefined;
 return swordBody(loadout);
}
function swordBody(loadout) {
 const gender = loadout.heroGender === 'girl' ? 'girl' : 'boy';
 if (loadout.bodyAtlas === '/assets/cultivation/waterward-armor-hero-storyboard-v2.png' || (!loadout.bodyAtlas && loadout.outfit === 'waterfall-jade-armor')) return armor[gender];
 if (!loadout.bodyAtlas && (loadout.outfit === 'cloud-robes' || (!loadout.outfit && gender === 'boy'))) return cloud[gender];
}

export function starSwordSideFrame(attack, facing) {
 const progress = Math.max(0, Math.min(1, 1 - attack / .7));
 // Keep the existing contact window. The rear painting has a high fist, so
 // show that brief lift closer to the strike rather than holding it in the air.
 const liftStart = facing === 'back' ? .20 : .12;
 if (progress < liftStart) return 0;
 if (progress < .34) return 1;
 if (progress < .64) return 2;
 return 3;
}

const images = new Map();
function sprite(url) {
 if (!images.has(url)) {
  const image = new Image();
  image.decoding = 'async';
  image.src = url;
  images.set(url, image);
  void image.decode().catch(() => {});
 }
 return images.get(url);
}
export function warmStarSwordSide(loadout, weapon) {
 if(typeof Image!=='function')return;
 const shared=sharedSwordFit(loadout,weapon);
 if(shared){
  sprite(shared.side.image);sprite(depthProfile(shared.side,loadout).image);sprite(shared.blade.image);
  if(shared.blade.edge)sprite(shared.blade.edge.image);
  if(usesRearChop(shared.blade))sprite(WOODEN_NORTH_CONTACT_IMAGE);
  if(shared.blade===flowerBlade&&shared.side===armor.boy)sprite(FLOWER_WATER_BOY_CONTACT_IMAGE);
 }
 const profile = starSwordSideProfile(loadout, weapon);
 if (profile) {
  sprite(profile.image);sprite(STAR_SWORD_IMAGE);sprite(THREE_SWORD_EDGES_IMAGE);
  const depth = depthProfile(profile,loadout);
  if (depth) sprite(depth.image);
  for(const facing of ['back','left']){
   const gait=walkProfile(profile,loadout,facing);
   if(gait) sprite(gait.image);
  }
 }
}

function depthProfile(side, loadout) {
 const gender = loadout.heroGender === 'girl' ? 'girl' : 'boy';
 return starSwordDepthProfile(side === armor[gender] ? 'water-armor' : 'cloud-robes',gender);
}

function walkProfile(side, loadout, facing) {
 const gender = loadout.heroGender === 'girl' ? 'girl' : 'boy';
 return starSwordWalkProfile(side === armor[gender] ? 'water-armor' : 'cloud-robes',gender,facing);
}

function paintStarBlade(ctx,sword,scale,handX,handY,angle,art=BLADE) {
 ctx.save();ctx.translate(handX,handY);ctx.rotate(angle);
 ctx.drawImage(sword,art.x,art.y,art.w,art.h,
  -art.gripX*scale,-art.gripY*scale,art.w*scale,art.h*scale);
 ctx.restore();
}

const wooden=HAND_EQUIPMENT.find(item=>item.id==='wooden-spirit-sword');
export const WOODEN_SWORD_EDGE_IMAGE='/assets/room/avatars/wooden-sword-edge-v1.webp';
export const THREE_SWORD_EDGES_IMAGE='/assets/room/avatars/three-sword-edges-v1.webp';
const woodEdge={image:WOODEN_SWORD_EDGE_IMAGE,grip:[.5,.668],tip:[.5,.015],height:312};
const woodBlade={image:wooden.image,grip:[.429,.669],tip:[.908,.012],height:280,sheathed:true,edge:woodEdge};
const bambooEdge={image:THREE_SWORD_EDGES_IMAGE,crop:[0,0,128,768],grip:[59/128,656/768],tip:[61/128,12/768],height:261.2};
const flowerEdge={image:THREE_SWORD_EDGES_IMAGE,crop:[128,0,128,768],grip:[63/128,551/768],tip:[62/128,12/768],height:476.5};
const starEdge={x:256,y:0,w:128,h:768,gripX:62,gripY:548,tipX:60,tipY:12,height:469};
export const FLOWER_WATER_BOY_CONTACT_IMAGE='/assets/room/avatars/flower-sword-water-armor-boy-contact-v2.webp';
const flowerWaterBoyContact={
 front:[192,472,180,289,186,116],
 back:[192,472,70,190,185,117],
};
export const WOODEN_NORTH_CONTACT_IMAGE='/assets/room/avatars/wooden-sword-north-contact-v1.webp';
// Cloud Robes boy and girl, then Water Armor boy and girl. All four cells
// use the existing depth rig's foot anchors and carry their own painted fist.
const woodenNorthContact=[
 [197,480,66,238,163,110],
 [193,483,44,243,161,121],
 [171,473,41,234,138,113],
 [187,475,48,239,157,123],
];
const bambooBlade={image:'/assets/room/accessories/bamboo-sheath-sword-v1.png',grip:[.5,.84],tip:[.527,.015],height:265,edge:bambooEdge};
// The rear strike drops toward the left edge of the character's lane. The
// slight hand-side offset keeps part of the blade visible behind the body.
function rearChopHeading(frame,attack,origin,gripX,length){
 if(frame<2)return frame===0?.08:.10;
 const target=origin-(frame===2?44:34);
 const inset=Math.asin(Math.max(0,Math.min(.58,(target-gripX)/length)));
 const crossing=frame===2&&attack>.7*(1-.42);
 return Math.PI-inset-(crossing?.20:0);
}
// A blade pointing along the depth of the scene presents a shorter silhouette.
// Use the edge artwork at one uniform scale and leave space above the feet.
function depthBladeScale(sole,gripY,length){
 return Math.min(1,(sole-gripY-24)/length);
}
const stockedBlades=new Map([['practice',woodBlade],['wooden-spirit-sword',woodBlade],['bamboo-sheath-sword',bambooBlade]]);
const flowerBlade={image:STAR_SWORD_IMAGE,crop:[325,0,245,1182],grip:[119/245,862/1182],tip:[119/245,12/1182],height:465,edge:flowerEdge};
const usesRearChop=blade=>blade===woodBlade||blade===flowerBlade;
export function swordGroundDensity(outfit,gender,facing){
 return sharedIdleRegistrations[outfit+':'+gender+':'+facing]?.density;
}
function sharedSwordFit(loadout,weapon){
 if(loadout.back||loadout.shoes)return undefined;
 const blade=weapon==='mist-flower-sword'&&loadout.handAsset?.id===weapon&&loadout.handAsset.image===STAR_SWORD_IMAGE?flowerBlade:
  loadout.handAsset?undefined:stockedBlades.get(weapon);
 const side=blade&&swordBody(loadout);
 return side?{side,blade}:undefined;
}
export const usesSharedSwordAction=(loadout,weapon)=>!!sharedSwordFit(loadout,weapon);

// Keep one uniform scale for all four poses plus ready, calibrated to the
// matching walking figure's head span. Never normalize to the bounding box:
// bent knees should bring the head down, and the raised weapon is not height.
export function drawSharedSwordAction(ctx,point,size,loadout,weapon,attack,hurt,motion,wear){
 const fit=sharedSwordFit(loadout,weapon),facing=motion?.facing;
 const depth=facing==='front'||facing==='back';
 if(!fit||hurt>1.6||motion?.airborne||(!depth&&!Object.hasOwn(VIEW,facing)))return 'unused';
 const {side,blade}=fit,profile=depth?depthProfile(side,loadout):side;
 if(blade===bambooBlade&&!(attack>0))return 'unused';
 const active=attack>0,frame=active?starSwordSideFrame(attack,facing):0;
 // Face the cutting edge through the whole front chop, including the lift.
 const flower=blade===flowerBlade;
 const flowerContact=flower&&side===armor.boy&&depth&&frame===2;
 const rearChop=active&&facing==='back'&&usesRearChop(blade);
 const edgeOn=active&&(facing==='front'&&!flowerContact||facing==='back'&&(frame===2||rearChop&&!flower&&frame===3));
 const bladeArt=edgeOn?blade.edge:blade;
 const body=sprite(profile.image),item=sprite(bladeArt.image);
 if(body.naturalWidth!==1536||body.naturalHeight!==1024||!item.naturalWidth)return 'pending';
 const gender=loadout.heroGender==='girl'?'girl':'boy',water=side===armor[gender];
 const rearContact=!flowerContact&&rearChop&&frame===2;
 const contactArt=flowerContact?FLOWER_WATER_BOY_CONTACT_IMAGE:rearContact?WOODEN_NORTH_CONTACT_IMAGE:null;
 const contactIndex=flowerContact?Number(facing==='back'):(water?2:0)+(gender==='girl'?1:0);
 const contact=contactArt?sprite(contactArt):null;
 if(contact&&(contact.naturalWidth!==(flowerContact?768:1536)||contact.naturalHeight!==512))return 'pending';
 const registration=flowerContact?flowerWaterBoyContact[facing]:rearContact?woodenNorthContact[contactIndex]:profile[facing][frame];
 const [x,sole,gx,gy,hx,hy]=registration;
 const density=swordGroundDensity(water?'water-armor':'cloud-robes',gender,facing),scale=size/density;
 const head={x:point.x+(hx-x)*scale,y:point.y+(hy-sole)*scale};
 const bodyRow=depth?Number(facing==='back'):VIEW[facing],sign=facing==='left'?-1:1;
 const src=bladeArt.crop??[0,0,item.naturalWidth,item.naturalHeight];
 const fullHeight=bladeArt.height*density/560;
 const pointsDown=frame>=2&&(rearChop&&(!flower||frame===2)||facing==='front'&&(!flower||frame===2));
 const fullReach=fullHeight*(bladeArt.grip[1]-bladeArt.tip[1]);
 const projection=flowerContact?Math.min(1,(facing==='front'?170:169)/fullReach):pointsDown?depthBladeScale(sole,gy,fullReach):1;
 const h=fullHeight*projection,w=h*src[2]/src[3];
 const dx=(bladeArt.tip[0]-bladeArt.grip[0])*w,up=(bladeArt.grip[1]-bladeArt.tip[1])*h;
 let heading;
 if(flower&&(frame===0||frame===3)){
  // Recover into a held guard before the idle sprite takes over.
  heading=depth?(facing==='front'?.48:-.48):sign*1.05;
 }else if(flowerContact){
  heading=facing==='front'?Math.PI+.34:.18;
 }else if(rearChop){
  heading=rearChopHeading(frame,attack,x,gx,Math.hypot(dx,up));
 }else if(depth){
  heading=starSwordDepthAngle(facing,frame,x,gx,Math.hypot(dx,up),flower?.4:.62);
 }else{
  heading=sign*(profile.arc?.[facing]||ARC)[frame];
 }
 const angle=heading-Math.atan2(dx,up);
 const carry=blade.sheathed&&!active;
 const visibleGrip=flower&&(!depth||rearContact);
 const inFront=carry?facing==='back':facing==='front'||visibleGrip;
 wear?.(point,size,head,false);
 ctx.save();ctx.translate(point.x-x*scale,point.y-sole*scale);ctx.scale(scale,scale);
 const paintBody=()=>ctx.drawImage(contact??body,(contact?contactIndex:frame)*384,contact?0:bodyRow*512,384,512,0,0,384,512);
 const paintBlade=()=>{
  if(carry){
   drawSheathedSword(ctx,wooden,item,adventureSheathedSwordPose(facing,hx,hy,density,245,false));
   return;
  }
  ctx.save();ctx.translate(gx,gy);ctx.rotate(angle);
  ctx.drawImage(item,...src,-bladeArt.grip[0]*w,-bladeArt.grip[1]*h,w,h);ctx.restore();
 };
 if(!inFront)paintBlade();
 paintBody();
 if(inFront){
  paintBlade();
  if(!carry&&depth)paintDepthSwordFingers(ctx,paintBody,facing,frame,gx,gy);
  else if(!carry){ctx.save();ctx.beginPath();ctx.arc(gx,gy,14,0,Math.PI*2);ctx.clip();paintBody();ctx.restore();}
 }
 ctx.restore();
 wear?.(point,size,head,true);
 const data=ctx.canvas.dataset;
 const tip=[gx+dx*Math.cos(angle)+up*Math.sin(angle),gy+dx*Math.sin(angle)-up*Math.cos(angle)];
 data.sharedSwordAction=JSON.stringify({weapon,facing,active,frame,density,grip:[gx,gy],tip,origin:x,sole,bladeArtwork:bladeArt.image,...(contactArt?{contactArtwork:contactArt}:{})});
 data.equipmentAttackFrame=active?`${weapon}:${facing}:shared-${frame}`:'';
 data.bodyAtlasSprite=String(water);data.rigHandAsset=weapon;data.rigReady='true';
 return 'drawn';
}

export function drawStarSwordWalk(ctx,point,size,loadout,weapon,walk,facing,wear) {
 const side=starSwordSideProfile(loadout,weapon);
 const profile=side&&walkProfile(side,loadout,facing);
 if(!profile) return 'unused';
 const body=sprite(profile.image),sword=sprite(STAR_SWORD_IMAGE);
 const expected=facing==='back'?[1254,1254]:[1536,1024];
 if(body.naturalWidth!==expected[0]||body.naturalHeight!==expected[1]||!sword.naturalWidth) return 'pending';
 const frame=starSwordWalkFrame(walk),[x,sole,handX,handY,headX,headY]=profile.frames[frame];
 const scale=size/profile.density,bladeScale=profile.density*465/(560*BLADE.h);
 const head={x:point.x+(headX-x)*scale,y:point.y+(headY-sole)*scale};
 wear?.(point,size,head,false);
 ctx.save();ctx.translate(point.x-x*scale,point.y-sole*scale);ctx.scale(scale,scale);
 const crop=starSwordWalkCel(facing,frame);
 paintStarBlade(ctx,sword,bladeScale,handX,handY,profile.angle??-.46);
 ctx.drawImage(body,...crop,0,0,crop[2],crop[3]);
 ctx.restore();wear?.(point,size,head,true);
 const data=ctx.canvas.dataset;
 data.starSwordWalk=JSON.stringify({facing,frame,image:profile.image});
 data.locomotionFrame=String(frame);
 data.bodyAtlasSprite=String(side===armor[loadout.heroGender==='girl'?'girl':'boy']);
 data.rigHandAsset=weapon;data.rigReady='true';
 return 'drawn';
}

// pending is deliberately distinct from unsupported: a covered side strike
// keeps showing the walking pose until decoding, never the old first swing.
export function drawStarSwordSide(ctx, point, size, loadout, weapon, attack, hurt, motion, wear) {
 const side = starSwordSideProfile(loadout, weapon), facing = motion?.facing;
 if (!side || !(attack > 0) || hurt > 1.6 || motion?.airborne) return 'unused';
 const depth = facing === 'front' || facing === 'back';
 const profile = depth ? depthProfile(side, loadout) : Object.hasOwn(VIEW,facing) ? side : null;
 if (!profile) return 'unused';
 const frontSword = facing==='front';
 const frame=starSwordSideFrame(attack,facing);
 const edgeOn=frontSword||facing==='back'&&frame===2;
 const art=edgeOn?starEdge:BLADE;
 const body=sprite(profile.image),sword=sprite(edgeOn?THREE_SWORD_EDGES_IMAGE:STAR_SWORD_IMAGE);
 if (body.naturalWidth !== 1536 || body.naturalHeight !== 1024 || !sword.naturalWidth) return 'pending';
 const [x, sole, handX, handY, headX, headY] = profile[facing][frame];
 const gender=loadout.heroGender==='girl'?'girl':'boy',water=side===armor[gender];
 const density = swordGroundDensity(water?'water-armor':'cloud-robes',gender,facing);
 const scale = size / density, sign = facing === 'left' ? -1 : 1;
 const fullBladeScale=density*(art.height??465)/(560*art.h);
 const tipX=edgeOn?art.tipX-art.gripX:0,tipY=art.gripY-(art.tipY??0);
 const bladeScale=fullBladeScale*(frontSword&&frame>=2?depthBladeScale(sole,handY,tipY*fullBladeScale):1);
 const angle=depth?starSwordDepthAngle(facing,frame,x,handX,Math.hypot(tipX,tipY)*bladeScale)-Math.atan2(tipX,tipY)
  :sign*(profile.arc?.[facing]||ARC)[frame];
 const bodyRow = depth ? (facing === 'front' ? 0 : 1) : VIEW[facing];
 wear?.(point, size, {x: point.x + (headX-x)*scale, y: point.y + (headY-sole)*scale}, false);
 ctx.save();
 ctx.translate(point.x-x*scale, point.y-sole*scale);
 ctx.scale(scale, scale);
 const paintBody = () => ctx.drawImage(body,frame*384,bodyRow*512,384,512,0,0,384,512);
 if (frontSword) paintBody();
 // Angles belong to the four grip registrations; there is no interpolated
 // sword motion, and neither body nor blade is stretched between poses.
 paintStarBlade(ctx,sword,bladeScale,handX,handY,angle,art);
 if (frontSword) {
  // The blade is in front at this angle, but the fingers still cover its
  // handle. Repaint the original pixels in place with no pose transformation.
  paintDepthSwordFingers(ctx,paintBody,facing,frame,handX,handY);
 } else paintBody();
 ctx.restore();
 wear?.(point, size, {x: point.x + (headX-x)*scale, y: point.y + (headY-sole)*scale}, true);
 const data = ctx.canvas.dataset;
 data[depth ? 'starSwordDepth' : 'starSwordSide'] = profile.image;
 data.equipmentAttackFrame = `${weapon}:${facing}:star-${frame}`;
 data.bodyAtlasSprite = String(side === armor[loadout.heroGender === 'girl' ? 'girl' : 'boy']);
 data.rigHandAsset = weapon;
 data.rigReady = 'true';
 return 'drawn';
}
