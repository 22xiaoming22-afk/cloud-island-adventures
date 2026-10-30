import {inStarterClearing} from './homeSafety.mjs';

// A refuge is two-way: wildlife cannot enter, and shots cannot farm it from inside.
// Night raiders and deliberate Creative previews keep their existing rules.
export function retreatProtected(s,o,descriptor){
 if(s.creative||o?.type!=='slime'||o.raid||o.hp<=0||!o.home)return false;
 if(inStarterClearing(s.hero.x,s.hero.y))return true;
 const radius=descriptor?(o.kind==='stormhorn-guardian'?9:6):10;
 const actorRadius=descriptor?(o.kind==='stormhorn-guardian'?9:5.5):9;
 return Math.hypot(s.hero.x-o.home.x,s.hero.y-o.home.y)>radius||
  Math.hypot(o.x-o.home.x,o.y-o.home.y)>actorRadius;
}
