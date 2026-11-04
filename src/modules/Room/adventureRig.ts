import { ROOM_ACCESSORIES, ROOM_AVATARS } from './catalog';
import {matchingActionArtwork} from './actionArtworkIdentity';
import {GIRL_HEAD_IMAGE} from './girlIdentity';
import {weaponPresentation,weaponRenderHeight} from './weaponPresentation';
import {clipHoldingHand} from './handOcclusion';
import { HAND_EQUIPMENT, isBackCarriedSword, walkingSwordPose, drawSheathedSword } from './handEquipment';
import { createHeadEquipment } from './headEquipment';
import { drawShoeLayer } from './shoeLayers';
import { adventureArtwork } from './decodedArtwork';
import { HEAD_PROFILES } from './headProfiles';
import { BACK_PROFILES } from './backProfiles';
import {FLIGHT_REAR_OUTFITS,drawFlightRear} from './flightArtwork';
import {canUseDirectionalMotion,drawDirectionalLocomotion,type Locomotion} from './directionalLocomotion';
import {FRONT_WALK_OUTFITS,frontArtworkPhase,drawFrontArtwork} from './frontWalkArtwork';
import {FLUTE_ARTWORK,usesFluteArtwork,drawFluteArtwork} from './fluteArtwork';
import {OUTFIT_BODY_FITS} from './outfitCollection';
import {armorArtworkFrame,drawArmorArtwork,ARMOR_ATTACK_ANGLES,armorCombatFrame,armorCombatAngle} from './armorMotionArtwork';
import {registeredPoseHand} from './poseRegistration';
import {authoredCombatFrame,authoredCombatUrl,createAuthoredCombatPainter,type AuthoredCombatKey} from './authoredCombat';
import {outfitCombatUrl,outfitCombatFrame,outfitCombatRegistration,drawOutfitCombat,usesOutfitCombat} from './outfitCombat';
import {BASE_HEADS} from './characterIdentityFits';
import {drawCharacterIdentity,mappedIdentityRegion,type CharacterIdentity} from './characterIdentity';
import { EXTRA_ADVENTURE_ATLASES,POSE_CENTERS,HAND_ANCHORS,actionPose,walkingFrame,jointPoint,backFit,auraPlacement,headAnchor,capePlacement,FLOOR_CHARMS,type Point,type ActionPose } from './adventureMotion';

export const adventureEquipment=[...ROOM_AVATARS.map(item=>({...item,slot:'outfit',ready:true,motionImage:EXTRA_ADVENTURE_ATLASES[item.id]||item.image})),...ROOM_ACCESSORIES.map(item=>({...item,ready:true}))];
type HandAsset={id:string;image:string;crop:[number,number,number,number];grip:[number,number];height:number;angle:number;frontAngle:number;sideAngle:number};
type Loadout=Partial<Record<'outfit'|'head'|'back'|'aura'|'shoes'|'bodyAtlas'|'bodyMotion'|'bodyIdentity',string>>&{heroGender?:'boy'|'girl';bodyHandAnchors?:Point[];handAsset?:HandAsset;actionArtwork?:AuthoredCombatKey};
type Triangle=[Point,Point,Point];
const ARMOR_WALK_BASELINE=[25,23,15];
export const RIG_TOP_PADDING=240;
// Rigid armor keeps its current drawing during impact. Swapping a crouched
// strike for the tall standing atlas made hits look like growth/color changes.
export function equipmentActionPose(time:number,moving:boolean,attack:number,hurt:number,weapon:string,side:boolean,armorWorn:boolean){
 return actionPose(time,moving,attack,armorWorn?0:hurt,weapon,side);
}
export function armorImpactOffset(hurt:number,face:number){
 const phase=Math.max(0,Math.min(1,(2-hurt)/.4));
 return Number.isFinite(hurt)&&hurt>1.6?-Math.sin(phase*Math.PI)*6*(face<0?-1:1):0;
}
export function armorWalkBlend(walk:number,motion:number){
 if(!Number.isFinite(walk)||!Number.isFinite(motion))return 0;
 return Math.max(0,Math.min(1,motion))*(1+Math.cos(Math.PI*walk))/2;
}
export function armorHandAnchor(anchors:Point[],view:number,stride:number):Point|undefined{
 const stand=anchors[view],step=anchors[view+3];
 if(!stand||!step||!Number.isFinite(stand.x)||!Number.isFinite(stand.y)||!Number.isFinite(step.x)||!Number.isFinite(step.y))return undefined;
 // The body atlas uses complete, separately painted silhouettes. Mixing the
 // wrist between them while drawing either frame leaves the sword detached.
 return Number.isFinite(stride)&&stride>=.5
  ?{x:step.x,y:step.y+ARMOR_WALK_BASELINE[view]}
  :{x:stand.x,y:stand.y};
}
// Continuous deformation moves the illustrated sleeve, fist and grip together.
export function drawMeshTriangle(ctx:CanvasRenderingContext2D,source:HTMLCanvasElement,s:Triangle,d:Triangle){
 const den=s[0].x*(s[1].y-s[2].y)+s[1].x*(s[2].y-s[0].y)+s[2].x*(s[0].y-s[1].y);if(!den)return;
 const solve=(v:number[])=>[(v[0]*(s[1].y-s[2].y)+v[1]*(s[2].y-s[0].y)+v[2]*(s[0].y-s[1].y))/den,(v[0]*(s[2].x-s[1].x)+v[1]*(s[0].x-s[2].x)+v[2]*(s[1].x-s[0].x))/den,(v[0]*(s[1].x*s[2].y-s[2].x*s[1].y)+v[1]*(s[2].x*s[0].y-s[0].x*s[2].y)+v[2]*(s[0].x*s[1].y-s[1].x*s[0].y))/den];
 const [a,c,e]=solve(d.map(p=>p.x)),[b,f,g]=solve(d.map(p=>p.y));ctx.save();ctx.beginPath();d.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip();ctx.transform(a,b,c,f,e,g);
 // Keep the same affine mapping, but sample only this triangle's source bounds.
 // Redrawing the entire 512px body through all 128 clips wastes raster work.
 const x=Math.min(...s.map(p=>p.x)),y=Math.min(...s.map(p=>p.y)),w=Math.max(...s.map(p=>p.x))-x,h=Math.max(...s.map(p=>p.y))-y;
 ctx.drawImage(source,x,y,w,h,x,y,w,h);ctx.restore();
}
export function frontWalkPoint(p:Point,walk:number):Point{
 const smooth=(n:number)=>{const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t);};
 const phase=walk*Math.PI/2,swing=Math.sin(phase),side=Math.max(-1,Math.min(1,(p.x-280)/30));
 const leg=smooth((p.y-365)/125),upper=1-smooth((p.y-340)/110);
 // Weight shifts over the planted foot. Head translates as a rigid unit;
 // shoulders counter the hips and hands swing opposite their respective feet.
 const arm=smooth((Math.abs(p.x-280)-38)/35)*smooth((p.y-218)/80)*(1-smooth((p.y-345)/35));
 const lift=Math.max(0,swing*side),knee=Math.sin(leg*Math.PI);
 return {x:p.x+1.5*swing*upper+side*arm*swing*4-side*lift*knee*6,
  y:p.y-1.2*Math.sin(phase*2)**2*upper-arm*swing*side*7-lift*14*leg};
}
export function armorFrontWalkPoint(p:Point,walk:number):Point{
 const smooth=(n:number)=>{const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t);};
 const step=Math.sin(walk*Math.PI/2),side=Math.max(-1,Math.min(1,(p.x-256)/32));
 const foot=smooth((p.y-355)/125),upper=1-smooth((p.y-312)/100);
 const arm=smooth((Math.abs(p.x-256)-36)/44)*smooth((p.y-245)/80)*(1-smooth((p.y-353)/30));
 const reach=side*step;
 // One foot plants forward while the other lifts. The torso and sleeves
 // counterbalance, but this warps a single painted silhouette per frame.
 return {x:p.x+side*step*foot*5+step*upper*1.5-side*step*arm*5,
  y:p.y+foot*(reach>0?-18*reach:-10*reach)-Math.abs(step)*upper*2+side*step*arm*5};
}
export function attackWalkPoint(p:Point,walk:number,side=false,center=280):Point{
 const smooth=(n:number)=>{const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t);};
 const stride=Math.sin(walk*Math.PI/2),leg=smooth((p.y-350)/135),foot=Math.max(-1,Math.min(1,(p.x-center)/26)),upper=1-smooth((p.y-340)/100);
 return{x:p.x+foot*stride*leg*(side?13:4)+stride*.9*upper,y:p.y-Math.max(0,stride*foot)*15*leg-Math.sin(walk*Math.PI)**2*1.2*upper};
}
export function deformArtwork(ctx:CanvasRenderingContext2D,source:HTMLCanvasElement,pose:ActionPose,frontWalk?:number,walkPoint=frontWalkPoint,pointMap?:(p:Point)=>Point){
 if(!pose.active&&!pose.hurt&&!pose.carryArm&&frontWalk===undefined&&!pointMap){ctx.drawImage(source,0,0);return;}
 // Put mesh vertices exactly at both attack grips and the shoulder/elbow.
 // A uniform coarse grid interpolated a different fist position from the
 // equipment anchor. Add rigid fist boundaries without a full high-res grid.
 const hand=pose.handAnchor,offsetY=hand?hand.y-HAND_ANCHORS[pose.frame>=2?2:0].y:0;
 const unique=(values:number[])=>[...new Set(values.map(value=>Math.max(0,Math.min(512,value))))].sort((a,b)=>a-b);
 const support=pose.active&&['cleave','thrust','flute'].includes(pose.gesture),farX=pose.frame>=2?303:370,farY=pose.frame>=2?320:332;
 const xs=hand?unique([0,128,pose.shoulderAnchor?.x??211,hand.x-18,hand.x,hand.x+18,...(support?[farX-18,farX,farX+18]:[]),320,370,512]):[0,128,199,211,243,260,320,370,512],ys=hand?unique([0,218+offsetY,229+offsetY,pose.shoulderAnchor?.y??229,285+offsetY,hand.y-18,hand.y,hand.y+18,...(support?[farY-18,farY,farY+18]:[]),388,460,512]):[0,218,229,285,332,334,388,460,512];
 // Bound rear sleeve triangles at the rigid torso and cuff edges. Otherwise
 if(pose.active){const center=POSE_CENTERS[pose.frame]??280,half=pose.frame>=2?14:35;xs.push(center-half,center+half);ys.push(205,305,365);xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);}
 // interpolation can still drag the skirt even when jointPoint fixes its vertices.
 if(pose.rear&&hand){xs.push(hand.x+8,hand.x+20,Math.max(hand.x,pose.shoulderAnchor?.x??hand.x+20)+4,Math.max(hand.x,pose.shoulderAnchor?.x??hand.x+20)+28);ys.push(hand.y-40,hand.y-20,hand.y,hand.y+12);xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);}
 // Head/face motion is affine. Draw it once, without antialiased triangle
 // seams crossing the eyes, nose and mouth.
 const headBottom=Math.max(0,Math.min(190,218+offsetY)),map=(p:Point)=>pointMap?pointMap(p):frontWalk===undefined?jointPoint(p,pose):walkPoint(p,frontWalk);
 if(headBottom>0){const a=map({x:0,y:0}),b=map({x:512,y:0}),d=map({x:0,y:headBottom});ctx.save();ctx.transform((b.x-a.x)/512,(b.y-a.y)/512,(d.x-a.x)/headBottom,(d.y-a.y)/headBottom,a.x,a.y);ctx.drawImage(source,0,0,512,headBottom,0,0,512,headBottom);ctx.restore();ys.push(headBottom);ys.sort((a,b)=>a-b);}
 for(let row=0;row<ys.length-1;row++)for(let col=0;col<xs.length-1;col++){const x=xs[col],y=ys[row],right=xs[col+1],bottom=ys[row+1],q=[{x,y},{x:right,y},{x:right,y:bottom},{x,y:bottom}],d=q.map(p=>pointMap?pointMap(p):frontWalk===undefined?jointPoint(p,pose):walkPoint(p,frontWalk));
  if(bottom<=headBottom||bottom===y||right===x)continue;
  if(q.every((p,i)=>p.x===d[i].x&&p.y===d[i].y)){
   // Rigid chest/pelvis cells share one row blit instead of many triangles.
   // Keep strips narrower than the full atlas; the face remains its own draw.
   let edge=right;
   while(col+2<xs.length&&xs[col+2]-x<512){const next=xs[col+2],points=[{x:next,y},{x:next,y:bottom}];if(!points.every(p=>{const m=map(p);return m.x===p.x&&m.y===p.y;}))break;edge=next;col++;}
   ctx.drawImage(source,x,y,edge-x,bottom-y,x,y,edge-x,bottom-y);continue;
  }
  drawMeshTriangle(ctx,source,[q[0],q[1],q[2]],[d[0],d[1],d[2]]);drawMeshTriangle(ctx,source,[q[0],q[2],q[3]],[d[0],d[2],d[3]]);
 }
}
import {createActiveArtwork} from './activeArtwork';
import {preparedWearable} from './preparedArtwork';
export function createAdventureRig({auditReadbacks=false}={}){
 const paintAuthoredCombat=createAuthoredCombatPainter();
 const requested=new Set<string>(),retryAfter=new Map<string,number>(),activeArtwork=createActiveArtwork();
 const bodyFrames=new Map<string,HTMLCanvasElement>();let bodyOwner='';
 const load=(url:string)=>adventureArtwork.load(url,10);
 const headwear=createHeadEquipment(load),body=document.createElement('canvas');body.width=body.height=512;const b=body.getContext('2d')!;
 let cachedFrontAnchors:{hand:Point;head:Point}|undefined;
 // Equipment may extend beyond the body cell. Keep extra space on both sides
 // for long weapons, wing packs and floor charms; never resize the body to fit.
 const composite=document.createElement('canvas');composite.width=1536;composite.height=1024;const c=composite.getContext('2d',{willReadFrequently:auditReadbacks})!;let hasFrame=false,lastCompositeKey='',lastBodyKey='';
 const posedBody=document.createElement('canvas');posedBody.width=posedBody.height=512;const posed=posedBody.getContext('2d')!;
 let lastTime=-1,armorMotion=0;
 function image(url:string){const cached=activeArtwork.get(url)||adventureArtwork.get(url);if(cached){activeArtwork.keep(url,cached);return cached;}if(requested.has(url)&&!adventureArtwork.isPending(url))requested.delete(url);if(!requested.has(url)&&Date.now()>=(retryAfter.get(url)||0)){requested.add(url);const token=activeArtwork.token();void load(url).then(im=>activeArtwork.keep(url,im,token)).catch(()=>{requested.delete(url);retryAfter.set(url,Date.now()+3000);console.error('Equipment artwork unavailable: '+url);});}return null;}
 function sheet(ctx:CanvasRenderingContext2D,img:HTMLImageElement,frame:number){const w=img.width/3,h=img.height/2;ctx.drawImage(img,frame%3*w,Math.floor(frame/3)*h,w,h,0,0,512,512);}
 function aura(ctx:CanvasRenderingContext2D,id:string,art:HTMLImageElement|HTMLCanvasElement,time:number,front:boolean,face:number){
  const placement=auraPlacement(id),color=/jade|lotus|leaf|firefly/.test(id)?'#a6f1cb':/moon|snow|cloud/.test(id)?'#baddff':'#ffe493';if((placement==='halo'||placement==='particles')!==front)return;
  ctx.save();ctx.globalAlpha=.76;ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=2;
  if(/^(gold|moon|jade)-halo$/.test(id)||placement==='mandala'||id.endsWith('-circle')){
   const floor=placement==='floor',halo=placement==='halo',x=256,y=floor?507:halo?-12:245,rx=halo?80:floor?185:230,ry=halo?18:floor?43:230;
   ctx.shadowColor=color;ctx.shadowBlur=8;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.stroke();ctx.shadowBlur=0;ctx.setLineDash([3,14]);ctx.beginPath();ctx.ellipse(x,y,rx*.84,ry*.84,0,time*.12,Math.PI*2+time*.12);ctx.stroke();ctx.setLineDash([]);
   for(let i=0;i<12;i++){const angle=i*Math.PI/6+time*.1;ctx.beginPath();ctx.ellipse(x+Math.cos(angle)*rx,y+Math.sin(angle)*ry,id==='lotus-circle'?14:5,id==='lotus-circle'?5:3,angle,0,Math.PI*2);ctx.fill();}
  }else if(placement==='particles'){
   for(let i=0;i<10;i++){const x=256+(i%2?-1:1)*(125+Math.sin(time*.7+i)*22),y=100+(i*43+time*12)%370;ctx.save();ctx.translate(x,y);ctx.rotate(time*.2+i);ctx.beginPath();ctx.ellipse(0,0,id==='leaf-charm'||id==='blossom-charm'?6:3,3,0,0,Math.PI*2);ctx.fill();ctx.restore();}
  }else if(FLOOR_CHARMS[id]){
   const fit=FLOOR_CHARMS[id],scale=Math.min(fit.width/art.width,fit.maxHeight/art.height),w=art.width*scale,h=art.height*scale;
   ctx.globalAlpha=.94;ctx.translate(256,0);if(fit.directional)ctx.scale(face<0?-1:1,1);ctx.drawImage(art,-w/2,fit.bottom-h,w,h);
  }else{const floor=placement==='floor',halo=placement==='halo',w=halo?240:560,h=halo?110:floor?140:550;ctx.drawImage(art,256-w/2,halo?-45:floor?445:-15,w,h);}
  ctx.restore();
 }
 return function draw(ctx:CanvasRenderingContext2D,p:Point,size:number,loadout:Loadout,weaponId:string,moving:boolean,face:number,time:number,attack=0,hurt=0,walk?:number,idleSide=false,locomotion?:Locomotion){
  const girlHead=loadout.heroGender==='girl'?image(GIRL_HEAD_IMAGE):undefined;
  ctx.canvas.dataset.heroGender=loadout.heroGender==='girl'?'girl':'boy';
  const owner=JSON.stringify(loadout)+'|'+weaponId;activeArtwork.select(owner);if(owner!==bodyOwner){bodyOwner=owner;bodyFrames.clear();headwear.releaseExcept(loadout.head);}
  // A stale movement phase must never poison the body frame or the wrist.
  if(walk!==undefined&&!Number.isFinite(walk))walk=0;
  const avatar=ROOM_AVATARS.find(i=>i.id===(loadout.outfit||'cloud-robes'))||ROOM_AVATARS[0],bodyFit=OUTFIT_BODY_FITS[avatar.id],armorWorn=!!loadout.bodyAtlas||!!bodyFit,pose=equipmentActionPose(time,moving,attack,hurt,weaponId,locomotion?.facing==='front'?false:idleSide||moving,armorWorn);
  // Flight has a heading, not a walking cycle. Use this outfit's real rear
  // artwork with the complete equipment compositor, regardless of hand item.
  const rearFlight=!armorWorn&&!!locomotion?.airborne&&locomotion.facing==='back'&&!!FLIGHT_REAR_OUTFITS[avatar.id];
  const armoredRearFlight=armorWorn&&!!locomotion?.airborne&&locomotion.facing==='back';
  const heldRearFlight=rearFlight||armoredRearFlight;
  const rearGround=locomotion?.facing==='back'&&!locomotion.airborne;
  pose.rear=rearGround;
  const rearArtwork=rearFlight||!armorWorn&&rearGround&&!!FLIGHT_REAR_OUTFITS[avatar.id];
  const flightRearArt=!armorWorn&&FLIGHT_REAR_OUTFITS[avatar.id]?image(FLIGHT_REAR_OUTFITS[avatar.id]):null;
  if(moving&&!pose.hurt&&walk!==undefined&&(!pose.active||!armorWorn))pose.frame=walkingFrame(walk);
  // Stable attacking sleeve above the waist; the independent lower layer
  // keeps real walking frames below it. Switching whole walking paintings
  // also switched between different wrists in the middle of a strike.
  if(moving&&pose.active&&!armorWorn)pose.frame=2;
  if(!moving&&!pose.active&&!pose.hurt&&idleSide)pose.frame=2;
  // Every outfit already has a registered front pose, including its equipment.
  // Do not fall back to side-walking just because a directional atlas cannot
  // accommodate the current hat, shoes or weapon.
  const frontLocomotion=locomotion?.facing==='front'&&!pose.hurt;
  if(frontLocomotion)pose.frame=0;
  if(heldRearFlight||rearGround)pose.frame=0;
  const frame=pose.frame,side=frame>=2;
  ctx.canvas.dataset.locomotionFrame=String(frame);
  ctx.canvas.dataset.locomotionLowerFrame=String(moving&&pose.active&&side?walkingFrame(walk??time*4):frame);
  // A complete painted weapon must not replace an adapter's actual item with
  // a lookalike. Custom quest items use their one shared hand asset on land
  // and in flight until matching painted actions exist for that exact item.
  const canonicalBody=loadout.bodyAtlas||EXTRA_ADVENTURE_ATLASES[avatar.id]||avatar.image;
  const candidateKey=armorWorn&&!loadout.handAsset?(loadout.actionArtwork||(weaponId==='cloud-trident'?'trident':weaponId==='jade-training-axe'?'axe':undefined)):undefined;
  const authoredKey=candidateKey&&matchingActionArtwork(canonicalBody,authoredCombatUrl(candidateKey))?candidateKey:undefined;
  const authoredArt=authoredKey?image(authoredCombatUrl(authoredKey)):null;
  // Guard paintings are wide combat stances, not a locomotion animation.
  const authoredAction=!!authoredKey&&pose.active&&!pose.hurt&&!locomotion?.airborne;
  const authoredIndex=authoredKey?authoredCombatFrame(locomotion?.facing||(side?(face<0?'left':'right'):'front'),pose.progress,pose.active,authoredKey):0;
  const outfitUrl=!armorWorn?outfitCombatUrl(avatar.id):undefined;
  const outfitAction=matchingActionArtwork(canonicalBody,outfitUrl)&&pose.active&&!pose.hurt&&!locomotion?.airborne&&usesOutfitCombat(pose.gesture);
  const outfitArt=outfitAction&&outfitUrl?image(outfitUrl):null;
  const outfitIndex=outfitCombatFrame(locomotion?.facing||(side?'right':'front'),pose.progress);
  const outfitPose=outfitAction?outfitCombatRegistration(avatar.id,outfitIndex):undefined;
  ctx.canvas.dataset.outfitCombat=outfitAction?avatar.id:'';
  ctx.canvas.dataset.authoredCombat=authoredAction?authoredKey!:'';
  ctx.canvas.dataset.authoredCombatFrame=authoredAction?String(authoredIndex):'';
  const candidateMotion=loadout.bodyMotion||bodyFit?.motion;
  const motionUrl=matchingActionArtwork(canonicalBody,candidateMotion)?candidateMotion:undefined,motionArt=motionUrl?image(motionUrl):null;
  const paintedCombat=!authoredAction&&armorWorn&&!!motionUrl&&pose.active&&!pose.hurt&&!rearGround&&!locomotion?.airborne&&(!side&&pose.family==='sword'||side&&pose.family==='staff'||pose.gesture==='cleave'||pose.gesture==='flute');
  const combatArt=paintedCombat?image(pose.gesture==='cleave'?'/assets/room/avatars/jade-armor-heavy-v1.png':pose.gesture==='flute'?'/assets/room/avatars/jade-armor-flute-v1.png':'/assets/room/avatars/jade-armor-combat-v1.png'):null;
  const motionFrame=authoredAction?-1:paintedCombat?armorCombatFrame(!side,pose.progress):armorWorn&&motionUrl&&!locomotion?.airborne&&!pose.hurt&&!rearGround?armorArtworkFrame(frontLocomotion,moving,side&&pose.active&&pose.family==='sword',pose.progress,walk??time*4):-1;
  const paintedArmor=motionFrame>=0,paintedArmorAttack=paintedArmor&&pose.active&&(paintedCombat||motionFrame>=4);
  const paintedFlute=matchingActionArtwork(canonicalBody,FLUTE_ARTWORK)&&!armorWorn&&!rearArtwork&&usesFluteArtwork(avatar.id,weaponId,pose.active),fluteArt=paintedFlute?image(FLUTE_ARTWORK):null;
  if(rearGround&&pose.active&&pose.instrument==='flute'){pose.instrumentHold=0;pose.elbow=0;pose.arm=.18;pose.bladeRotation=.1;}
  ctx.canvas.dataset.flutePose=paintedFlute?'painted-end-blown':'legacy';
  const movingAttack=moving&&pose.active&&!pose.hurt&&!locomotion?.airborne;
  if(pose.active&&!authoredAction&&!outfitAction&&!paintedArmorAttack){pose.lean*=.28;pose.twist*=.25;pose.step=0;pose.footLift=0;}
  if(movingAttack){
   // Keep the travelling foot cycle, but let shoulders carry one small weight
   // transfer through contact. No frozen feet, duplicated body or weapon trail.
   const weight=Math.sin(Math.max(0,Math.min(1,(pose.progress-.12)/.7))*Math.PI);
   pose.step=0;pose.footLift=0;pose.lean*=.28+weight*.16;pose.crouch*=.25+weight*.2;pose.twist*=.65;
  }
  ctx.canvas.dataset.movingAttack=String(movingAttack);
  const frontStep=frontLocomotion&&moving&&!locomotion?.airborne?(walk??time*4):undefined;
  const frontArtwork=!armorWorn&&FRONT_WALK_OUTFITS[avatar.id]?image(FRONT_WALK_OUTFITS[avatar.id]):null;
  const authoredFront=frontLocomotion&&moving?frontArtwork:null;
  ctx.canvas.dataset.frontWalkArtwork=authoredFront?avatar.id:'procedural';
  let paintedAnchors:{hand:Point;head:Point}|undefined;
  // Profile armor already contains a painted stepping silhouette. Applying a
  // second procedural stride during a strike makes those feet skate sideways.
  const gaitAnchor=(point:Point)=>authoredAction||authoredFront||movingAttack&&side||armorWorn&&movingAttack&&rearGround?point:frontStep!==undefined?(armorWorn?armorFrontWalkPoint(point,frontStep):frontWalkPoint(point,frontStep)):rearGround&&moving&&!armorWorn?frontWalkPoint(point,walk??time*4):movingAttack?attackWalkPoint(point,walk??time*4,side,armorWorn?256:side?240:280):point;
  const atlas=image(loadout.bodyAtlas||EXTRA_ADVENTURE_ATLASES[avatar.id]||avatar.image),customWeapon=loadout.handAsset?.id===weaponId?loadout.handAsset:undefined,stockedWeapon=HAND_EQUIPMENT.find(i=>i.id===(weaponId==='practice'?'wooden-spirit-sword':weaponId)),weapon=customWeapon||stockedWeapon;
  const accessory=(slot:'back'|'aura'|'head'|'shoes')=>ROOM_ACCESSORIES.find(i=>i.id===loadout[slot]),back=accessory('back'),charm=accessory('aura'),hat=accessory('head'),shoes=armorWorn?undefined:accessory('shoes');
  // Attack joints use the selected front/profile pose. Do not deform a rear
  // painting with profile joints when attacking while walking north.
  const armorView=armoredRearFlight||rearGround?2:pose.active||pose.hurt?(side?1:0):locomotion?.facing==='left'||locomotion?.facing==='right'||!locomotion&&side?1:0;
  const armorCanWalk=armorWorn&&moving&&!pose.hurt&&!locomotion?.airborne;
  const elapsed=lastTime>=0?Math.max(0,Math.min(.05,time-lastTime)):0;
  armorMotion=armorWorn&&!pose.hurt&&!locomotion?.airborne?armorMotion+(Number(armorCanWalk)-armorMotion)*Math.min(1,elapsed*10):0;
  const armorStride=armorWorn?armorWalkBlend(walk??time*4,armorMotion):0;
  const armorStepping=armorCanWalk&&armorView!==0&&armorStride>=.5;
  const armorCell=armorWorn?armorView+(armorStepping&&(!pose.active||rearGround)?3:0):frame;
  const identity:CharacterIdentity|undefined=atlas?{image:atlas,id:loadout.bodyIdentity||(armorWorn?'waterfall-jade-armor':avatar.id),view:armorWorn?armorView:side?1:0,gender:loadout.heroGender,headImage:girlHead||undefined}:undefined;
  ctx.canvas.dataset.characterIdentity=identity?'canonical':'unregistered';
  const backArt=preparedWearable(back?image(back.image):null),charmArt=preparedWearable(charm?image(charm.image):null),shoeArt=shoes?image(shoes.image):null,handArt=weapon?image(weapon.image):null,hatArt=hat?image(hat.image):null,customHat=hat&&headwear.has(hat.id)?headwear.get(hat.id):null;
  ctx.canvas.dataset.locomotionView='equipment';
  if(loadout.heroGender!=='girl'&&!armorWorn&&locomotion&&!locomotion.airborne&&!(frontLocomotion&&FRONT_WALK_OUTFITS[avatar.id])&&canUseDirectionalMotion(loadout,weaponId)){
   const motionArt=image(`/assets/room/avatars/motion-v2/${avatar.id}.png`);
   const motionSide=locomotion.facing==='left'||locomotion.facing==='right';
   if(motionArt&&handArt&&(!charm||charmArt)&&!pose.active&&!pose.hurt&&(!motionSide||(moving&&locomotion.running))){
    const motionAura=(front:boolean)=>{if(!charm||!charmArt)return;ctx.save();ctx.translate(p.x,p.y);ctx.scale(size/560,size/560);ctx.translate(-256,-512);aura(ctx,charm.id,charmArt,time,front,face);ctx.restore();};
    motionAura(false);drawDirectionalLocomotion(ctx,motionArt,handArt,p,size,weaponId,locomotion,moving,walk??0);motionAura(true);ctx.canvas.dataset.bodyAtlasSprite='false';
    ctx.canvas.dataset.rigReady='true';return true;
   }
  }
  const fan=weaponId==='cloud-folding-fan',fanArt=fan?image('/assets/room/accessories/cloud-fan-grip-v2.png'):null;
  // Decode both views at equip time, before the first turn or footstep.
  const availableProfile=hat?HEAD_PROFILES[hat.id]:undefined,profileArt=availableProfile?image(availableProfile.image):null,headProfile=side?availableProfile:undefined;
  const availableBack=back?BACK_PROFILES[back.id]:undefined,backProfileArt=preparedWearable(availableBack?image(availableBack.image):null);
  const pending=(loadout.heroGender==='girl'&&!girlHead)||!atlas||(outfitAction&&!outfitArt)||(authoredAction&&!authoredArt)||(paintedArmor&&!motionArt)||(paintedCombat&&!combatArt)||(rearArtwork&&!flightRearArt)||(paintedFlute&&!fluteArt)||(!armorWorn&&frontLocomotion&&moving&&FRONT_WALK_OUTFITS[avatar.id]&&!frontArtwork)||(back&&!backArt)||(charm&&!charmArt)||(shoes&&!shoeArt)||(weapon&&!handArt)||(hat&&!hatArt)||(hat&&headwear.has(hat.id)&&!customHat)||(availableProfile&&!profileArt)||(availableBack&&!backProfileArt)||(fan&&!fanArt);
  ctx.canvas.dataset.armorMotionFrame=paintedArmor?String(motionFrame):'';
  ctx.canvas.dataset.rigHandAsset=customWeapon&&!pending?weaponId:'';
  ctx.canvas.dataset.bodyAtlasSprite=String(armorWorn&&!pending);
  const ready=String(!pending);if(ctx.canvas.dataset.rigReady!==ready)ctx.canvas.dataset.rigReady=ready;
  const rearIdentity=heldRearFlight&&!pending?avatar.id:'';if(ctx.canvas.dataset.flightRearArtwork!==rearIdentity)ctx.canvas.dataset.flightRearArtwork=rearIdentity;
  if(frontLocomotion)ctx.canvas.dataset.locomotionView='front';
  if(heldRearFlight)ctx.canvas.dataset.locomotionView='back-flight';
  // A complete painted strike is unchanged between key poses. Do not rebuild
  // the padded character at 60Hz merely because attackTime is counting down.
  // Moving cloth/auras still get continuous redraws and keep their own timing.
  const woodSwing=pose.active&&!authoredAction&&weapon&&isBackCarriedSword(weapon.id);
  const discreteAttack=(authoredAction||outfitAction)&&!back&&!charm&&!movingAttack;
  const animated=(pose.active&&!discreteAttack)||pose.hurt||(!discreteAttack&&((frontLocomotion||rearGround)&&moving))||(!discreteAttack&&armorWorn&&armorMotion>.01)||!!charm||!!(back&&/cape|mantle|shawl|drape/.test(back.id));
  const compositeKey=[avatar.id,atlas?.src,identity?.id,loadout.heroGender,armorWorn,armorCell,frame,face,weaponId,back?.id,charm?.id,hat?.id,shoes?.id,!!authoredFront,heldRearFlight,rearGround,authoredAction?authoredKey:'',authoredIndex,outfitAction,outfitIndex,woodSwing?Math.round(pose.progress*16):0].join('|');
  if(!pending&&atlas&&(animated||!hasFrame||compositeKey!==lastCompositeKey)){
   let hand=HAND_ANCHORS[frame];
   const bodyHands=loadout.bodyHandAnchors||bodyFit?.hands;
   if(armorWorn&&bodyHands)hand=armorHandAnchor(bodyHands,armorView,armorStepping&&(!pose.active||rearGround)?1:0)||hand;
   else if(!rearArtwork&&!paintedFlute)hand=registeredPoseHand(atlas,frame,hand);
   if(!hand||!Number.isFinite(hand.x)||!Number.isFinite(hand.y))hand=HAND_ANCHORS[Number.isInteger(frame)&&frame>=0&&frame<HAND_ANCHORS.length?frame:0];
   pose.handAnchor=hand;
   pose.shoulderAnchor={x:rearGround?hand.x+20:armorWorn?(side?276:190):side?POSE_CENTERS[frame]+20:211,y:229};
   const lowerWalkFrame=walkingFrame(walk??time*4);
   const bodyKey=[avatar.id,atlas.src,identity?.id,loadout.heroGender,armorWorn,armorCell,frame,shoes?.id,fan,paintedFlute,authoredFront?frontArtworkPhase(frontStep??1):'',rearArtwork,paintedArmor?motionFrame:'',motionUrl,movingAttack&&side?lowerWalkFrame:'',armorStepping].join('|');
   // This action paints its complete body straight into the compositor. The
   // base-body canvas is empty, so it MUST NOT be cached under an idle key.
   // Otherwise the next idle frame reuses that empty canvas (weapon only).
   if(authoredAction){b.clearRect(0,0,512,512);lastBodyKey='';}
   else if(paintedArmor&&motionArt){b.clearRect(0,0,512,512);paintedAnchors=drawArmorArtwork(b,paintedCombat&&combatArt?combatArt:motionArt,motionFrame,identity);if(paintedCombat&&moving){b.save();b.beginPath();b.rect(0,350,512,162);b.clip();b.clearRect(0,350,512,162);if(frontLocomotion)drawArmorArtwork(b,motionArt,((Math.floor(walk??time*4)%4)+4)%4,identity);else{b.translate(0,armorStepping?ARMOR_WALK_BASELINE[armorView]:0);sheet(b,atlas,armorCell);}b.restore();}hand=paintedAnchors.hand;pose.handAnchor=hand;lastBodyKey=bodyKey;}
   else if(rearArtwork&&flightRearArt){
    b.clearRect(0,0,512,512);paintedAnchors=drawFlightRear(b,flightRearArt,avatar.id,identity)||undefined;
    if(paintedAnchors)hand=paintedAnchors.hand;
    if(shoeArt)drawShoeLayer(b,shoeArt,0,0);lastBodyKey=bodyKey;
   }
   else if(paintedFlute&&fluteArt){if(bodyKey!==lastBodyKey){b.clearRect(0,0,512,512);
    if(moving){if(authoredFront)drawFrontArtwork(b,authoredFront,frontStep??1,shoeArt,identity);else{sheet(b,atlas,frame);if(shoeArt)drawShoeLayer(b,shoeArt,frame,0);}b.save();b.beginPath();b.rect(0,0,512,350);b.clip();if(side)b.translate(POSE_CENTERS[frame]-240,0);drawFluteArtwork(b,fluteArt,side,identity);b.restore();}
    else{drawFluteArtwork(b,fluteArt,side,identity);if(shoeArt)drawShoeLayer(b,shoeArt,frame,0);}lastBodyKey=bodyKey;}}
   else if(authoredFront){if(bodyKey!==lastBodyKey||!cachedFrontAnchors){b.clearRect(0,0,512,512);cachedFrontAnchors=drawFrontArtwork(b,authoredFront,frontStep??1,shoeArt,identity);lastBodyKey=bodyKey;}paintedAnchors=cachedFrontAnchors;hand=paintedAnchors.hand;}
   else if(bodyKey!==lastBodyKey){
    b.clearRect(0,0,512,512);
    const preparedBody=bodyFrames.get(bodyKey);if(preparedBody)b.drawImage(preparedBody,0,0);else{
    if(armorWorn){b.save();if(armorCell>=3)b.translate(0,ARMOR_WALK_BASELINE[armorView]);sheet(b,atlas,armorCell);b.restore();}
    else sheet(b,atlas,armorCell);
    if(shoeArt)drawShoeLayer(b,shoeArt,frame,EXTRA_ADVENTURE_ATLASES[avatar.id]?20:0);
    if(identity){const region=BASE_HEADS[identity.id]?.[armorCell];if(region)drawCharacterIdentity(b,identity,mappedIdentityRegion(region,0,armorCell>=3?ARMOR_WALK_BASELINE[armorView]:0,1),false);}
    if(fan){b.save();b.globalCompositeOperation='destination-out';b.beginPath();b.ellipse(hand.x,hand.y,16,20,0,0,Math.PI*2);b.fill();b.restore();}
    const layer=document.createElement('canvas');layer.width=layer.height=512;const brush=layer.getContext('2d');if(brush){brush.drawImage(body,0,0);if(bodyFrames.size>=12)bodyFrames.delete(bodyFrames.keys().next().value!);bodyFrames.set(bodyKey,layer);}
    }
    lastBodyKey=bodyKey;
   }
   if(movingAttack&&side&&!paintedArmorAttack&&!authoredAction){b.save();b.beginPath();b.rect(0,365,512,147);b.clip();b.clearRect(0,365,512,147);if(armorWorn){if(armorStepping)b.translate(0,ARMOR_WALK_BASELINE[armorView]);sheet(b,atlas,armorView+(armorStepping?3:0));}else{b.translate(0,19);sheet(b,atlas,lowerWalkFrame);if(shoeArt)drawShoeLayer(b,shoeArt,lowerWalkFrame,EXTRA_ADVENTURE_ATLASES[avatar.id]?20:0);}b.restore();}
   if(authoredFront||rearArtwork)pose.handAnchor=hand;
   ctx.canvas.dataset.characterIdentity=identity?'canonical':'unregistered';
   c.clearRect(0,0,composite.width,composite.height);c.save();c.translate(512,RIG_TOP_PADDING);if(charm&&charmArt)aura(c,charm.id,charmArt,time,false,face);
   c.save();c.translate(256,0);c.scale(authoredAction||outfitAction?(side?face:1):paintedArmorAttack?(frontLocomotion||!side?1:face):rearFlight||armorWorn&&armorView===2?1:side?-face:1,1);c.translate(-(armorWorn||outfitAction?256:POSE_CENTERS[frame]),0);
   const outfitAttachment=(point:Point)=>outfitPose?{x:point.x+(side?512-outfitPose.head.x-POSE_CENTERS[frame]:outfitPose.head.x-POSE_CENTERS[frame]),y:point.y}:gaitAnchor(jointPoint(point,pose));
   const drawBack=()=>{
   c.save();if((paintedArmorAttack||authoredAction||outfitAction)&&!frontLocomotion&&side){c.translate(512,0);c.scale(-1,1);}
   if(back&&side&&availableBack&&backProfileArt){
    const fit=availableBack,scale=Math.min(fit.width/backProfileArt.width,fit.height/backProfileArt.height),w=backProfileArt.width*scale,h=backProfileArt.height*scale,anchor=outfitAttachment({x:POSE_CENTERS[frame]+36,y:fit.anchorY??205}),left=anchor.x-fit.grip[0]*w,top=anchor.y-fit.grip[1]*h;
    if(fit.cloth){for(let row=0;row<24;row++){const t=row/24,flutter=Math.sin(time*(moving?6:2)-t*4)*(moving?7:2)*t*t,follow=pose.active?Math.sin(pose.progress*Math.PI)*10*t:pose.hurt?-6*t:0;c.drawImage(backProfileArt,0,t*backProfileArt.height,backProfileArt.width,backProfileArt.height/24,left+flutter+follow,top+t*h,w,h/24+.6);}}
    else c.drawImage(backProfileArt,left,top,w,h);
   }
   else if(back&&backArt){const fit=backFit(back.id),cape=/cape|mantle|shawl|drape/.test(back.id),cloth=capePlacement(back.id,frame,pose),anchor=heldRearFlight?{x:POSE_CENTERS[frame]+fit.offset,y:fit.top}:outfitPose?outfitAttachment({x:POSE_CENTERS[frame]+(side?35:fit.offset),y:cape?side?183:185:fit.top}):gaitAnchor(cape?cloth.anchor:jointPoint({x:POSE_CENTERS[frame]+(side?48:fit.offset),y:fit.top},pose));c.save();c.translate(anchor.x,anchor.y);c.rotate(cape?0:fit.angle);c.scale(cape?cloth.sideScale:side?fit.side:1,1);const height=cape?cloth.height:fit.height;
    if(cape){for(let row=0;row<32;row++){const t=row/32,y=t*height,flutter=(moving?Math.sin(time*6-t*4)*7:Math.sin(time*2-t*3)*2)*t*t;const follow=pose.active?Math.sin(pose.progress*Math.PI)*12*t:pose.hurt?-8*t:0;c.drawImage(backArt,0,t*backArt.height,backArt.width,backArt.height/32,-cloth.width/2+t*cloth.trail+flutter+follow,y,cloth.width,height/32+.7);}}
    else c.drawImage(backArt,-fit.width/2,0,fit.width,height);c.restore();}c.restore();};
   const drawCarriedSword=()=>{if(stockedWeapon&&handArt&&isBackCarriedSword(stockedWeapon.id)&&!pose.active){const anchor=side?walkingSwordPose(stockedWeapon.id,frame):{x:340,y:193,height:270,angle:Math.PI+.48,widthScale:1};drawSheathedSword(c,stockedWeapon,handArt,{...anchor,...gaitAnchor(anchor)});}};
   if(!heldRearFlight&&!rearGround){drawBack();drawCarriedSword();}
   posed.clearRect(0,0,512,512);if(outfitAction&&outfitArt&&outfitPose){const originalHead=paintedAnchors?.head||{x:POSE_CENTERS[frame],y:side?82:86};paintedAnchors=drawOutfitCombat(posed,outfitArt,avatar.id,outfitIndex,body,originalHead,shoeArt,movingAttack);hand=outfitPose.hand;}else if(authoredAction){/* Complete painted body and weapon are drawn once below. */}else if(heldRearFlight||paintedArmorAttack||paintedArmor&&!pose.active||paintedFlute&&!movingAttack)posed.drawImage(body,0,0);else if(paintedArmor)deformArtwork(posed,body,pose,undefined,undefined,p=>jointPoint(p,pose));else deformArtwork(posed,body,pose,!authoredFront&&frontLocomotion&&moving?(walk??time*4):undefined,armorWorn?armorFrontWalkPoint:frontWalkPoint,movingAttack||rearArtwork&&moving?p=>gaitAnchor(paintedFlute?p:jointPoint(p,pose)):undefined);
   const drawPosedBody=()=>{if(pose.hurt)c.filter='brightness(1.15)';if(authoredAction&&authoredArt&&authoredKey)paintedAnchors=paintAuthoredCombat(c,authoredArt,authoredKey,authoredIndex,movingAttack,walk??time*4,side,drawMeshTriangle,identity);else c.drawImage(posedBody,0,0);c.filter='none';};
   // Facing north puts the held weapon on the far side of the body, not
   // across the visible back. Backpacks remain on the near side afterwards.
   if(!rearGround)drawPosedBody();
   if(!authoredAction&&!paintedFlute&&weapon&&handArt&&(!isBackCarriedSword(weapon.id)||pose.active)){
    const fit=weaponPresentation(weapon.id),grip=outfitPose?hand:heldRearFlight||paintedArmorAttack||paintedArmor&&!pose.active?hand:paintedArmor?jointPoint(hand,pose):gaitAnchor(jointPoint(hand,pose)),angle=outfitPose?outfitPose.angle:rearGround?(fit?.style==='sword'?Math.PI-.2:fit?.style==='cleave'?.22:customWeapon?customWeapon.frontAngle-.45:0)+(pose.active?Math.sin(pose.progress*Math.PI)*.18:0):paintedCombat?armorCombatAngle(!side,motionFrame,pose.gesture):paintedArmorAttack?ARMOR_ATTACK_ANGLES[motionFrame-4]:(customWeapon?(side?customWeapon.sideAngle:customWeapon.frontAngle):fit?(side?fit.side:fit.front):weapon.angle)+(paintedArmor&&!pose.active?0:pose.bladeRotation);c.save();c.translate(grip.x,grip.y);
    if(fan&&fanArt){
     // Register the painted wrist to the sleeve. The open leaf points upward,
     // across the chest in front view, and forward in the walking profile.
     c.translate(0,-12);c.rotate((side?-.12:.12)+(pose.active?pose.arm*.95:0));c.scale(side?1:-1,1);
     const w=150,h=w*fanArt.height/fanArt.width;c.drawImage(fanArt,-.858*w,-.775*h,w,h);
    }
    else{const t=pose.progress, ease=(x:number)=>{const u=Math.min(1,Math.max(0,x));return u*u*(3-2*u);}, dir=rearGround||side&&!outfitAction?-1:1;
                    // The source blade points up and slightly right. Start above the wrist,
                    // sweep past horizontal, and finish below it, independent of carry angle.
                    const chop=-.4+dir*(-.48+.48*ease(t/.23)+2.45*ease((t-.23)/.39)-.12*ease((t-.70)/.30));c.rotate(woodSwing?chop:angle);const h=weaponRenderHeight(weapon.id,weapon.height,customWeapon?.height),crop=customWeapon?.crop,w=h*(crop?crop[2]/crop[3]:handArt.width/handArt.height),g=paintedCombat&&pose.gesture==='flute'?[.5,side?.08:.15]:customWeapon?.grip||fit?.grip||weapon.grip;if(crop){c.shadowColor='#244746aa';c.shadowBlur=7;c.shadowOffsetY=2;c.drawImage(handArt,...crop,-g[0]*w,-g[1]*h,w,h);}else c.drawImage(handArt,-g[0]*w,-g[1]*h,w,h);}c.restore();
    // Reuse the ALREADY posed fist, not a separately rotated copy of the old
    // standing hand. This removes the double wrist on moving attacks.
    if(!fan){c.save();c.beginPath();clipHoldingHand(c,grip.x,grip.y);if(outfitPose)clipHoldingHand(c,outfitPose.support.x,outfitPose.support.y);c.clip();c.drawImage(posedBody,0,0);c.restore();}
   }
   if(rearGround)drawPosedBody();
   if(heldRearFlight||rearGround){drawBack();drawCarriedSword();}
if(hat&&hatArt){const paintedHead=paintedAnchors?.head,center=paintedHead?(authoredAction||outfitAction||paintedArmorAttack||heldRearFlight||paintedFlute?paintedHead:gaitAnchor(jointPoint(paintedHead,pose))):gaitAnchor(headAnchor(frame,pose));c.save();if((paintedArmorAttack||authoredAction||outfitAction)&&!frontLocomotion&&side){c.translate(center.x*2,0);c.scale(-1,1);}if(headProfile&&profileArt){const scale=Math.min(headProfile.width/profileArt.width,headProfile.height/profileArt.height),w=profileArt.width*scale,h=profileArt.height*scale;c.drawImage(profileArt,center.x+headProfile.offsetX-w/2,center.y+headProfile.bottom-h,w,h);}else if(hat.id==='leaf-headband'||hat.id==='cloud-crown'){const row=hat.id==='cloud-crown'?1:0;c.drawImage(hatArt,side?640:0,row*640,640,640,center.x-76,center.y-132,152,152);}else if(hat.id==='moon-tiara'||hat.id==='phoenix-circlet'){const w=hatArt.width/2,h=hatArt.height/2;c.drawImage(hatArt,side?w:0,hat.id==='moon-tiara'?0:h,w,h,center.x-71,center.y-66,142,71);}else headwear.draw(c,hat.id,center.x,center.y,138,side,Infinity,.12);c.restore();}
   c.restore();if(charm&&charmArt)aura(c,charm.id,charmArt,time,true,face);c.restore();hasFrame=true;lastCompositeKey=animated?'':compositeKey;
  }
  if(!hasFrame)return false;
  if(ctx.canvas.dataset.rigAudit==='true'){
   // QA only: detect clipped artwork without adding readbacks to gameplay.
   let clipped=false;const width=composite.width,height=composite.height;for(const[x,y,w,h]of [[0,0,2,height],[width-2,0,2,height],[0,0,width,2],[0,height-2,width,2]]){const bytes=c.getImageData(x,y,w,h).data;for(let i=3;i<bytes.length;i+=4)if(bytes[i]>32){clipped=true;break;}}
   ctx.canvas.dataset.rigClipped=String(clipped);
  }
  const scale=size/560,baseline=RIG_TOP_PADDING+(armorWorn?512:frame>=3?493:512);ctx.save();ctx.translate(p.x+(armorWorn?armorImpactOffset(hurt,face)*scale:0),p.y);ctx.scale(scale,scale);
  ctx.drawImage(composite,-768,-baseline);ctx.restore();
  lastTime=time;return true;
 };
}
