// Positions are in a registered 512px body cell, before mirroring.
import {weaponPresentation} from './weaponPresentation';
import {articulatedHandTarget,articulatedSleeve,equipmentGesture,equipmentWrist} from './equipmentAction';
export type Point={x:number;y:number};
export type ActionFamily='sword'|'heavy'|'staff'|'wind'|'music'|'magic';
export const EXTRA_ADVENTURE_ATLASES:Record<string,string>=Object.fromEntries(['jade-swordsman','star-ranger','cloud-mage'].map(id=>[id,`/assets/room/avatars/${id}-adventure-v1.png`]));
export const POSE_CENTERS=[280,268,240,260,247,252];
export const HAND_ANCHORS:Point[]=[{x:199,y:332},{x:185,y:332},{x:243,y:334},{x:357,y:295},{x:330,y:302},{x:323,y:297}];
export function actionFamily(id:string):ActionFamily {
 if(/sword|blade/.test(id)||id==='practice')return 'sword';
 if(instrumentKind(id))return 'music';
 if(/axe|mallet|hammer|paddle/.test(id))return 'heavy';
 if(/trident|staff|rake|pole/.test(id))return 'staff';
 if(/fan|whisk|pinwheel|net/.test(id))return 'wind';
 if(/flute|drum|rattle|bell|tambourine|maraca|rain-stick|tuning-fork/.test(id))return 'music';
 return 'magic';
}
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
export function instrumentKind(id:string):'flute'|'drum'|'bell'|'shaker'|null {
 if(/flute/.test(id))return 'flute';
 if(/drum|tambourine/.test(id))return 'drum';
 if(/bell/.test(id))return 'bell';
 if(/rattle|maraca|rain-stick/.test(id))return 'shaker';
 return null;
}
const smooth=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};
export function walkingFrame(walk:number){return [3,4,5,4][Math.floor(Math.max(0,walk))%4];}
export function actionPose(time:number,moving:boolean,attack:number,hurt:number,weapon:string,side=false){
 const active=attack>0,progress=active?clamp(1-attack/.7):0,family=actionFamily(weapon);
 // Deliberate anticipation, quick release, then a softer follow-through.
 // Contact is at .32 seconds: the rendered release and damage agree.
 const strike=progress<.27?-smooth(progress/.27)*.4:progress<.46?-.4+smooth((progress-.27)/.19)*1.4:1-smooth((progress-.46)/.54);
 // Different tools share contact timing, not the same shoulder/wrist gesture.
 // Swords lift first, then cut downward. The wrist turns independently from
 // the shoulder: reusing the hanging carry angle produced an upward scoop.
 const sword=family==='sword',raise=smooth(progress/.27),release=smooth((progress-.27)/.19),follow=smooth((progress-.46)/.17),recover=smooth((progress-.63)/.37);
 const swordArm=progress<.27?raise:progress<.46?1-release*.4:progress<.63?.6-follow*.35:.25*(1-recover);
 // The hand leads the cut. A full turn here made quest swords spin around the
 // grip while the painted arm barely moved; the wrist now only guides the edge.
 const swordBlade=progress<.27?-.28*raise:progress<.46?-.28-release*.72:progress<.63?-1+follow*.22:-.78*(1-recover);
 // Lead foot plants just before contact. The rear foot stays registered;
 // pelvis, shoulders and cloth share a weight shift rather than scaling art.
 const ribbon=weapon==='ribbon-gym-baton';
 // An upright baton needs a short downward wrist arc, not a hanging sword's
 // full turn. Keep its ranged gameplay unchanged while planting the lead foot.
 const gesture=(ready:number,hit:number,end:number)=>progress<.27?ready*raise:progress<.46?ready+(hit-ready)*release:progress<.63?hit+(end-hit)*follow:end*(1-recover);
 const arms:Record<ActionFamily,number>={sword:swordArm,heavy:gesture(1.55,.72,.18),staff:gesture(.6,.95,.7),wind:gesture(1.15,.55,.18),music:gesture(.45,.56,.35),magic:gesture(.62,.67,.48)};
 const wrists:Record<ActionFamily,number>={sword:swordBlade,heavy:gesture(.3,-1.9,-2.15),staff:gesture(.2,-1.1,-1.2),wind:gesture(.35,-1.05,-1.35),music:gesture(.15,-.25,-.12),magic:gesture(.2,-.8,-.9)};
 // Long polearms extend forward; compact casters trace a smaller wrist arc.
 const presentation=weaponPresentation(weapon);
 if(presentation?.style==='thrust'){arms.staff=gesture(.45,.82,.40);wrists.staff=gesture(.10,-1.28,-1.08);}
 if(weapon==='lotus-ladle'||weapon==='cloud-scoop'){arms.magic=gesture(.72,.92,.35);wrists.magic=gesture(-.18,-1.15,-.82);}
 if(weapon==='cloud-brush'){arms.magic=gesture(.85,.58,.28);wrists.magic=gesture(.42,-1.38,-.85);}
 // Carry the axe head down, clear of the sleeve. Lift it above the shoulder
 // before the downward cut, then return to the same hanging grip.
 if(weapon==='jade-training-axe'){arms.heavy=gesture(.72,.35,.10);wrists.heavy=gesture(1.40,.35,-.15);}
 const melee=sword||ribbon||family==='heavy',plant=smooth((progress-.12)/.30),settle=1-smooth((progress-.64)/.36);
 const stance=active?plant*settle:0;
 // Elbow anticipation leads the shoulder, then unfolds at contact. Keep this
 // in the shared deformation so sleeves, fingers and equipment cannot drift.
 const instrument=instrumentKind(weapon),hold=raise*(1-recover);
 // A held breath, a single tap, and a short wrist shake have different curves.
 if(instrument==='flute'){arms.music=gesture(1.25,1.25,1.25);const horizontal=side?-1.3:1.69;wrists.music=gesture(horizontal,horizontal,horizontal);}
 // The catalog drum is a small handled drum: use a short wrist beat, not
 // a two-handed tabletop-drum pose that stretches the painted robe.
 if(instrument==='drum'){arms.music=gesture(.48,.22,.30);wrists.music=gesture(.85,-.85,.35);}
 if(instrument==='bell'||instrument==='shaker'){arms.music=gesture(.54,.20,.30);wrists.music=gesture(-.65,.65,-.30);}
 // The registered carry artwork is already fitted. Applying the legacy idle
 // shoulder rotation only after attack reached zero caused a visible wrist
 // snap (31px on the ribbon baton) at the end of every attack.
 const carryArm=0;
 const elbow=active?(instrument==='flute'?-1.8*hold:gesture(melee?.46:.24,melee?.10:.08,.025)):0;
 const flinch=hurt>1.6?Math.sin(clamp((2-hurt)/.4)*Math.PI):0;
 const bladeRotation=active?equipmentWrist(weapon,progress,side):0,supportAngle=(presentation?(side?presentation.side:presentation.front):0)+bladeRotation;
 return {rear:false,weapon,gesture:equipmentGesture(weapon),handAnchor:undefined as Point|undefined,shoulderAnchor:undefined as Point|undefined,supportAngle,carryArm,instrument,instrumentHold:active?hold:0,drumTap:active&&instrument==='drum'?release*(1-follow):0,frame:active||hurt>1.6?(side?2:0):moving?walkingFrame(time/.15):side?2:time%4.9>4.7?1:0,active,progress,family,elbow,arm:active?(ribbon?swordArm*1.55:arms[family]):0,bladeRotation,lean:active?-strike*(family==='heavy'?36:melee?30:family==='music'?7:16):flinch*19,hurt:hurt>1.6,step:stance*(family==='heavy'?32:melee?26:family==='staff'?18:8),footLift:active&&melee?Math.sin(clamp((progress-.12)/.30)*Math.PI)*9:0,crouch:active?(raise*(family==='heavy'?5:3)+stance*4)*(1-recover)*(melee?1:.4):flinch*6,twist:active?strike*(melee?.035:.018):0};
}
export type ActionPose=ReturnType<typeof actionPose>;
export function headAnchor(frame:number,pose:ActionPose){
 const anchors=[{x:280,y:86},{x:268,y:86},{x:240,y:82},{x:251,y:82},{x:239,y:82},{x:238,y:82}];
 return jointPoint(anchors[frame],pose);
}
export function capePlacement(id:string,frame:number,pose:ActionPose){
 const short=/star-cape|feather-mantle|net-shawl/.test(id),side=frame>=2;
 return {anchor:jointPoint({x:POSE_CENTERS[frame]+(side?35:0),y:side?183:185},pose),width:short?240:285,height:short?175:245,sideScale:side?.62:1,trail:side?(short?95:150):0};
}
export function jointPoint(point:Point,pose:ActionPose,primaryOnly=false):Point {
 // Attack reach belongs to the sleeves, not a shear of the complete painting.
 // Keep head and pelvis rigid for every weapon family and all facings.
 const rigidCenter=POSE_CENTERS[pose.frame]??280,rigidHalf=pose.frame>=2?14:35;
 if(pose.active&&(point.y<205||point.y>=365||point.y<=305&&Math.abs(point.x-rigidCenter)<=rigidHalf))return {...point};
 // Back-view artwork is not a frontal torso rig. Keep its spine, pelvis,
 // skirt and planted legs in source space; only articulate the visible sleeve.
 // The walking renderer supplies its own foot cycle after this mapping.
 if(pose.rear){
  if(!pose.active||!pose.weapon)return {...point};
  const hand=pose.handAnchor||HAND_ANCHORS[0],shoulder=pose.shoulderAnchor||{x:hand.x+20,y:229};
  const lower=smooth((point.y-hand.y+40)/20),inner=(Math.max(hand.x,shoulder.x)+4)*(1-lower)+(hand.x+8)*lower;
  const weight=(1-smooth((point.x-inner)/(24-12*lower)))*(1-smooth((point.y-hand.y)/12));
  if(weight<=0)return {...point};
  const target=articulatedHandTarget(pose,hand,shoulder),moved=articulatedSleeve(point,hand,shoulder,target);
  return {x:point.x+(moved.x-point.x)*weight,y:point.y+(moved.y-point.y)*weight};
 }
 const {x,y}=point,torso=1-smooth((y-340)/120),lean=pose.lean*torso*(pose.family==='staff'?1.55:1);
 const lead=1-smooth((x-235)/55),leg=smooth((y-355)/115);
 // Keep the profile's authored left-facing coordinate space. The complete
 // rig is mirrored only after sleeves, head gear and weapon share this shift.
 const shiftX=pose.active?0:lean-pose.step*lead*leg+(x-250)*pose.twist*torso;
 const shiftY=pose.active?0:pose.crouch*torso-pose.footLift*lead*leg;
 // Move both sleeves with their hands; the equipment uses this exact mapping.
 // Keep the mouth, head, hips and planted feet outside the instrument masks.
 const reference=pose.frame>=2?HAND_ANCHORS[2]:HAND_ANCHORS[0],near=pose.handAnchor||HAND_ANCHORS[pose.frame]||reference,offsetX=near.x-reference.x,offsetY=near.y-reference.y;
 if(pose.active&&pose.weapon){
  const side=pose.frame>=2,pivot=pose.shoulderAnchor||{x:side?260:211,y:229},target=articulatedHandTarget(pose,near,pivot),moved=articulatedSleeve(point,near,pivot,target);
  if(!primaryOnly&&!pose.rear&&['cleave','thrust','flute'].includes(pose.gesture)){
   const far=side?{x:303,y:320}:{x:370,y:332},shoulder=side?{x:303,y:236}:{x:342,y:236},hold=smooth(pose.progress/.27)*(1-smooth((pose.progress-.63)/.37));
   const desired=pose.gesture==='flute'?{x:target.x+12,y:target.y+34}:{x:target.x-Math.sin(pose.supportAngle)*36,y:target.y+Math.cos(pose.supportAngle)*36},dx=desired.x-shoulder.x,dy=desired.y-shoulder.y,length=Math.hypot(dx,dy)||1,limit=Math.hypot(far.x-shoulder.x,far.y-shoulder.y),ratio=Math.min(1,limit/length),support={x:far.x+(shoulder.x+dx*ratio-far.x)*hold,y:far.y+(shoulder.y+dy*ratio-far.y)*hold};
   const belongsToPrimary=Math.hypot(point.x-near.x,point.y-near.y)<=26;
   const secondary=!belongsToPrimary&&(point.x>=far.x-14||Math.hypot(point.x-far.x,point.y-far.y)<=26)?articulatedSleeve(point,far,shoulder,support):point;moved.x+=secondary.x-point.x;moved.y+=secondary.y-point.y;
  }
  if(!primaryOnly&&!pose.rear&&['cleave','thrust','flute'].includes(pose.gesture)){
   const far=side?{x:303,y:320}:{x:370,y:332},hold=smooth(pose.progress/.27)*(1-smooth((pose.progress-.63)/.37)),rigid=(1-smooth((Math.hypot(point.x-far.x,point.y-far.y)-14)/10))*hold;
   const commonX=0,commonY=0;
   // Both fists share the same rigid shaft transform. A torso shear applied
   // independently to each wrist used to pull the support hand off the handle.
   return{x:moved.x+shiftX+(commonX-shiftX)*rigid,y:moved.y+shiftY+(commonY-shiftY)*rigid};
  }
  return{x:moved.x+shiftX,y:moved.y+shiftY};
 }
 const reach=(anchor:Point)=>Math.exp(-((x-anchor.x)**2/4200+(y-anchor.y)**2/7200))*smooth((y-215)/80)*(1-smooth((y-352)/34));
 const n=reach(near)*(pose.frame===2?1-smooth((x-260)/30):1-smooth((x-248)/30)),held=pose.instrumentHold;
 const instrumentX=pose.instrument==='flute'?(pose.frame===2?-22*n:45*n)*held:pose.instrument==='drum'?-12*n*held:0;
 const instrumentY=pose.instrument==='flute'?-136*n*held:pose.instrument==='drum'?-18*n*held:0;
 if(!pose.active&&!pose.carryArm)return {x:x+shiftX,y:y+shiftY};
 const side=pose.frame>=2,pivot=pose.shoulderAnchor||{x:(side?260:211)+offsetX,y:229+offsetY},angle=(pose.arm+pose.carryArm)*.95,dx=x-pivot.x,dy=y-pivot.y;
 // Profile attacks rotate the near sleeve about its own shoulder, not the
 // frontal shoulder. Head, far arm and planted feet remain independent.
 const localX=x-offsetX,localY=y-offsetY,armMask=side?smooth((localX-205)/30)*(1-smooth((localX-270)/45)):clamp((250-localX)/45);
 const vx=near.x-pivot.x,vy=near.y-pivot.y,t=clamp(((x-pivot.x)*vx+(y-pivot.y)*vy)/(vx*vx+vy*vy||1));
 const sleeve=1-smooth((Math.hypot(x-pivot.x-t*vx,y-pivot.y-t*vy)-12)/16);
 const cuff=1-smooth((y-near.y-12)/12),weight=armMask*smooth((localY-218)/55)*cuff*sleeve;
 const elbowX=pose.shoulderAnchor?(pivot.x+near.x)/2:(side?250:204)+offsetX,elbowY=pose.shoulderAnchor?(pivot.y+near.y)/2:285+offsetY,ex=x-elbowX,ey=y-elbowY,bend=pose.elbow||0;
 const lower=armMask*smooth((localY-275)/38)*cuff*sleeve;
 const bx=(ex*Math.cos(bend)-ey*Math.sin(bend)-ex)*lower;
 const by=(ex*Math.sin(bend)+ey*Math.cos(bend)-ey)*lower;
 const result={x:x+shiftX+instrumentX+(dx*Math.cos(angle)-dy*Math.sin(angle)-dx)*weight+bx*Math.cos(angle)-by*Math.sin(angle),y:y+shiftY+instrumentY+(dx*Math.sin(angle)+dy*Math.cos(angle)-dy)*weight+bx*Math.sin(angle)+by*Math.cos(angle)};
 // The far painted sleeve follows the second grip; never paint a detached
 // skin-coloured hand over the weapon or move the head with this arm mask.
 if(!primaryOnly&&pose.active&&(pose.instrument==='flute'||pose.family==='heavy'||pose.family==='staff')&&(pose.frame===0||pose.instrument!=='flute')){
  const far=side?{x:303,y:320}:{x:370,y:332},primary=jointPoint(near,pose,true);
  const lift=smooth(pose.progress/.27)*(1-smooth((pose.progress-.63)/.37));
  const farWeight=Math.exp(-((x-far.x)**2/600+(y-far.y)**2/2200))*smooth((x-(side?278:305))/(side?25:50))*smooth((y-225)/80)*(1-smooth((y-352)/30));
  const angle=pose.supportAngle,target=pose.instrument==='flute'?{x:primary.x+(side?58:45),y:primary.y+3}:{x:primary.x-Math.sin(angle)*36,y:primary.y+Math.cos(angle)*36};
  // A painted sleeve cannot reach across the whole torso. Keep the support
  // gesture local instead of stretching the chest into a horizontal ribbon.
  const reachX=Math.max(-24,Math.min(24,target.x-far.x)),reachY=Math.max(-28,Math.min(28,target.y-far.y));
  result.x+=reachX*farWeight*lift;result.y+=reachY*farWeight*lift;
 }
 return result;
}
export type BackFit={width:number;height:number;top:number;offset:number;angle:number;side:number};
export function backFit(id:string):BackFit {
 const cape=/cape|mantle|shawl|drape/.test(id),fit:BackFit={width:300,height:cape?285:235,top:cape?160:205,offset:0,angle:0,side:cape?.62:.6};
 if(/wing|kite|banner|fan|ring/.test(id))Object.assign(fit,{width:510,height:315,top:95,side:.44});
 const special:Record<string,Partial<BackFit>>={
 'traveller-scroll':{width:400,height:130,top:200,side:.55},'jade-gourd-pack':{width:260,height:255,top:180,offset:25},
 'herbalist-basket':{width:220,height:230,top:150,offset:20},'crescent-moon-lute':{width:290,height:330,top:140,offset:25,angle:.18},
 'travel-umbrella':{width:315,height:370,top:100,angle:-.4},'mountain-dulcimer':{width:255,height:380,top:100,angle:.38},
 'lotus-parasol':{width:470,height:330,top:60},'bamboo-fishing-pack':{width:390,height:370,top:100},
 'twin-banner-pack':{width:470,height:360,top:60},'peacock-feather-fan':{width:485,height:380,top:70},
 'comet-ribbon-mantle':{width:470,height:350,top:180},'woven-bedroll':{width:290,height:145,top:210},
 'bamboo-ladder-pack':{width:235,height:360,top:145},'lotus-leaf-shelter':{width:465,height:315,top:95},
 'cloud-bell-frame':{width:335,height:330,top:165},'silk-fan-tail':{width:435,height:300,top:225}};
 return {...fit,...special[id]};
}
// These are already illustrated in ground perspective. Never flatten a solid
// boat, throne or staircase as if it were a circular light painted on the floor.
export const FLOOR_CHARMS:Record<string,{width:number;maxHeight:number;bottom:number;directional?:boolean}>={
 'moon-sail-boat':{width:400,maxHeight:350,bottom:564,directional:true},
 'peach-blossom-throne':{width:330,maxHeight:310,bottom:550},
 'cloud-stair-steps':{width:360,maxHeight:220,bottom:565},
 'star-sand-swirl':{width:430,maxHeight:180,bottom:555},
 'jade-rune-tiles':{width:410,maxHeight:160,bottom:565},
 'crystal-lotus-pedestal':{width:340,maxHeight:235,bottom:565},
 'moon-bridge-aura':{width:410,maxHeight:240,bottom:575},
 'water-ripple-steps':{width:430,maxHeight:155,bottom:555},
};
export function auraPlacement(id:string):'floor'|'halo'|'surround'|'particles'|'mandala'{
 if(['firefly-charm','blossom-charm','snow-charm','leaf-charm'].includes(id))return 'particles';
 if(id.endsWith('-mandala'))return 'mandala';
 if(id.endsWith('-halo')||['pearl-constellation','lotus-wind-chimes','crystal-snow-canopy'].includes(id))return 'halo';
 if(id.endsWith('-circle')||['peach-blossom-throne','cloud-stair-steps','moon-sail-boat','star-sand-swirl','jade-rune-tiles','crystal-lotus-pedestal','moon-bridge-aura','water-ripple-steps'].includes(id))return 'floor';
 return 'surround';
}
