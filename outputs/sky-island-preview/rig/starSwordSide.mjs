// Side strikes use full, weaponless drawings. The same Star Sword icon is
// registered to the closed fist, with the body drawn over the grip.
import {starSwordDepthAngle, starSwordDepthProfile} from './starSwordDepth.mjs';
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
 }
 const profile = starSwordSideProfile(loadout, weapon);
 if (profile) {
  sprite(profile.image); sprite(STAR_SWORD_IMAGE);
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

function paintStarBlade(ctx,sword,scale,handX,handY,angle) {
 ctx.save();ctx.translate(handX,handY);ctx.rotate(angle);
 ctx.drawImage(sword,BLADE.x,BLADE.y,BLADE.w,BLADE.h,
  -BLADE.gripX*scale,-BLADE.gripY*scale,BLADE.w*scale,BLADE.h*scale);
 ctx.restore();
}

const wooden=HAND_EQUIPMENT.find(item=>item.id==='wooden-spirit-sword');
const woodBlade={image:wooden.image,grip:[.429,.669],tip:[.908,.012],height:280,sheathed:true};
const bambooBlade={image:'/assets/room/accessories/bamboo-sheath-sword-v1.png',grip:[.5,.84],tip:[.527,.015],height:265};
const stockedBlades=new Map([['practice',woodBlade],['wooden-spirit-sword',woodBlade],['bamboo-sheath-sword',bambooBlade]]);
const flowerBlade={image:STAR_SWORD_IMAGE,crop:[325,0,245,1182],grip:[119/245,862/1182],tip:[119/245,12/1182],height:465};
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
 const body=sprite(profile.image),item=sprite(blade.image);
 if(body.naturalWidth!==1536||body.naturalHeight!==1024||!item.naturalWidth)return 'pending';
 const active=attack>0,frame=active?starSwordSideFrame(attack,facing):0;
 const [x,sole,gx,gy,hx,hy]=profile[facing][frame];
 const gender=loadout.heroGender==='girl'?'girl':'boy',water=side===armor[gender];
 const density=swordGroundDensity(water?'water-armor':'cloud-robes',gender,facing),scale=size/density;
 const head={x:point.x+(hx-x)*scale,y:point.y+(hy-sole)*scale};
 const bodyRow=depth?Number(facing==='back'):VIEW[facing],sign=facing==='left'?-1:1;
 const src=blade.crop??[0,0,item.naturalWidth,item.naturalHeight];
 const h=blade.height*density/560,w=h*src[2]/src[3];
 const dx=(blade.tip[0]-blade.grip[0])*w,up=(blade.grip[1]-blade.tip[1])*h;
 const heading=depth?starSwordDepthAngle(facing,frame,x,gx,Math.hypot(dx,up),blade===flowerBlade?.4:.62):sign*(profile.arc?.[facing]||ARC)[frame];
 const angle=heading-Math.atan2(dx,up);
 const carry=blade.sheathed&&!active,inFront=carry?facing==='back':facing==='front';
 wear?.(point,size,head,false);
 ctx.save();ctx.translate(point.x-x*scale,point.y-sole*scale);ctx.scale(scale,scale);
 const paintBody=()=>ctx.drawImage(body,frame*384,bodyRow*512,384,512,0,0,384,512);
 const paintBlade=()=>{
  if(carry){
   drawSheathedSword(ctx,wooden,item,adventureSheathedSwordPose(facing,hx,hy,density,245,false));
   return;
  }
  ctx.save();ctx.translate(gx,gy);ctx.rotate(angle);
  ctx.drawImage(item,...src,-blade.grip[0]*w,-blade.grip[1]*h,w,h);ctx.restore();
 };
 if(!inFront)paintBlade();
 paintBody();
 if(inFront){
  paintBlade();
  if(!carry){ctx.save();ctx.beginPath();ctx.arc(gx,gy,14,0,Math.PI*2);ctx.clip();paintBody();ctx.restore();}
 }
 ctx.restore();
 wear?.(point,size,head,true);
 const data=ctx.canvas.dataset;
 const tip=[gx+dx*Math.cos(angle)+up*Math.sin(angle),gy+dx*Math.sin(angle)-up*Math.cos(angle)];
 data.sharedSwordAction=JSON.stringify({weapon,facing,active,frame,density,grip:[gx,gy],tip,origin:x});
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
 const body = sprite(profile.image), sword = sprite(STAR_SWORD_IMAGE);
 if (body.naturalWidth !== 1536 || body.naturalHeight !== 1024 || !sword.naturalWidth) return 'pending';
 const frame = starSwordSideFrame(attack, facing), [x, sole, handX, handY, headX, headY] = profile[facing][frame];
 const gender=loadout.heroGender==='girl'?'girl':'boy',water=side===armor[gender];
 const density = swordGroundDensity(water?'water-armor':'cloud-robes',gender,facing);
 const scale = size / density, sign = facing === 'left' ? -1 : 1;
 const bladeScale = density * 465 / (560 * BLADE.h);
 const angle = depth ? starSwordDepthAngle(facing,frame,x,handX,BLADE.gripY*bladeScale) : sign * (profile.arc?.[facing] || ARC)[frame];
 const bodyRow = depth ? (facing === 'front' ? 0 : 1) : VIEW[facing];
 wear?.(point, size, {x: point.x + (headX-x)*scale, y: point.y + (headY-sole)*scale}, false);
 ctx.save();
 ctx.translate(point.x-x*scale, point.y-sole*scale);
 ctx.scale(scale, scale);
 const paintBody = () => ctx.drawImage(body,frame*384,bodyRow*512,384,512,0,0,384,512);
 const frontSword = depth && facing === 'front';
 if (frontSword) paintBody();
 // Angles belong to the four grip registrations; there is no interpolated
 // sword motion, and neither body nor blade is stretched between poses.
 paintStarBlade(ctx,sword,bladeScale,handX,handY,angle);
 if (frontSword) {
  // The blade is in front at this angle, but the fingers still cover its
  // handle. Repaint the original pixels in place with no pose transformation.
  ctx.save();ctx.beginPath();ctx.arc(handX,handY,profile.gripRadius ?? 14,0,Math.PI*2);ctx.clip();
  paintBody();ctx.restore();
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
