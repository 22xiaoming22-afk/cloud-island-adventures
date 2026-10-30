// Only the original village is a daytime refuge. Player-built roofs must not
// turn the rest of the island into safe zones or trigger relocation searches.
// Night raids retain their separate siege rules.
import {CAVES} from '../cave/caveContent.mjs';
import {ISLAND_TASKS} from '../cave/islandTaskContent.mjs';
import {SNOW_GATE} from '../cave/snowIsland.mjs';
const quietSites=[...CAVES,SNOW_GATE,...ISLAND_TASKS.flatMap(t=>[t,t.to,...(t.checkpoints||[])].filter(Boolean))];
export const STARTER_CLEAR_RADIUS=12;
export const inStarterClearing=(x,y)=>Math.hypot(x-7,y-9)<STARTER_CLEAR_RADIUS;
export function nearHome(_state,x,y){return Math.hypot(x-7,y-9)<7;}
export function clearHomeVisitors(s,isBlocked){
 for(const o of s.objects){if(o.type!=='slime'||o.raid||o.isSummoned||o.hp<=0||!inStarterClearing(o.x,o.y))continue;
  const h={x:44,y:40};let spot=null;
  for(let r=2;r<=32&&!spot;r++)for(let dx=-r;dx<=r&&!spot;dx++)for(let dy=-r;dy<=r;dy++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const x=Math.round(h.x)+dx,y=Math.round(h.y)+dy;if(inStarterClearing(x,y)||isBlocked(s,x,y)||s.tiles.has(`${x},${y}`)||Math.hypot(x-18,y-18)<10||quietSites.some(p=>Math.hypot(x-p.x,y-p.y)<4)||Math.hypot(x-s.hero.x,y-s.hero.y)<7||s.objects.some(a=>a!==o&&a.type==='slime'&&a.hp>0&&Math.hypot(x-a.x,y-a.y)<4.5))continue;spot={x,y};break;}
  if(spot)Object.assign(o,spot,{home:{...spot},windup:0,intent:null,dash:null,rest:2,moving:false});
 }
}
export const wildRestricted=(s,x,y)=>inStarterClearing(x,y)||nearHome(s,x,y);
