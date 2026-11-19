import {weaponPresentation} from './weaponPresentation';

type Point={x:number;y:number};
export type EquipmentGesture='slash'|'cleave'|'thrust'|'sweep'|'cast'|'flute'|'beat'|'shake'|'carry';
export function equipmentGesture(id:string):EquipmentGesture{
 const style=weaponPresentation(id)?.style;
 if(/flute/.test(id))return 'flute';
 if(/drum|tambourine/.test(id))return 'beat';
 if(/bell|rattle|maraca|rain-stick|tuning-fork/.test(id))return 'shake';
 if(style==='carry')return 'carry';
 if(/sword|blade/.test(id)||id==='practice')return 'slash';
 if(style==='cleave'||/axe|hammer|mallet|paddle/.test(id))return 'cleave';
 if(style==='thrust'||/trident|staff|rake|pole/.test(id))return 'thrust';
 if(style==='sweep'||/fan|whisk|net|pinwheel|ribbon|brush/.test(id))return 'sweep';
 return 'cast';
}
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};
export const usesWoodenSwordChop=(id:string)=>id==='practice'||id==='wooden-spirit-sword';
const attackFrameStarts=[0,.09,.23,.37,.46,.57,.73,.88];
const attackFramePoses=[0,.12,.28,.39,.46,.60,.76,.93];
// The gameplay clock remains continuous; only the presentation is sampled.
export function equipmentAttackFrame(progress:number){
 let index=0;
 while(index+1<attackFrameStarts.length&&progress+1e-8>=attackFrameStarts[index+1])index++;
 return {index,progress:attackFramePoses[index]};
}
// Wrist offset and blade direction are authored together. The body atlas faces
// left in profile, so the compositor mirrors both exactly once for right.
const chopKeys=[
 // The sword is sheathed before input. Its first visible pose already
 // points up; a low carry-to-high sweep reads as an upward attack.
 [0,0,0,-.76], [.28,-32,-76,-.96], [.46,-46,-30,-2.47],
 [.60,-49,-10,-3.18], [1,0,0,-3.18],
];
export function woodenSwordChop(progress:number,rear=false){
 const p=clamp(progress);let i=1;
 while(i<chopKeys.length-1&&p>chopKeys[i][0])i++;
 const [start,x,y,angle]=chopKeys[i-1],[end,toX,toY,toAngle]=chopKeys[i];
 const t=ease((p-start)/(end-start));
 return{x:(x+(toX-x)*t)*(rear?.84:1),y:(y+(toY-y)*t)*(rear?.8:1),angle:angle+(toAngle-angle)*t};
}
// Only the separately composited forearm rotates. The wrist/grip is the very
// same rigid transform as the painted cuff; no attack mesh can fold the robe.
export function woodenForearm(progress:number,hand:Point,shoulder:Point){
 const p=clamp(progress),angle=p<.28?1.27*ease(p/.28):p<.60?1.27-1.09*ease((p-.28)/.32):.18*(1-ease((p-.60)/.40));
 const vx=hand.x-shoulder.x,vy=hand.y-shoulder.y;
 const pivot={x:shoulder.x+vx*.48,y:shoulder.y+vy*.48};
 const dx=hand.x-pivot.x,dy=hand.y-pivot.y,length=Math.hypot(dx,dy)||1;
 const grip={x:pivot.x+dx*Math.cos(angle)-dy*Math.sin(angle),y:pivot.y+dx*Math.sin(angle)+dy*Math.cos(angle)};
 return{pivot,grip,angle,along:{x:dx/length,y:dy/length},length};
}
// Anticipation and follow-through are shared across facings. The caller
// projects this onto screen space without moving the character's ground point.
export function woodenStrikeWeight(progress:number){
 const p=clamp(progress);
 if(p<.28)return -.18*ease(p/.28);
 if(p<.56)return -.18+1.18*ease((p-.28)/.28);
 return 1-ease((p-.56)/.44);
}
export function woodenUpperShift(progress:number,facing:'left'|'right'|'front'|'back'){
 const p=clamp(progress);
 const weight=p<.28?-.34*ease(p/.28):p<.52?-.34+1.34*ease((p-.28)/.24):1-ease((p-.52)/.48);
 return {x:weight*(facing==='left'?-42:facing==='right'?42:facing==='back'?-12:12),y:weight*(facing==='back'?-17:facing==='front'?16:3)};
}
type StrikeProfile=readonly [windup:number,contact:number,recoil:number,sideLead:number,depthLead:number,sway:number,drop:number];
const walkingStrikeProfiles:Record<EquipmentGesture,StrikeProfile>={
 slash:[.25,.50,.26,34,15,9,4],cleave:[.32,.56,.35,28,20,6,8],
 thrust:[.22,.45,.28,33,23,0,0],sweep:[.23,.50,.19,24,12,8,2],
 cast:[.29,.48,.16,18,11,4,-2],flute:[.26,.42,.10,7,5,2,-3],
 beat:[.25,.48,.22,12,8,3,5],shake:[.22,.46,.11,8,6,3,-1],
 carry:[.25,.50,.10,5,4,0,2],
};
// The torso follows the item action; front/back thrust stays on its axis.
// Amounts are atlas pixels; the display size and foot origin are unchanged.
export function equipmentUpperShift(id:string,progress:number,facing:Parameters<typeof woodenUpperShift>[1]):Point{
 if(usesWoodenSwordChop(id))return woodenUpperShift(progress,facing);
 const [windup,contact,recoil,sideLead,depthLead,sway,drop]=walkingStrikeProfiles[equipmentGesture(id)],p=clamp(progress);
 const amount=p<windup?-recoil*ease(p/windup):p<contact?-recoil+(1+recoil)*ease((p-windup)/(contact-windup)):1-ease((p-contact)/(1-contact));
 const side=facing==='left'||facing==='right';
 return {x:amount*(facing==='left'?-sideLead:facing==='right'?sideLead:facing==='back'?-sway:sway),
  y:amount*(side?drop:facing==='back'?-depthLead:depthLead)};
}
// Return to the exact carry pose. No accumulated rotation at the next strike.
function curve(p:number,a:Point,b:Point,c:Point){
 const phase=p<.27?ease(p/.27):p<.46?ease((p-.27)/.19):ease((p-.46)/.54);
 const from=p<.27?{x:0,y:0}:p<.46?a:b,to=p<.27?a:p<.46?b:c;
 return{x:from.x+(to.x-from.x)*phase,y:from.y+(to.y-from.y)*phase};
}
export function equipmentReach(id:string,p:number,side:boolean):Point{
 const kind=equipmentGesture(id);
 const poses:Record<EquipmentGesture,[Point,Point,Point]>={
  slash:[{x:side?-25:-18,y:-78},{x:side?84:64,y:side?-50:-36},{x:0,y:0}],
  cleave:[{x:side?-20:-12,y:-88},{x:side?65:45,y:-12},{x:0,y:0}],
  thrust:[{x:-22,y:-12},{x:side?92:36,y:side?-48:-46},{x:0,y:0}],
  sweep:[{x:-30,y:-56},{x:side?75:64,y:-40},{x:0,y:0}],
  cast:[{x:4,y:-35},{x:side?64:30,y:-62},{x:0,y:0}],
  flute:[{x:side?25:65,y:-90},{x:side?25:65,y:-90},{x:0,y:0}],
  beat:[{x:side?8:18,y:-27},{x:side?20:23,y:-19},{x:0,y:0}],
  shake:[{x:5,y:-32},{x:side?23:18,y:-35},{x:0,y:0}],
  carry:[{x:0,y:-10},{x:8,y:-16},{x:0,y:0}],
 };
 const offset=curve(clamp(p),...poses[kind]);
 // Legacy profile cells face LEFT. Right-facing gameplay mirrors the entire
 // rig later; reversing only the weapon made casts swing behind the wearer.
 return{x:side?-offset.x:offset.x,y:offset.y};
}
export function equipmentWrist(id:string,p:number,side:boolean){
 const kind=equipmentGesture(id),lift=ease(p/.27),release=ease((p-.27)/.19),settle=1-ease((p-.46)/.54);
 const base=weaponPresentation(id),carryAngle=side?base?.side||0:base?.front||0;
 const arcs:Record<EquipmentGesture,number>={slash:-.30*lift-.65*release,cleave:(-.25-carryAngle)*lift+((side?-1.2:-.95)+.25)*release,thrust:side?(-Math.PI/2-carryAngle)*release:-.55*release,sweep:-.35*lift-.48*release,cast:-.20*release,flute:.02*lift,beat:.20*lift-.28*release,shake:Math.sin(p*Math.PI*4)*.18,carry:0};
 return arcs[kind]*settle;
}
type BonePose={handAnchor?:Point;shoulderAnchor?:Point;frame:number;progress:number;weapon?:string;active:boolean;supportAngle?:number;rear?:boolean};
export function constrainSharedGrip(target:Point,near:Point,shoulder:Point,side:boolean,angle:number){
 const far=side?{x:303,y:320}:{x:370,y:332},farShoulder=side?{x:303,y:236}:{x:342,y:236};
 const offset={x:-Math.sin(angle)*36,y:Math.cos(angle)*36};
 const circles=[{center:shoulder,radius:Math.hypot(near.x-shoulder.x,near.y-shoulder.y)*1.035},
  {center:{x:farShoulder.x-offset.x,y:farShoulder.y-offset.y},radius:Math.hypot(far.x-farShoulder.x,far.y-farShoulder.y)}];
 let result={...target};
 // Project the PRIMARY grip into both arms' reach, instead of independently
 // clipping the support hand and leaving it visibly off the shared shaft.
 for(let i=0;i<16;i++)for(const {center,radius}of circles){const dx=result.x-center.x,dy=result.y-center.y,d=Math.hypot(dx,dy)||1;if(d>radius)result={x:center.x+dx*radius/d,y:center.y+dy*radius/d};}
 return result;
}
export function articulatedHandTarget(pose:BonePose,hand:Point,shoulder:Point){
 const wood=usesWoodenSwordChop(pose.weapon||'practice');
 const offset=wood?woodenSwordChop(pose.progress,pose.rear):equipmentReach(pose.weapon||'practice',pose.progress,pose.frame>=2);
 // The visible rear wrist sits left of the torso. A frontal cast offset drove
 // it inward and hid the whole held item behind the back. Extend outward.
 if(pose.rear&&!wood){
  const thrust=equipmentGesture(pose.weapon||'practice')==='thrust';
  if(thrust){const axial=curve(clamp(pose.progress),{x:0,y:10},{x:0,y:-57},{x:0,y:0});offset.x=0;offset.y=axial.y;}
  else{offset.x=-Math.abs(offset.x)*.25;offset.y*=.25;}
 }
 // Rear artwork exposes one wrist. Frontal mouth/second-hand constraints
 // must not pull that wrist across the spine toward an invisible front grip.
 if(pose.rear){
  const target={x:hand.x+offset.x,y:hand.y+offset.y},dx=target.x-shoulder.x,dy=target.y-shoulder.y;
  const length=Math.hypot(dx,dy)||1,max=Math.hypot(hand.x-shoulder.x,hand.y-shoulder.y)*1.035,ratio=Math.min(1,max/length);
  return{x:shoulder.x+dx*ratio,y:shoulder.y+dy*ratio};
 }
 // Registered hands differ across outfits. A relative offset left some
 // recorders beside the shoulder. An end-blown flute has one mouth-space
 // target; blend there and back, then apply the same bounded arm solver.
 const hold=ease(pose.progress/.27)*(1-ease((pose.progress-.63)/.37));
 const kind=equipmentGesture(pose.weapon||'practice');
 let target=kind==='flute'?{x:hand.x+((pose.frame>=2?208:274)-hand.x)*hold,y:hand.y+(229-hand.y)*hold}:{x:hand.x+offset.x,y:hand.y+offset.y};
 if(kind==='thrust'||kind==='cleave'){
  const shared=constrainSharedGrip(target,hand,shoulder,pose.frame>=2,pose.supportAngle??0);
  target={x:target.x+(shared.x-target.x)*hold,y:target.y+(shared.y-target.y)*hold};
 }
 const dx=target.x-shoulder.x,dy=target.y-shoulder.y,length=Math.hypot(dx,dy)||1,max=Math.hypot(hand.x-shoulder.x,hand.y-shoulder.y)*1.035;
 const ratio=Math.min(1,max/length);return{x:shoulder.x+dx*ratio,y:shoulder.y+dy*ratio};
}
// A two-bone sleeve, with the wrist as a hard constraint. Pixels outside the
// sleeve keep their original position: faces, skirts and hips cannot stretch.
export function articulatedSleeve(point:Point,hand:Point,shoulder:Point,target:Point){
 if(Math.hypot(target.x-hand.x,target.y-hand.y)<1e-8)return{...point};
 const sourceElbow={x:(shoulder.x+hand.x)/2-5,y:(shoulder.y+hand.y)/2},l1=Math.hypot(sourceElbow.x-shoulder.x,sourceElbow.y-shoulder.y),l2=Math.hypot(hand.x-sourceElbow.x,hand.y-sourceElbow.y);
 const dx=target.x-shoulder.x,dy=target.y-shoulder.y,d=Math.max(1,Math.min(l1+l2-.01,Math.hypot(dx,dy))),a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a)),u={x:dx/(Math.hypot(dx,dy)||1),y:dy/(Math.hypot(dx,dy)||1)},elbow={x:shoulder.x+u.x*a-u.y*h,y:shoulder.y+u.y*a+u.x*h};
 const segments=[[shoulder,sourceElbow,shoulder,elbow],[sourceElbow,hand,elbow,target]];
 const mapped:Point[]=[],distances:number[]=[];
 for(const [s,e,t,v]of segments){const vx=e.x-s.x,vy=e.y-s.y,len=Math.hypot(vx,vy)||1,q=Math.max(0,Math.min(1,((point.x-s.x)*vx+(point.y-s.y)*vy)/(len*len))),distance=Math.hypot(point.x-s.x-vx*q,point.y-s.y-vy*q),angle=Math.atan2(v.y-t.y,v.x-t.x)-Math.atan2(vy,vx),px=point.x-s.x,py=point.y-s.y;
  mapped.push({x:t.x+px*Math.cos(angle)-py*Math.sin(angle),y:t.y+px*Math.sin(angle)+py*Math.cos(angle)});distances.push(distance);
 }
 // Blend the two bones across the elbow. Selecting whichever bone happened
 // to be closest made adjacent pixels jump between unrelated transforms,
 // folding sleeves and opening a sharp seam while the wrist moved.
 const axis={x:hand.x-shoulder.x,y:hand.y-shoulder.y},along=((point.x-shoulder.x)*axis.x+(point.y-shoulder.y)*axis.y)/(axis.x*axis.x+axis.y*axis.y||1),blend=ease((along-.30)/.40);
 const best={distance:Math.min(...distances),x:mapped[0].x+(mapped[1].x-mapped[0].x)*blend,y:mapped[0].y+(mapped[1].y-mapped[0].y)*blend};
 const handDistance=Math.hypot(point.x-hand.x,point.y-hand.y),weight=Math.max(1-ease((best.distance-13)/15),1-ease((handDistance-26)/14));
 if(point.y<shoulder.y-19||point.y>hand.y+40)return{...point};
 if(handDistance<=26){const angle=Math.atan2(target.y-elbow.y,target.x-elbow.x)-Math.atan2(hand.y-sourceElbow.y,hand.x-sourceElbow.x),x=point.x-hand.x,y=point.y-hand.y;return{x:target.x+x*Math.cos(angle)-y*Math.sin(angle),y:target.y+x*Math.sin(angle)+y*Math.cos(angle)};}
 return{x:point.x+(best.x-point.x)*weight,y:point.y+(best.y-point.y)*weight};
}
