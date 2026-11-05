import {transition} from './browserQuestTransition.mjs';

// Presentation only. A packet may contain several bolts from the same caster.
// Never simulate impact, spawn a bolt, or modify the encounter's saved state.
export function combatDisplay({speed=3.2,duration=.45,sky=false}={}){
 let received=0,tracks=[],views=[],casts=new Map();
 const age=(now,at)=>Math.max(0,now-at)/1000;
 function accept(shots,now,blocked,hero,actors=[]){
  received=now;
  const next=new Map();
  for(const o of actors)if(o.hp>0&&o.id&&(o.type==='slime'||'warn' in o||o.kind==='stormhorn-guardian')){
   const last=casts.get(o.id);
   // A single reply can span the entire short release pose. Start that pose
   // only on a confirmed release, not when our local warning timer runs out.
   const charging=(o.windup||o.warn||0)>0, serial=o.castSerial||0;
   const released=last&&!o.spiritStun&&(serial>last.serial||(!serial&&last.charging&&!charging&&o.rest>last.rest&&last.move!=='summon'));
   next.set(o.id,{serial,charging,move:o.intent?.move,rest:o.rest||0,until:released?now+duration*1000:(!charging&&!o.spiritStun?last?.until||0:0)});
  }
  casts=next;
  const previous=tracks;
  tracks=shots.filter(q=>q.life>0).map(q=>{
   const same=p=>p.q.kind===q.kind&&(p.q.ownerId??p.q.owner)===(q.ownerId??q.owner)&&p.q.dx===q.dx&&p.q.dy===q.dy;
   const old=previous.find(p=>same(p)&&p.q.x===q.x&&p.q.y===q.y&&p.q.life===q.life);
   // Duplicate receipts must not rewind or revive a projectile. Refresh the
   // obstruction limit even on duplicates (hero or buildings can move).
   const at=old?.at??now, max=Math.min(q.life,.65);let limit=max;
   for(let i=1,n=Math.ceil(max*speed/.1);i<=n;i++){
    const t=max*i/n,x=q.x+speed*q.dx*t,y=q.y+speed*q.dy*t;
    if(blocked(Math.round(x),Math.round(y))||hero&&Math.hypot(x-hero.x,y-hero.y)<.55){limit=max*(i-1)/n;break;}
   }
   return {q,at,limit,view:{...q}};
  });
 }
 function shots(now){
  views.length=0;
  for(const {q,at,limit,view} of tracks){
   const elapsed=age(now,at);if(elapsed>=q.life)continue;
   const travel=transition(now,at,limit*1000,0,limit)*speed;
   view.x=q.x+q.dx*travel;view.y=q.y+q.dy*travel;view.life=q.life-Math.min(elapsed,limit);views.push(view);
  }
  return views;
 }
 function actor(o,now){
  const release=((casts.get(o.id)?.until||0)-now)/1000;
  if(!(o.windup>0||o.warn>0||o.leap>0||o.hitTime>0||o.skyPulse>0||release>0))return o;
  const t=age(now,received);
  return {...o,warn:o.warn>0?Math.max(.001,o.warn-t):0,...(sky?{skyPulse:Math.max(0,(o.skyPulse||0)-t,['pulse','peck'].includes(o.lastSkyMove)?release:0)}:{}),windup:o.windup>0?Math.max(.001,o.windup-t):0,leap:Math.max(0,(o.leap||0)-t,release),hitTime:Math.max(0,(o.hitTime||0)-t)};
 }
 return {accept,shots,actor};
}
