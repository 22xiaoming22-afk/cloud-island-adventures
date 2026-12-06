import {heading,islandStride,ISLAND_WALK_SPEED,STEP_MS} from './steering.mjs';

const predictionSeconds=1.2;
const noDirection={x:0,y:0};

// Display-only movement. A receipt can pull the view sideways toward the
// confirmed route, but cannot make the hero walk backwards into held input.
export function createSnowHeroMotion(walkable){
 let view=null,confirmed=null,at=0,lastHeading=null,preview=null;
 let manual=false,stopAt=null,receipt=0,stopReceipt=0;
 function reset(){view=confirmed=null;lastHeading=null;preview=null;manual=false;stopAt=null;}
 function previewWalk(route){
  const path=view?route(view):[];
  preview=path.length?{path}:null;
  const current=preview;
  return accepted=>{if(preview!==current||!current)return;if(accepted)current.accepted=true;else preview=null;};
 }
 function accept(hero,now,followingRoute=false){
  if(preview?.accepted&&!followingRoute)preview=null;
  receipt++;
  // Widely spaced snapshots can be several tiles apart during normal walking.
  // Snap only if the new position is also far from the already painted hero.
  if(!confirmed||(Math.hypot(hero.x-confirmed.x,hero.y-confirmed.y)>3&&Math.hypot(hero.x-view.x,hero.y-view.y)>3)||hero.hp<=0){
   view={x:hero.x,y:hero.y,walk:hero.walk||0,face:hero.face,facing:hero.facing};at=now;lastHeading=null;preview=null;
   manual=false;stopAt=null;
  }else if(!lastHeading&&(hero.face!==confirmed.face||hero.facing!==confirmed.facing)){
   view.face=hero.face;view.facing=hero.facing;
  }
  confirmed=hero;
 }
 function step(direction,serverDirection,now,speed){
  const dt=Math.min(.05,Math.max(0,(now-at)/1000));at=now;
  const input=direction||noDirection,len=Math.hypot(input.x,input.y);
  const dx=confirmed.x-view.x,dy=confirmed.y-view.y,gap=Math.hypot(dx,dy);
  const oldX=view.x,oldY=view.y;
  let x=oldX,y=oldY,settling=false;
  if(len){manual=true;stopAt=null;}
  else if(manual){manual=false;stopAt=now;stopReceipt=receipt;}
  if(preview||(!serverDirection&&receipt!==stopReceipt)||(stopAt!==null&&now-stopAt>=320))stopAt=null;
  if(len){
   preview=null;
   const ux=input.x/len,uy=input.y/len,along=dx*ux+dy*uy;
   lastHeading={x:ux,y:uy};
   const accepted=input.x===serverDirection?.x&&input.y===serverDirection?.y;
   // Allow a delayed direction change to start on the next frame. Bound the
   // projection if packets stop, and only reconcile sideways on matching input.
   const lead=speed*predictionSeconds;
   const travel=Math.min(speed*dt*(accepted&&along>.5?1.18:1),Math.max(0,along+lead));
   const next=islandStride(view,heading(Math.sign(input.x),Math.sign(input.y)),
    (tx,ty)=>!walkable(tx,ty),travel*1000/(STEP_MS*ISLAND_WALK_SPEED));
   const base=next||view;
   const offset=accepted?-dx*uy+dy*ux:0;
   const side=Math.max(-speed*dt*.8,Math.min(speed*dt*.8,offset));
   const correctedX=base.x-side*uy,correctedY=base.y+side*ux;
   // Never reject a valid shared stride just because its optional correction
   // crosses the wall. A blocked stride can still drift onto the confirmed lane.
   const canCorrect=walkable(correctedX,correctedY)&&walkable(base.x,correctedY)&&walkable(correctedX,base.y);
   view.x=canCorrect?correctedX:base.x;
   view.y=canCorrect?correctedY:base.y;
  }else if(preview){
   lastHeading=null;
   const waypoint=preview.path[0];
   if(waypoint){
    const rx=waypoint.x-x,ry=waypoint.y-y,distance=Math.hypot(rx,ry);
    const travel=Math.min(distance,speed*dt);
    if(distance){x+=rx/distance*travel;y+=ry/distance*travel;}
    if(Math.hypot(x-confirmed.x,y-confirmed.y)>speed*predictionSeconds){x=oldX;y=oldY;}
    else if(travel===distance)preview.path.shift();
   }
  }else if(gap&&stopAt===null&&(!lastHeading||!serverDirection)){
   settling=!!lastHeading&&(gap<.35||dx*lastHeading.x+dy*lastHeading.y<0);
   const travel=Math.min(gap,speed*dt*(settling ? .65 : 1.18));
   x+=dx/gap*travel;y+=dy/gap*travel;
  }else if(!gap&&!serverDirection)lastHeading=null;
  if(!len){
   if(walkable(x,y)&&walkable(x,oldY)&&walkable(oldX,y)){view.x=x;view.y=y;}
   else if(walkable(x,oldY))view.x=x;
   else if(walkable(oldX,y))view.y=y;
  }
  const vx=view.x-oldX,vy=view.y-oldY,walk=Math.hypot(vx,vy);
  const moving=!!len||walk>.0001&&!settling;
  if(moving){
   // Reuse the normal walk cycle even when a wall or the prediction limit holds the position.
   view.walk+=Math.max(walk,len?speed*dt:0)*2.25;
   const x=len?input.x:vx,y=len?input.y:vy,sx=x-y,sy=(x+y)*.55;
   view.face=sx>=0?1:-1;
   view.facing=Math.abs(sy)>Math.abs(sx)*.75?(sy>0?'front':'back'):(sx>0?'right':'left');
  }
  return {...confirmed,...view,moving};
 }
 return {accept,step,reset,previewWalk};
}
