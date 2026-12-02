import {connectedHomes} from '../house-layout.mjs';
import {enterHome,homestead} from '../homestead.mjs';
import {maxHeroHp} from './speakingHealth.mjs';
import {blocked,routeToAny,WORLD_WIDTH,WORLD_HEIGHT} from '../world.mjs';

export function rescueExit(s){
 for(let r=0;r<Math.max(WORLD_WIDTH,WORLD_HEIGHT);r++)for(let dx=-r;dx<=r;dx++)for(const dy of (Math.abs(dx)===r?Array.from({length:r*2+1},(_,i)=>i-r):[-r,r])){const x=7+dx,y=9+dy;if(x<0||y<0||x>=WORLD_WIDTH||y>=WORLD_HEIGHT)continue;if(!blocked(s,x,y)&&!s.tiles.get(`${x},${y}`)?.roof&&!s.objects.some(o=>o.hp>0&&o.type==='slime'&&Math.hypot(o.x-x,o.y-y)<3))return {x,y};}
 return null;
}

export function recoverAtHome(s){
 s.hp=maxHeroHp(s);
 homestead(s).location=null;
 const preferred=s.homeAdventure?.homeId;
 const homes=connectedHomes(s).sort((a,b)=>Number(b.id===preferred)-Number(a.id===preferred));
 for(const {id,x,y} of homes){
  const gates=s.fortifications?.openGates;
  const wasOpen=gates?.includes(id);
  s.hero={x,y,moving:false};
  if(enterHome(s,id))continue;
  if(!wasOpen)s.fortifications.openGates=s.fortifications.openGates.filter(door=>door!==id);
  s.fox={x,y,moving:false};
  return;
 }
 const safe=rescueExit(s)??{x:7,y:9};
 s.hero={...safe,moving:false};
 s.fox={...safe,moving:false};
}

// Find a reachable outside tile, rather than returning to the indoor-side proxy.
export function homeExit(s,id){
 const home=connectedHomes(s).find(h=>h.id===id);if(!home)return null;
 const floor=new Set(home.group),f=s.fortifications??={openGates:[],reinforced:[],beacons:[]};
 const wasOpen=f.openGates.includes(id);if(!wasOpen)f.openGates.push(id);
 const candidates=[];
 for(const k of home.group){const[x,y]=k.split(',').map(Number);for(const[dx,dy]of [[0,1],[1,0],[0,-1],[-1,0]]){const p={x:x+dx,y:y+dy};if(!floor.has(`${p.x},${p.y}`)&&!blocked(s,p.x,p.y))candidates.push(p);}}
 const result=routeToAny(s,{x:home.x,y:home.y},candidates);
 if(!result.found){if(!wasOpen)f.openGates=f.openGates.filter(k=>k!==id);return null;}
 return result.path.at(-1)||candidates.find(p=>p.x===home.x&&p.y===home.y)||null;
}

// Old saves can leave a player on the outdoor floor behind a shut house door.
export function openHomeEscape(s,end){
 const start=`${Math.round(s.hero.x)},${Math.round(s.hero.y)}`;
 const home=connectedHomes(s).find(h=>h.group.includes(start)&&!h.group.includes(`${end.x},${end.y}`));
 if(!home)return null;
 const f=s.fortifications??={openGates:[],reinforced:[],beacons:[]},wasOpen=f.openGates.includes(home.id);
 if(!wasOpen)f.openGates.push(home.id);
 const result=routeToAny(s,s.hero,[end]);
 if(!result.found){if(!wasOpen)f.openGates=f.openGates.filter(k=>k!==home.id);return null;}
 return result.path;
}
