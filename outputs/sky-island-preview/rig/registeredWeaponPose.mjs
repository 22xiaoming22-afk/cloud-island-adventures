import {articulatedHandTarget, articulatedSleeve, equipmentGesture, equipmentReach, equipmentUpperShift, equipmentWrist, usesWoodenSwordChop} from './equipmentAction.mjs';

const clamp=(n)=>Math.max(0,Math.min(1,n));
const ease=(n)=>{const p=clamp(n);return p*p*(3-2*p);};
const limit=(v,range)=>Math.max(-range,Math.min(range,v));

// Wardrobe paintings contain the arm and clothing in a single layer.
// Only the explicitly preserved trident pose continues to use the sleeve mesh.
export const usesRigidWeaponBody = id => !!id && id !== 'cloud-trident';

// Spell props keep the painted grip intact. Their effect communicates the
// action; rotating a cut-out sleeve is not an authored casting pose.
export const usesCalmCasting = id => ['cast', 'carry'].includes(equipmentGesture(id));

// Blue robe prototype: rotate the complete painted arm from its shoulder,
// not a 45px cuff from the elbow. The sword uses this exact transformed fist.
export function woodenShoulderPose(id,progress,hand,shoulder,center,side,rear=false){
 if(!usesWoodenSwordChop(id))return null;
 const p=clamp(progress),weight=ease(p/.24)*(1-ease((p-(rear?.65:.32))/(rear?.30:.58)));
 if(weight<.004)return null;
 const pivot={x:shoulder.x,y:Math.max(221,shoulder.y)},dx=hand.x-pivot.x,dy=hand.y-pivot.y;
 const length=Math.hypot(dx,dy);
 if(length<45||length>165||dy<25)return null;
 const ux=dx/length,uy=dy/length;
 const rim=(along,across)=>[pivot.x+ux*along-uy*across,Math.max(212,Math.min(364,pivot.y+uy*along+ux*across))];
 const polygon=[rim(-5,-15),rim(-5,15),rim(length+15,17),rim(length+15,-17)];
 // Front/rear arms rise outwards on their own side of the torso, rather
 // than rotating across the face. Both use the painted shoulder and fist.
 const target=side?Math.PI+.12:hand.x<center?Math.PI*1.5:-Math.PI/2;
 const angle=(target-Math.atan2(dy,dx))*weight,c=Math.cos(angle),s=Math.sin(angle);
 return {pivot,angle,polygon,grip:{x:pivot.x+dx*c-dy*s,y:pivot.y+dx*s+dy*c},guard:[0,512],repair:Math.abs(hand.x-center)<44?36:0};
}

// Tip direction in screen space: a north strike hits north, south hits south.
// Project only the blade's swing into depth; do not mirror the character.
export function woodenDepthStroke(progress,rear){
 const p=clamp(progress),cut=ease((p-.24)/.26),recover=ease((p-.72)/.28);
 const start=rear?Math.PI/2:-Math.PI/2,contact=-start;
 const travel=cut*(1-recover);
 return {direction:start+(contact-start)*travel,width:1-.65*Math.sin(Math.PI*travel)};
}

// Fade only decorative layers during a grounded strike. Never resize or
// reposition equipment to expose the grip, and preserve the trident path.
export function attackDecorationOpacity(id,progress,active,rear=false){
 if(!active||!usesRigidWeaponBody(id)||!Number.isFinite(progress))return {aura:1,back:1};
 const p=clamp(progress),weight=ease(p/.22)*(1-ease((p-.65)/.35));
 return {aura:1-.42*weight,back:rear?1-.30*weight:1};
}

// The weapon turns from the existing painted grip. In the back view the
// axe starts beside the body, lifts, chops outside the shoulder, then returns.
export function rigidWeaponWrist(id, progress, side, rear){
 if(usesCalmCasting(id))return 0;
 if(!usesRigidWeaponBody(id))return equipmentWrist(id,progress,side);
 const kind=equipmentGesture(id),p=clamp(progress);
 if(id==='mist-flower-sword'||id==='sky-seal-sword'){
  // These quest blades are painted pointing upward, unlike carried wooden
  // swords. Give them their own downward cut and keep the tip down through
  // follow-through instead of reusing the short wrist flick.
  return (.12*ease(p/.25)-2.04*ease((p-.25)/.25))*(1-ease((p-.67)/.33));
 }
 if(id==='jade-training-axe' && rear){
  const p=clamp(progress);
  return .55*ease(p/.27)-.90*ease((p-.27)/.25)+.35*ease((p-.58)/.42);
 }
 if(id==='jade-flute'){
  // Keep the held flute with the painted hand, not a detached cuff lifted
  // toward the face. The wrist gives a short cue and then settles.
  const p=clamp(progress);
  const hold=ease(p/.27)*(1-ease((p-.62)/.38));
  return hold*(rear?-.20:side?.40:.28);
 }
 if(equipmentGesture(id)==='cast'){
  const p=clamp(progress);
  if(id==='lotus-wand'&&side){
   // The long flower tip points toward the target, not back across the face.
   return (.10*ease(p/.25)-1.02*ease((p-.25)/.22))*(1-ease((p-.62)/.38));
  }
  return (.16*ease(p/.25)-.53*ease((p-.25)/.22))*(1-ease((p-.50)/.50));
 }
 if(id==='bamboo-butterfly-net'){
  // A long net needs a forward sweep rather than a small fan wrist flick.
  return (-.15*ease(p/.25)-(side?1.50:.70)*ease((p-.25)/.22))*(1-ease((p-.62)/.38));
 }
 if(kind==='sweep'&&id!=='cloud-folding-fan'){
  return p<=.46?equipmentWrist(id,p,side):equipmentWrist(id,.46,side)*(1-ease((p-.60)/.40));
 }
 if(kind==='cleave'||kind==='thrust'){
  // Keep the contact orientation while the elbow follows through. The old
  // decay started at contact and immediately lifted long tools across faces.
  const hold=kind==='cleave'?.65:.69;
  return p<=.46?equipmentWrist(id,p,side):equipmentWrist(id,.46,side)*(1-ease((p-hold)/(1-hold)));
 }
 if(kind==='shake'){
  const envelope=ease(p/.16)*(1-ease((p-.70)/.30));
  const amplitude=id==='amber-bell-staff'?.07:id==='crystal-tuning-fork'?.09:.18;
  return Math.sin(p*Math.PI*4)*amplitude*envelope;
 }
 if(kind==='carry')return .055*Math.sin(p*Math.PI*2)*ease(p/.16)*(1-ease((p-.65)/.35));
 return equipmentWrist(id,progress,side);
}

// The action timing comes from the corresponding weapon (chop, point, heavy
// drop, cast, etc). The complete body is rotated about its ground registration.
// No skew, squash, two-piece torso or zoom during anticipation and contact.
export function registeredWeaponLean(id,progress,facing){
 const shift=equipmentUpperShift(id,progress,facing);
 const side=facing==='left'||facing==='right';
 const lead=side?shift.x/395:shift.y/470;
 return limit(lead,usesWoodenSwordChop(id)?.103:.086);
}

// Screen-space rotation of the complete figure about its planted feet.
// Hit timing differs by weapon; a spell cue doesn't share a sword lunge.
export function groundedWeaponLean(id,progress,facing){
 if(!usesRigidWeaponBody(id))return registeredWeaponLean(id,progress,facing);
 const p=clamp(progress),kind=equipmentGesture(id),side=facing==='left'||facing==='right';
 const sign=facing==='left'||facing==='back'?-1:1;
 if(kind==='slash'||kind==='cleave'){
  const heavy=kind==='cleave',start=heavy?.31:.28,contact=heavy?.53:.48,end=heavy?.85:.80;
  const hit=ease((p-start)/(contact-start))*(1-ease((p-contact)/(end-contact)));
  const angle=side?(heavy?.086:.092):heavy?.052:.056;
  // Anticipation precedes the wooden sword's forward cut. Rotate the complete
  // figure around the feet; never scale the head or stretch the waist.
  // North/south views need the same preparation/contact/recovery rhythm.
  // Previously they stayed upright until contact, leaving only the cuff
  // visibly animated. Keep the whole painting rigid and its feet registered.
  const anticipation=side
   ? usesWoodenSwordChop(id)? .018*ease((p-.04)/.18)*(1-ease((p-.22)/.18)):0
   : (heavy?.022:.018)*ease((p-.04)/.18)*(1-ease((p-.22)/.18));
  return sign*(angle*hit-anticipation);
 }
 if(kind==='sweep'){
  if(side)return 0;
  // Front/back gestures rock across the screen, not toward the target.
  const follow=ease((p-.24)/.24)*(1-ease((p-.52)/.36));
  const load=ease(p/.20)*(1-ease((p-.20)/.27));
  return -sign*(.024*follow-.010*load);
 }
 return 0;
}

// A cuff can be posed only when its painted wrist clears the chest. Other
// cells have no independently drawable sleeve; keep that painting intact.
export function paintedForearmPose(id,progress,hand,shoulder,center,rear,side=false){
 if(usesCalmCasting(id))return null;
 if(!usesRigidWeaponBody(id)||hand.y<260||hand.y>350)return null;
 // Walking side cells swing the wrist behind the torso. They are still
 // profile views: using the front-view outward pivot sends the sword
 // backwards and suppresses the visible lift every other walking frame.
 const profile=side;
 if(!profile&&Math.abs(hand.x-center)<44)return null;
 const p=clamp(progress),kind=equipmentGesture(id),outside=profile?-1:Math.sign(hand.x-center);
 const bell=(start,peak,end)=>ease((p-start)/(peak-start))*(1-ease((p-peak)/(end-peak)));
 let cue;
 switch(kind){
  case 'slash':
   // A sword needs a lifted forearm through the cut. The old two small
   // pulses lowered the fist before blade contact, making it a wrist flick.
   cue=usesWoodenSwordChop(id)
    ? (side?1.78:1.30)*ease(p/.24)*(1-ease((p-.32)/.58))
    : .92*bell(0,.25,.49)+.25*bell(.37,.53,1);
   break;
  case 'cleave':
   if(id==='bamboo-training-mallet'){
    const wind=ease(p/.22),drop=ease((p-.22)/.25),release=ease((p-.60)/.38);
    cue=(1.70*wind*(1-drop)+(rear?.90:.57)*drop)*(1-release);
   }else cue=.68*bell(0,.30,.50)+.28*bell(.37,.52,1);
   break;
  case 'thrust': cue=.66*ease((p-.13)/.31)*(1-ease((p-.69)/.31));break;
  case 'sweep': cue=.60*bell(.08,.47,.96);break;
  case 'cast': cue=.57*bell(.02,.48,.96);break;
  case 'flute': cue=.70*bell(0,.38,1);break;
  case 'beat': cue=.59*bell(0,.23,.55)+.29*bell(.41,.60,.91);break;
  case 'shake': cue=.41*bell(.02,.25,.87)+(id==='amber-bell-staff'?.04:.11)*Math.sin(4*Math.PI*p)*bell(0,.46,1);break;
  case 'carry': cue=.28*bell(.06,.45,.96);break;
  default: return null;
 }
 if(Math.abs(cue)<.004)return null;
 if(profile){
  // Profile fists overlap the coat. Keep this a separate rigid forearm,
  // never the old full-torso mesh. A matching strip behind the sleeve fills
  // its vacated area; the head, waist and gait are not transformed.
  const pivot={x:hand.x+5,y:hand.y-45},angle=cue;
  const dx=hand.x-pivot.x,dy=hand.y-pivot.y,c=Math.cos(angle),s=Math.sin(angle);
  const polygon=[[pivot.x-12,pivot.y-7],[pivot.x+12,pivot.y-7],
   [hand.x+15,hand.y+15],[hand.x-15,hand.y+15]];
  return {pivot,angle,polygon,grip:{x:pivot.x+dx*c-dy*s,y:pivot.y+dx*s+dy*c},guard:[0,512],repair:Math.abs(hand.x-center)<44?36:0};
 }
 const local=x=>Math.max(28,outside*(x-center));
 const pivot={x:center+outside*local(hand.x*.78+shoulder.x*.22),y:hand.y-47};
 const dx=hand.x-pivot.x,dy=hand.y-pivot.y;
 // The north-facing weapon is drawn behind the coat. Lead its cuff outward
 // in the same direction as the visible sleeve, rather than under the cape.
 const angle=-outside*cue,c=Math.cos(angle),s=Math.sin(angle);
 const grip={x:pivot.x+dx*c-dy*s,y:pivot.y+dx*s+dy*c};
 const edge=(x,y)=>[center+outside*local(x),y];
 const polygon=[
  edge(pivot.x-10,pivot.y-10),edge(pivot.x+10,pivot.y-10),
  edge(hand.x+18,hand.y-12),edge(hand.x+17,Math.min(364,hand.y+18)),
  edge(hand.x-17,Math.min(364,hand.y+18)),edge(hand.x-18,hand.y-12),
 ];
 return {pivot,grip,angle,polygon,guard:outside<0?[0,center-24]:[center+24,512-center-24]};
}

// No mesh or scaling: the layer keeps its original pixels. The polygon never
// cuts the protected torso, and the top of the cuff overlaps its elbow seam.
export function paintRegisteredForearm(ctx,source,pose){
 const trace=()=>{ctx.beginPath();pose.polygon.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();};
 const xs=pose.polygon.map(point=>point[0]),ys=pose.polygon.map(point=>point[1]);
 const x=Math.floor(Math.min(...xs)),y=Math.floor(Math.min(...ys));
 const w=Math.ceil(Math.max(...xs))-x,h=Math.ceil(Math.max(...ys))-y;
 ctx.save();
 ctx.globalCompositeOperation='destination-out';trace();ctx.fill();ctx.restore();
 if(pose.repair){
  ctx.save();trace();ctx.clip();
  ctx.drawImage(source,x+pose.repair,y,w,h,x,y,w,h);
  ctx.restore();
 }
 ctx.save();
 ctx.beginPath();ctx.rect(pose.guard[0],0,pose.guard[1],365);ctx.clip();
 ctx.translate(pose.pivot.x,pose.pivot.y);ctx.rotate(pose.angle);
 ctx.translate(-pose.pivot.x,-pose.pivot.y);trace();ctx.clip();
 ctx.drawImage(source,x,y,w,h,x,y,w,h);ctx.restore();
 return pose.grip;
}

export function mapRegisteredSleeve(p,shoulder,hand,target){
 if(p.y<211||p.y>=365)return p;
 const vx=hand.x-shoulder.x,vy=hand.y-shoulder.y;
 const t=clamp(((p.x-shoulder.x)*vx+(p.y-shoulder.y)*vy)/(vx*vx+vy*vy||1));
 const distance=Math.hypot(p.x-shoulder.x-t*vx,p.y-shoulder.y-t*vy);
 const mask=(1-ease((distance-16)/12))*ease((p.y-shoulder.y+3)/32)*(1-ease((p.y-hand.y-15)/14));
 if(mask<.0001)return p;
 const moved=articulatedSleeve(p,hand,shoulder,target);
 return {x:p.x+(moved.x-p.x)*mask,y:p.y+(moved.y-p.y)*mask};
}

export function createRegisteredWeaponSleeves(pose,hand,shoulder){
 const side=pose.frame>=2,kind=equipmentGesture(pose.weapon);
 const profileThrust=side&&!pose.rear&&kind==='thrust';
 // The far hand is hidden in the original profile art. A notional far
 // anchor must not pull the visible arm and the spear back into the chest.
 let grip;
 if(pose.rear&&pose.weapon==='cloud-trident'){
  // North projects away from the camera: flex the elbow and lift the
  // painted fist, leaving shoulder and torso planted. The shaft uses grip too.
  const p=pose.progress,send=ease((p-.20)/.26)*(1-ease((p-.60)/.38));
  const gather=ease(p/.16)*(1-ease((p-.16)/.12));
  const rise=Math.max(0,Math.min(66,hand.y-shoulder.y-12));
  grip={x:hand.x-8*send,y:hand.y+6*gather-rise*send};
 }else if(profileThrust){
  const reach=equipmentReach(pose.weapon,pose.progress,true),dx=hand.x+reach.x-shoulder.x,dy=hand.y+reach.y-shoulder.y;
  const radius=Math.hypot(hand.x-shoulder.x,hand.y-shoulder.y)*1.035,ratio=Math.min(1,radius/(Math.hypot(dx,dy)||1));
  grip={x:shoulder.x+dx*ratio,y:shoulder.y+dy*ratio};
 }else grip=articulatedHandTarget(pose,hand,shoulder);
 const paired=!pose.rear&&!profileThrust&&(kind==='thrust'||kind==='cleave');
 const far=side?{x:303,y:320}:{x:370,y:332},farShoulder=side?{x:303,y:236}:{x:342,y:236};
 const hold=ease(pose.progress/.27)*(1-ease((pose.progress-.63)/.37));
 const angle=pose.supportAngle??0;
 const support={x:far.x+limit(grip.x-Math.sin(angle)*36-far.x,24)*hold,
  y:far.y+limit(grip.y+Math.cos(angle)*36-far.y,28)*hold};
 return {grip,map(point){
  const near=mapRegisteredSleeve(point,shoulder,hand,grip);
  return near===point&&paired&&point.x>far.x-24?mapRegisteredSleeve(point,farShoulder,far,support):near;
 }};
}

export function drawRegisteredBody(ctx,body,left,top,angle){
 ctx.save();
 ctx.rotate(angle);
 ctx.drawImage(body,left,top);
 ctx.restore();
}
