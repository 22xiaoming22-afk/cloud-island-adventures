import {SNOW_START,SNOW_BUILDINGS,SNOW_PRESSURE,snowLand} from '../cave/snowIsland.mjs';
import {sceneryVariation} from './artPolish.mjs';

export const snowMainTrail=[SNOW_START,{x:22,y:30},{x:27,y:20},{x:39,y:18},{x:49,y:13}];
const gateTrail=[...snowMainTrail,{x:57,y:20},{x:65,y:18}];
export const isSnowPine=d=>d.cell===0||d.cell===5;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function distanceToTrail(p){
 let min=Infinity;
 for(let i=1;i<gateTrail.length;i++){
  const a=gateTrail[i-1],b=gateTrail[i],dx=b.x-a.x,dy=b.y-a.y;
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)));
  min=Math.min(min,distance(p,{x:a.x+dx*t,y:a.y+dy*t}));
 }
 return min;
}
export function snowTrailScenery({thin=true}={}){
 const decor=[{x:9,y:38,cell:2,size:230},{x:8,y:40,cell:3,size:175},{x:49,y:11,cell:4,size:220}];
 for(let x=12;x<76;x+=5)for(let y=9;y<50;y+=6){
  const v=sceneryVariation(x,y),px=x+v.dx,py=y+v.dy;
  if(distance({x:px,y:py},SNOW_START)<5||Math.hypot(px-49,py-13)<6||SNOW_BUILDINGS.some(b=>Math.hypot(px-b.x,py-b.y)<4))continue;
  if(snowLand(px,py)&&snowLand(px+1,py)&&snowLand(px,py+1)&&((px-35)/8)**2+((py-26)/6)**2>1)
   decor.push({x:px,y:py,cell:(x+y)%3===0?1:(x+y)%4===0?5:0,size:((x+y)%3===0?115:180)*v.scale,flip:v.flip});
 }
 if(!thin)return decor;
 const remove=new Set();
 for(const west of [true,false])for(const north of [true,false]){
  const pines=decor.filter(d=>isSnowPine(d)&&(d.x<43)===west&&(d.y<30)===north);
  // Open the trail first, then thin crowded groves in each part of the map.
  const score=d=>Math.max(0,6-distanceToTrail(d))*2+pines.filter(other=>other!==d&&distance(d,other)<7).length/2;
  pines.sort((a,b)=>score(b)-score(a)||a.y-b.y||a.x-b.x);
  for(const pine of pines.slice(0,Math.floor(pines.length/2)))remove.add(pine);
 }
 return decor.filter(d=>!remove.has(d));
}

export function snowFindSafe(run,at=run?.hero){
 return !!run&&!!at&&!run.enemies.some(e=>e.hp>0&&distance(e,at)<=(e.boss?11:SNOW_PRESSURE.notice));
}
