import {SUMMONERS} from './summoners.mjs';
// Explicit save-free tour only; the caller guards both tour and stress flags.
export function seedSummonerPreview(s,kind,isBlocked){
 if(!SUMMONERS[kind])kind='thorn-knight';
 const parent=s.objects.find(o=>o.id==='encounter-'+kind);if(!parent)return false;
 const arrivals=[];for(let dx=-4;dx<=4;dx++)for(let dy=-4;dy<=4;dy++){const x=Math.round(parent.home.x)+dx,y=Math.round(parent.home.y)+dy,d=Math.hypot(dx,dy);if(d>=3.5&&d<=4.8&&!isBlocked(x,y))arrivals.push({x,y,d});}
 arrivals.sort((a,b)=>Math.abs(a.d-4.5)-Math.abs(b.d-4.5)||b.y-a.y);if(!arrivals.length)return false;
 const {x,y}=arrivals[0];s.hero={x,y};s.fox={x:x-1,y};s.creative=false;s.hp=5;
 s.objects=s.objects.filter(o=>o.type!=='slime'||o===parent);return true;
}
