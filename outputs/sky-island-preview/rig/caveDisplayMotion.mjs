const facingFor=(x,y)=>{
 const sx=x-y,sy=(x+y)*.55;
 return {face:sx>=0?1:-1,facing:Math.abs(sy)>Math.abs(sx)*.75?(sy>0?'front':'back'):(sx>0?'right':'left')};
};
// A separate animation offset preserves phase when a locally simulated hero
// starts moving again, while simulation/save state keeps real travel only.
export function createLocalCaveWalk(){
 let previous=null,offset=0;
 return (run,input,dt,speed)=>{
  if(run!==previous){previous=run;offset=0;}
  const treading=!run.moving&&!!(input?.x||input?.y)&&speed>0;
  if(treading)offset+=speed*dt*2.25;
  return {moving:run.moving||treading,walk:run.walk+offset,...(treading?facingFor(input.x,input.y):{face:run.face,facing:run.facing})};
 };
}
// Display only. Never passed to targeting, drops, saves, or the command journal.
export function caveDisplayMotion(walkable){
 let view=null,at=null,manual=false;
 let sampleX,sampleY,sampleTime,lead=.5,releaseAt=null,sawServerWalk=false;
 function reset(){view=null;at=null;manual=false;}
 function step(hero,dir,now,speed,allowed,serverWalking=false){
  if(!view||!allowed||hero.hp<=0||Math.hypot(hero.x-view.x,hero.y-view.y)>2.75){
   view={x:hero.x,y:hero.y,walk:hero.walk||0};at=now;manual=false;
   sampleX=hero.x;sampleY=hero.y;sampleTime=now;lead=.5;releaseAt=null;sawServerWalk=false;
   return {...hero,...view};
  }
  const dt=Math.min(.05,Math.max(0,(now-at)/1000));at=now;
  const len=Math.hypot(dir.x,dir.y),limit=Math.max(0,speed)*dt;
  if(sampleX!==hero.x||sampleY!==hero.y){
   const interval=(now-sampleTime)/1000;
   if(len&&manual&&interval>0)lead=Math.min(.9,Math.max(.5,interval+.06,lead*.85));
   sampleX=hero.x;sampleY=hero.y;sampleTime=now;
  }else if(!len&&!manual){sampleTime=now;lead=.5;}
  const dx=len?dir.x/len:hero.x-view.x,dy=len?dir.y/len:hero.y-view.y;
  const gap=Math.hypot(dx,dy),delta=len?limit:Math.min(gap,limit);
  if(len){releaseAt=null;if(!manual)sawServerWalk=false;}
  if(manual&&serverWalking)sawServerWalk=true;
  if(!len&&manual&&releaseAt===null)releaseAt=now;
  const hold=!len&&manual&&(serverWalking||(!sawServerWalk&&now-releaseAt<180));
  if(!len&&!hold)manual=false;
  const oldX=view.x,oldY=view.y;
  if(gap&&delta&&!hold){
   const x=oldX+dx/gap*delta,y=oldY+dy/gap*delta;
   // Measured spacing between moving snapshots, bounded even if packets stop.
   const cap=Math.max(.2,speed*lead);
   if(!len||Math.hypot(x-hero.x,y-hero.y)<=cap||Math.hypot(x-hero.x,y-hero.y)<Math.hypot(oldX-hero.x,oldY-hero.y)){
    if(walkable(x,y)&&walkable(x,oldY)&&walkable(oldX,y)){view.x=x;view.y=y;}
    else if(walkable(x,oldY))view.x=x;
    else if(walkable(oldX,y))view.y=y;
   }
  }
  if(len)manual=true;
  const vx=view.x-oldX,vy=view.y-oldY,travel=Math.hypot(vx,vy),treading=travel<=.0001&&!!len&&speed>0,moving=travel>.0001||treading;
  view.walk+=(treading?limit:travel)*2.25;
  return {...hero,...view,moving,...(moving?facingFor(treading?dir.x:vx,treading?dir.y:vy):{})};
 }
 return {step,reset};
}
