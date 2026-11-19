import {articulatedHandTarget} from './equipmentAction.mjs';
import {drawRegisteredBody, mapRegisteredSleeve} from './registeredWeaponPose.mjs';

const clamp=(n)=>Math.max(0,Math.min(1,n));
const ease=(n)=>{const t=clamp(n);return t*t*(3-2*t);};
// Original Skysprig poses: lift, play, breathe out, return to carry.
// Attachment positions and the body angle use the same attack clock.
const keys=[[0,0],[.23,.28],[.46,1],[.64,.82],[1,0]];
export function fluteLean(progress,facing){
 const p=clamp(progress);let i=1;
 while(i<keys.length-1&&p>keys[i][0])i++;
 const [start,a]=keys[i-1],[end,b]=keys[i],t=ease((p-start)/(end-start));
 const angles={right:.056,left:-.056,front:.036,back:-.034};
 return (a+(b-a)*t)*(angles[facing]??0);
}

// Only points on the visible sleeve can follow the flute. Leave the original
// chest, collar and coat below the cuff alone, even in a two-handed pose.
export function createFluteSleeves(pose,hand,shoulder,mouth){
 const side=pose.frame>=2,hold=ease(pose.progress/.27)*(1-ease((pose.progress-.62)/.38));
 const playAngle=side?.32:.08,carryAngle=side?-.12:-.08;
 const angle=pose.rear?0:carryAngle+(playAngle-carryAngle)*hold;
 let target=articulatedHandTarget(pose,hand,shoulder);
 if(mouth&&!pose.rear){
  // The recorder's painted grip is 27% down its 190px fitted image.
  // Register from the blow end back to the cuff on the same pose.
  const tip=190*.25, x=mouth.x-Math.sin(playAngle)*tip,y=mouth.y+Math.cos(playAngle)*tip;
  const dx=x-shoulder.x,dy=y-shoulder.y,length=Math.hypot(dx,dy)||1;
  const limit=Math.hypot(hand.x-shoulder.x,hand.y-shoulder.y)*1.1,reach=Math.min(1,limit/length);
  target={x:hand.x+(shoulder.x+dx*reach-hand.x)*hold,y:hand.y+(shoulder.y+dy*reach-hand.y)*hold};
 }
 const far={x:370,y:332},farShoulder={x:342,y:236};
 const support={
  x:far.x+Math.max(-22,Math.min(22,target.x+12-far.x))*hold,
  y:far.y+Math.max(-34,Math.min(20,target.y+34-far.y))*hold,
 };
 return {
  grip:target,angle,
  map(p){
   if(p.y<211||p.y>=358)return p;
   const near=mapRegisteredSleeve(p,shoulder,hand,target);
   return near===p&&!side&&!pose.rear&&p.x>far.x-24?mapRegisteredSleeve(p,farShoulder,far,support):near;
  },
 };
}

export const drawFluteBody=drawRegisteredBody;
