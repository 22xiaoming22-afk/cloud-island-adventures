// Display only. Never passed to targeting, drops, saves, or the command journal.
export function caveDisplayMotion(walkable){
 let view=null,at=null,manual=false;
 function reset(){view=null;at=null;manual=false;}
 function step(hero,dir,now,speed,allowed,serverWalking=false){
  if(!view||!allowed||hero.hp<=0||Math.hypot(hero.x-view.x,hero.y-view.y)>2.75){
   view={x:hero.x,y:hero.y,walk:hero.walk||0};at=now;manual=false;
   return {...hero,...view};
  }
  const dt=Math.min(.05,Math.max(0,(now-at)/1000));at=now;
  const len=Math.hypot(dir.x,dir.y),limit=Math.max(0,speed)*dt;
  const dx=len?dir.x/len:hero.x-view.x,dy=len?dir.y/len:hero.y-view.y;
  const gap=Math.hypot(dx,dy),delta=len?limit:Math.min(gap,limit);
  const hold=!len&&manual&&serverWalking;
  if(!len&&!serverWalking)manual=false;
  const oldX=view.x,oldY=view.y;
  if(gap&&delta&&!hold){
   const x=oldX+dx/gap*delta,y=oldY+dy/gap*delta;
   // Up to half a second of visual lead, never through a corner. A delayed or
   // lost receipt stops motion at the limit instead of granting extra travel.
   const cap=Math.max(.2,speed*.5);
   if(!len||Math.hypot(x-hero.x,y-hero.y)<=cap||Math.hypot(x-hero.x,y-hero.y)<Math.hypot(oldX-hero.x,oldY-hero.y)){
    if(walkable(x,y)&&walkable(x,oldY)&&walkable(oldX,y)){view.x=x;view.y=y;}
    else if(walkable(x,oldY))view.x=x;
    else if(walkable(oldX,y))view.y=y;
   }
  }
  if(len)manual=true;
  const vx=view.x-oldX,vy=view.y-oldY,travel=Math.hypot(vx,vy),moving=travel>.0001;
  view.walk+=travel*2.25;
  const sx=vx-vy,sy=(vx+vy)*.55;
  return {...hero,...view,moving,...(moving?{face:sx>=0?1:-1,facing:Math.abs(sy)>Math.abs(sx)*.75?(sy>0?'front':'back'):(sx>0?'right':'left')}:{})};
 }
 return {step,reset};
}
