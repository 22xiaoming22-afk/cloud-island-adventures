const noDirection={x:0,y:0};

// Display-only movement. A receipt can pull the view sideways toward the
// confirmed route, but cannot make the hero walk backwards into held input.
export function createSnowHeroMotion(walkable){
 let view=null,confirmed=null,at=0,lastHeading=null;
 function reset(){view=confirmed=null;lastHeading=null;}
 function accept(hero,now){
  if(!confirmed||Math.hypot(hero.x-confirmed.x,hero.y-confirmed.y)>3||hero.hp<=0){
   view={x:hero.x,y:hero.y,walk:hero.walk||0};at=now;lastHeading=null;
  }
  confirmed=hero;
 }
 function step(direction,serverDirection,now,speed){
  const dt=Math.min(.05,Math.max(0,(now-at)/1000));at=now;
  const input=direction||noDirection,len=Math.hypot(input.x,input.y);
  const dx=confirmed.x-view.x,dy=confirmed.y-view.y,gap=Math.hypot(dx,dy);
  const oldX=view.x,oldY=view.y;
  let x=oldX,y=oldY,settling=false;
  if(len){
   const ux=input.x/len,uy=input.y/len,along=dx*ux+dy*uy;
   lastHeading={x:ux,y:uy};
   const accepted=input.x===serverDirection?.x&&input.y===serverDirection?.y;
   const lead=accepted ? .21 : .13;
   const forward=Math.min(speed*dt*(along>.5?1.18:1),Math.max(0,along+lead));
   const sideOffset=-dx*uy+dy*ux;
   const side=accepted||Math.abs(sideOffset)>.25?Math.max(-speed*dt*.8,Math.min(speed*dt*.8,sideOffset)):0;
   x+=forward*ux-side*uy;y+=forward*uy+side*ux;
  }else if(gap&&(!lastHeading||!serverDirection||dx*lastHeading.x+dy*lastHeading.y>.21)){
   settling=!!lastHeading&&gap<.35;
   const travel=Math.min(gap,speed*dt*(settling ? .65 : 1.18));
   x+=dx/gap*travel;y+=dy/gap*travel;
  }else if(!gap&&!serverDirection)lastHeading=null;
  if(walkable(x,y)&&walkable(x,oldY)&&walkable(oldX,y)){view.x=x;view.y=y;}
  else if((!len||(x-oldX)*input.x>=0)&&walkable(x,oldY))view.x=x;
  else if((!len||(y-oldY)*input.y>=0)&&walkable(oldX,y))view.y=y;
  const vx=view.x-oldX,vy=view.y-oldY,walk=Math.hypot(vx,vy),moving=walk>.0001&&!settling;
  if(moving)view.walk+=walk*2.25;
  const sx=vx-vy,sy=(vx+vy)*.55;
  return {...confirmed,...view,moving,...(moving?{face:sx>=0?1:-1,facing:Math.abs(sy)>Math.abs(sx)*.75?(sy>0?'front':'back'):(sx>0?'right':'left')}:{})};
 }
 return {accept,step,reset};
}
