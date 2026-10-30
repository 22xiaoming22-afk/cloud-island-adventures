const brains=new WeakMap();
function clearContact(s,o,blocked){for(let i=1;i<=8;i++)if(blocked(Math.round(o.x+(s.hero.x-o.x)*i/8),Math.round(o.y+(s.hero.y-o.y)*i/8)))return false;return true;}
export function raidHunters(s){
 if(s.creative||s.homestead?.location)return new Set();
 return new Set(s.objects.filter(o=>o.raid&&o.hp>0&&!['mountain-warden','thorn-knight'].includes(o.kind)&&!o.indoorRaid&&Math.hypot(o.x-s.hero.x,o.y-s.hero.y)<8&&Math.hypot(o.x-o.home.x,o.y-o.home.y)<12).sort((a,b)=>Number(b.kind==='runner')-Number(a.kind==='runner')||Math.hypot(a.x-s.hero.x,a.y-s.hero.y)-Math.hypot(b.x-s.hero.x,b.y-s.hero.y)).slice(0,3));
}
export function stepRaidPursuit(s,o,dt,stats,blocked){
 let b=brains.get(o);if(!b){b={path:[],refresh:0,cooldown:0,windup:0};brains.set(o,b);}
 b.cooldown=Math.max(0,b.cooldown-dt);b.refresh-=dt;
 const distance=Math.hypot(o.x-s.hero.x,o.y-s.hero.y);
 if(b.windup>0){b.windup=Math.max(0,b.windup-dt);o.windup=b.windup;if(!b.windup){o.leap=.35;b.cooldown=1.3;return {handled:true,hit:distance<1.6&&clearContact(s,o,blocked)};}return {handled:true,hit:false};}
 if(distance<1.3&&clearContact(s,o,blocked)){if(!b.cooldown){b.windup=Math.max(.4,stats.windup);o.windup=b.windup;}return {handled:true,hit:false};}
 if(b.refresh<=0&&(!b.path.length||Math.hypot(o.x-Math.round(o.x),o.y-Math.round(o.y))<.001)){
  b.refresh=.4;const start={x:Math.round(o.x),y:Math.round(o.y)},queue=[start],seen=new Map([[`${start.x},${start.y}`,null]]);let end=null;
  for(let i=0;i<queue.length&&i<350;i++){const p=queue[i];if(Math.hypot(p.x-s.hero.x,p.y-s.hero.y)<1.3){end=p;break;}
   for(const[dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const next={x:p.x+dx,y:p.y+dy},key=`${next.x},${next.y}`;if(seen.has(key)||blocked(next.x,next.y)||Math.hypot(next.x-o.home.x,next.y-o.home.y)>12)continue;seen.set(key,p);queue.push(next);}
  }
  b.path=[];while(end){b.path.unshift(end);end=seen.get(`${end.x},${end.y}`);}if(b.path.length&&Math.hypot(o.x-start.x,o.y-start.y)<.01)b.path.shift();
 }
 const next=b.path[0];if(!next||blocked(next.x,next.y))return {handled:false,hit:false};
 const dx=next.x-o.x,dy=next.y-o.y,d=Math.hypot(dx,dy),speed=(o.kind==='runner'?3.1:o.kind==='stone'?1.65:2.35)*(o.slow>0?.35:1),step=Math.min(d,dt*speed);
 if(d){o.x+=dx/d*step;o.y+=dy/d*step;}if(d<=step)b.path.shift();return {handled:true,hit:false};
}
export function clearRaidPursuit(o){if(brains.has(o)){brains.delete(o);o.windup=0;}}
