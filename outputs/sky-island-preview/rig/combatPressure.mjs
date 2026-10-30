import {enemyPreparation} from '../cave/combatRecovery.mjs';
// Daytime wildlife shares a small engagement budget. Night raids are separate.
export function combatParticipants(s, encounterFor) {
 const distance=o=>Math.hypot(o.x-s.hero.x,o.y-s.hero.y);
 const wildlife=s.objects.filter(o=>o.type==='slime'&&o.hp>0&&!o.raid).map(o=>{
  const descriptor=encounterFor(o);
  // A Wild encounter is still ordinary wildlife, not an elite. Boolean
  // callbacks remain supported by the small isolated combat fixtures.
  return {o,elite:descriptor===true||['Elite','Boss'].includes(descriptor?.tier),summoner:descriptor?.canSummon===true};
 });
 const eliteNearby=wildlife.some(({o,elite})=>elite&&distance(o)<6);
 const candidates=wildlife.filter(({o,elite})=>!elite&&o.home&&distance(o)<10).map(({o})=>o);
 const committed=o=>o.windup>0||!!o.intent||!!o.dash;
 const priority=(a,b)=>Number(committed(b))-Number(committed(a))||Number(b.hitTime>0)-Number(a.hitTime>0)||distance(a)-distance(b)||String(a.id).localeCompare(String(b.id));
 const regular=candidates.filter(o=>o.isSummoned!==true).sort(priority);
 const parents=new Set(wildlife.filter(({o,elite,summoner})=>elite&&summoner&&o.isSummoned!==true&&distance(o)<6).map(({o})=>o.id));
 const summoned=candidates.filter(o=>o.isSummoned===true&&!(o.summonedWake>0)&&parents.has(o.summonedBy)).sort(priority);
 // Summoned allies are temporary encounter actors, never extra ordinary
 // residents. Reserve a bounded pack together so ranged and melee minions
 // share the same approach lanes instead of one subsystem idling them.
 if(summoned.length)return new Set([...summoned.slice(0,3),...regular.slice(0,1)]);
 return new Set(regular.slice(0,eliteNearby?2:3));
}
export function attackPreparation(kind){return enemyPreparation(kind==='stone'?1.05:kind==='runner'?.7:.85);}

// Far-away pack members aim at different approach lanes. Close to the hero
// they use the ordinary direct goal, so this never creates an attack deadlock.
// The caller owns collision checks and all movement; this only returns a goal.
export function pursuitGoal(s,o,participants){
 const hero=s.hero;
 if(!participants.has(o)||participants.size<2||Math.hypot(o.x-hero.x,o.y-hero.y)<=3.5)return hero;
 const members=[...participants].sort((a,b)=>String(a.id).localeCompare(String(b.id)));
 const center=members.reduce((p,m)=>({x:p.x+(m.home?.x??m.x)/members.length,y:p.y+(m.home?.y??m.y)/members.length}),{x:0,y:0});
 const angle=Math.atan2(center.y-hero.y,center.x-hero.x);
 const lane=members.indexOf(o)-(members.length-1)/2;
 const spread=members.length===2?Math.PI*2/3:Math.PI/2;
 return {x:hero.x+Math.cos(angle+lane*spread)*1.5,y:hero.y+Math.sin(angle+lane*spread)*1.5};
}
