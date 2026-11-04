// Walk the hero's displayed trail (including corners), not the start point of
// the most recent network batch. This actor never writes back to the checkpoint.
export function followerTrail(){
 let last,points=[],remaining=0;
 const view={x:0,y:0,moving:false,face:-1,stride:0};
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function reset(){last=null;points=[];remaining=0;}
 function step(hero,anchor,dt){
  if(!last||dist(last,hero)>3){
   reset();const start=dist(hero,anchor)<3?anchor:hero;
   Object.assign(view,{x:start.x,y:start.y,moving:false,stride:0});last={...start};
  }
  const travelled=dist(last,hero);
  if(travelled>.035){points.push({x:hero.x,y:hero.y});last=points.at(-1);remaining+=travelled;}
  let budget=Math.min(Math.max(0,remaining-.75),Math.min(dt,.10)*Math.max(3.4,remaining*4));
  view.moving=budget>.001;
  while(points.length&&budget>.00001){
   const p=points[0],dx=p.x-view.x,dy=p.y-view.y,d=Math.hypot(dx,dy),n=Math.min(d,budget);
   if(d){view.x+=dx*n/d;view.y+=dy*n/d;if(Math.abs(dx-dy)>.005)view.face=dx>dy?1:-1;}
   remaining-=n;budget-=n;view.stride+=n*.40;
   if(d<=n)points.shift();
  }
  return view;
 }
 return {step,reset,view};
}
