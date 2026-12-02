import {skyProfile,skyRespawnDelay,SKY_SCHOOLS,coastalSchool,setSkyKind} from './coastalWildlife.mjs';
import {recoverEnemy} from '../cave/enemyRecovery.mjs';
import {beginSkyAttack,releaseSkyAttack,stepSkyDash,stepSkyShots,clearSkyAttack} from './skyCombat.mjs';
// Flight is transient: saves always restore the last safe island position.
export function flightState(){return {active:false,anchor:null,goal:null,target:null,foes:[],seeded:false,cooldown:0,invulnerable:0,age:0,patrolAge:0,angle:0,landing:0,attackers:[],patrolOrigin:null,skyWorld:null};}
export function flightHeading(facing){return {right:0,left:Math.PI,front:Math.PI/2,back:-Math.PI/2}[facing]??0;}
export function isFlightShore(p,isLand){
 const x=Math.round(p.x),y=Math.round(p.y);
 return isLand(x,y)&&(!isLand(x+1,y)||!isLand(x-1,y)||!isLand(x,y+1)||!isLand(x,y-1));
}
export function shouldAutoLand(f,hero,isLand){
 if(!f.active)return false;
 const x=Math.round(hero.x),y=Math.round(hero.y);
 if(!isLand(x,y)){f.reachedOpenSky=true;return false;}
 // Hovering at the launch tile is allowed until the player leaves it.
 // After crossing open sky, even returning to that same tile lands.
 return f.reachedOpenSky||!isFlightShore(hero,isLand)||Math.round(f.anchor?.x)!==x||Math.round(f.anchor?.y)!==y;
}
export function flightBounds(p,width,height){return Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=-10&&p.y>=-10&&p.x<=width+10&&p.y<=height+10;}
export const FLIGHT_SPEED=5.2;
// Cover a delayed state frame plus one normal server tick. Beyond that,
// hold the picture without advancing the authoritative flight.
export const FLIGHT_PREVIEW_SECONDS=1.15;
export const FLIGHT_LIFT_MS=520,FLIGHT_TOUCHDOWN_MS=660;
// Presentation only: direction, collision and saving never wait for this pose.
export function createFlightPresentation(){
 let from=0,to=null,started=0,duration=0,travelFacing=null;
 const liftAt=now=>{
  const t=duration?Math.max(0,Math.min(1,(now-started)/duration)):1;
  return from+((to??0)-from)*t*t*(3-2*t);
 };
 return {
  reset(){to=travelFacing=null;},
  steer(facing){travelFacing=facing;},
  heading(facing){return flightHeading(travelFacing??facing);},
  sample(active,now,reduced=false,facing='front'){
   if(active)travelFacing??=facing;
   const target=active?1:0;
   if(to===null||reduced){from=to=target;duration=0;}
   else if(target!==to){
    from=liftAt(now);to=target;started=now;
    duration=(active?FLIGHT_LIFT_MS:FLIGHT_TOUCHDOWN_MS)*Math.abs(to-from);
   }
   const lift=liftAt(now);
   if(!active&&lift===0)travelFacing=null;
   return {height:28*lift,airborne:active||lift>0,swordAlpha:Math.min(1,lift*6)};
  },
 };
}
// Visual only: keep the same speed as the server, with a bounded lead.
// Never predict landing or allow flight to continue while a landing is pending.
export function predictFlightDisplay(position,anchor,input,dt,width,height,serverDirection,canPreview=()=>true){
 if(!Number.isFinite(dt)||dt<=0)return position;
 const distance=Math.hypot(input.x,input.y),step=FLIGHT_SPEED*Math.min(.05,dt);
 const dx=position.x-anchor.x,dy=position.y-anchor.y;
 if(!distance){
  // Release immediately on screen; don't keep chasing moving receipts until
  // the server sees the release. Auto-approach has no manual server direction.
  if(serverDirection?.x||serverDirection?.y)return position;
  const gap=Math.hypot(dx,dy);
  if(gap<.001)return canPreview(anchor)?anchor:position;
  const settle=Math.min(gap,Math.max(step*.18,Math.min(step,gap*dt*5)));
  const p={x:position.x-dx/gap*settle,y:position.y-dy/gap*settle};
  return canPreview(p)?p:position;
 }
 const ux=input.x/distance,uy=input.y/distance;
 const lead=FLIGHT_SPEED*FLIGHT_PREVIEW_SECONDS,along=dx*ux+dy*uy,across=dx*uy-dy*ux;
 const accepted=input.x===serverDirection?.x&&input.y===serverDirection?.y;
 // A turn can leave an offset across the new lane. Rejoin it gradually,
 // without moving back against the direction the player is still holding.
 const side=accepted?Math.sign(across)*Math.min(Math.abs(across),step*.3):0;
 const pointFor=correction=>{
  const offset=across-correction,room=Math.sqrt(Math.max(0,lead*lead-offset*offset))-along;
  const travel=Math.min(accepted&&along<-.25?step*1.18:step,Math.max(0,room));
  return {x:position.x+ux*travel-uy*correction,y:position.y+uy*travel+ux*correction};
 };
 const permitted=p=>flightBounds(p,width,height)&&canPreview(p),next=pointFor(side);
 if(permitted(next))return next;
 // Near shore, a sideways correction must not block a valid forward glide.
 if(side){const forward=pointFor(0);if(permitted(forward))return forward;}
 return position;
}
export const SKY_PATROL_COUNT=24;
export const SKY_RESPAWN_SECONDS=120;
export const SKY_MAX_ATTACKERS=3;
export const SKY_CREATURE_KINDS=SKY_SCHOOLS.flat();
const SCHOOL_SIZE=3,HOME_SPACING=2.6,PATROL_RADIUS_X=1.3,PATROL_RADIUS_Y=1.1;
const skyDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const hasPendingSkyRespawn=f=>!!f?.foes?.some(o=>o.hp<=0);
export function queueSkyRespawn(o){o.respawnRemaining=skyRespawnDelay(o);}

function safeSkyReturn(home,hero,live,world){
 const clear=p=>skyDistance(p,hero)>=7&&live.every(q=>skyDistance(q,p)>=HOME_SPACING);
 const open=p=>!world?.isLand||flightBounds(p,world.width,world.height)&&!world.isLand(p.x,p.y);
 if(open(home)&&clear(home))return home;
 if(!world?.isLand)return null;
 // Keep the original patrol home, but do not let a parked rider or a sibling
 // patrol block the respawn forever. Use the nearest clear open-sky tile.
 for(const radius of [3,5,7,9])for(let i=0;i<8;i++){
  const angle=i*Math.PI/4,p={x:home.x+Math.round(radius*Math.cos(angle)),y:home.y+Math.round(radius*Math.sin(angle))};
  if(open(p)&&clear(p))return p;
 }
 return null;
}
export function stepSkyRespawns(f,hero,dt,world=f?.skyWorld){
 if(!Number.isFinite(dt)||dt<=0||!hasPendingSkyRespawn(f))return;
 const live=f.foes.filter(o=>o.hp>0);
 for(const o of f.foes){
  if(o.hp>0)continue;
  o.engaged=false;o.moving=false;clearSkyAttack(o);
  o.respawnRemaining=Math.max(0,(o.respawnRemaining??skyRespawnDelay(o))-dt);
  if(o.respawnRemaining>1e-8)continue;
  const spot=safeSkyReturn({x:o.homeX,y:o.homeY},hero,live,world);
  if(!spot)continue;
  Object.assign(o,spot,{hp:o.maxHp||3,fade:0,hitTime:0,rest:1.2,moving:false,engaged:false,respawnRemaining:null,skyRewardClaimed:false,cloudRecovery:null,skyTurn:0,walk:0});
  live.push(o);
 }
}
function createSkyCreatures(f,hero){
 if(f.foes.length)return;
 f.patrolOrigin={x:hero.x,y:hero.y};
 // Standalone flight callers remain usable before a coastline is supplied.
 // The full island prepares these same actors while the hero is still grounded.
 f.foes=SKY_CREATURE_KINDS.map((kind,i)=>{
  const school=Math.floor(i/SCHOOL_SIZE),x=hero.x+4+(school%4)*10,y=hero.y-4+Math.floor(school/4)*12+(i%SCHOOL_SIZE)*3;
  const hp=skyProfile(kind).hp;
  return {id:i===0?'sky-bat':i===1?'sky-dragonfly':`sky-patrol-${i}`,kind,type:'slime',hp,maxHp:hp,x,y,homeX:x,homeY:y,phase:i*2,school,patrolPhase:school*2.399,engaged:false};
 });
}
// Space keeps a live selected target, otherwise acquires the nearest local foe.
export function requestSkyAttack(f,hero){
 let foe=f.foes.find(o=>o.id===f.target&&o.hp>0);
 if(!foe)foe=f.foes.filter(o=>o.hp>0&&Math.hypot(o.x-hero.x,o.y-hero.y)<=8).sort((a,b)=>Math.hypot(a.x-hero.x,a.y-hero.y)-Math.hypot(b.x-hero.x,b.y-hero.y))[0];
 f.target=foe?.id||null;f.goal=null;return foe||null;
}
export function startIslandFlight(f,hero){if(f.active)return false;createSkyCreatures(f,hero);f.active=true;f.anchor={x:hero.x,y:hero.y};f.goal=null;f.target=null;f.age=0;f.landing=0;f.cooldown=0;f.invulnerable=1;f.attackers=[];f.reachedOpenSky=false;return true;}
export function landIslandFlight(f,hero,canLand){if(!f.active)return false;const p=canLand(Math.round(hero.x),Math.round(hero.y))?hero:f.anchor;hero.x=p.x;hero.y=p.y;hero.moving=false;f.active=false;f.landing=.25;f.goal=null;f.target=null;f.shots=[];return true;}
export function safeFlightSave(s,f){return f.active?{...s,hero:{...s.hero,...f.anchor,moving:false},fox:{...s.fox,x:f.anchor.x-1,y:f.anchor.y}}:s;}
export function ensureSkyPatrols(f,hero,isLand,width,height){
 if(f.seeded)return f.foes;
 createSkyCreatures(f,hero);
 // Schools follow the actual multi-lobed coastline, not a rectangular world
 // border. One clear grid tile accommodates the entire rounded patrol orbit,
 // so schools can float close enough to shore to see before taking off.
 const candidates=[];
 for(let x=-7;x<=width+7;x+=2)for(let y=-7;y<=height+7;y+=2){
  let clear=true,near=false;
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(isLand(x+dx,y+dy))clear=false;
  if(!clear)continue;
  for(let dx=-7;dx<=7&&!near;dx++)for(let dy=-7;dy<=7;dy++)if(isLand(x+dx,y+dy)){near=true;break;}
  if(near)candidates.push({x,y});
 }
 const seenSchools=new Set(),schools=candidates.flatMap(center=>{
  const neighbors=candidates.filter(p=>p!==center&&Math.hypot(p.x-center.x,p.y-center.y)<=4.2);
  // Equal-distance neighbors can face left, right, up or down. Retaining these
  // four compact orientations lets framing choose an inward-facing coastal
  // triangle rather than forcing its third member beyond the screen edge.
  return [0,1,2,3].map(orientation=>{
   const members=[center],ordered=[...neighbors].sort((a,b)=>{
    const near=Math.hypot(a.x-center.x,a.y-center.y)-Math.hypot(b.x-center.x,b.y-center.y);
    return near||(orientation===0?a.x-b.x||a.y-b.y:orientation===1?b.x-a.x||b.y-a.y:orientation===2?a.y-b.y||a.x-b.x:b.y-a.y||b.x-a.x);
   });
   for(const p of ordered)if(members.every(q=>{const d=Math.hypot(p.x-q.x,p.y-q.y);return d>=HOME_SPACING&&d<=6;})){members.push(p);if(members.length===SCHOOL_SIZE)break;}
   return {members,x:members.reduce((n,p)=>n+p.x,0)/members.length,y:members.reduce((n,p)=>n+p.y,0)/members.length};
  }).filter(s=>{
   if(s.members.length!==SCHOOL_SIZE)return false;
   const id=s.members.map(p=>`${p.x},${p.y}`).sort().join(';');if(seenSchools.has(id))return false;seenSchools.add(id);return true;
  });
 });
 const chosen=[],spots=[],distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const departureDistance=p=>{
  const projectedDistance=Math.hypot((p.x-hero.x)-(p.y-hero.y),((p.x-hero.x)+(p.y-hero.y))*18/35);
  // Sprite heads and the upper HUD need room above their ground points. Score
  // every member, not only the school center, so the closest wildlife appears
  // in the middle of the scene rather than behind the opaque controls.
  const framingPenalty=p.members.reduce((n,q)=>{
   const px=((q.x-hero.x)-(q.y-hero.y))*35,py=(q.x+q.y-hero.x-hero.y)*18;
   return n+(Math.max(0,-120-py)+Math.max(0,Math.abs(px)-474))*8/35;
  },0);
  return projectedDistance+framingPenalty;
 };
 for(let i=0;i<Math.ceil(f.foes.length/SCHOOL_SIZE);i++){
  const options=schools.filter(s=>s.members.every(p=>spots.every(q=>distance(p,q)>=7)));
  if(!options.length)break;
  // Two nearby schools are visible before the first takeoff. The remaining
  // schools fill the far coasts so exploration continues to reveal wildlife.
  options.sort((a,b)=>i<2?departureDistance(a)-departureDistance(b):Math.min(...chosen.map(q=>distance(b,q)))-Math.min(...chosen.map(q=>distance(a,q))));
  chosen.push(options[0]);spots.push(...options[0].members);
 }
 if(!spots.length)return f.foes;
 if(spots.length<f.foes.length)f.foes.length=spots.length;
 const eliteSchool=chosen.reduce((best,school,index)=>school.x>chosen[best].x?index:best,0);
 f.foes.forEach((o,i)=>{const school=Math.floor(i/SCHOOL_SIZE),center=chosen[school];setSkyKind(o,coastalSchool(center.x,center.y,school===eliteSchool)[i%SCHOOL_SIZE]);Object.assign(o,spots[i],{homeX:spots[i].x,homeY:spots[i].y,school,patrolPhase:school*2.399});});
 f.skyWorld={isLand,width,height};f.seeded=true;return f.foes;
}
// Legacy callers may still prepare the coast just after their first takeoff.
export function positionSkyCreatures(f,isLand,width,height){return ensureSkyPatrols(f,f.patrolOrigin||f.anchor||{x:0,y:0},isLand,width,height);}
export function stepIslandFlight(f,hero,dt,input,width,height){if(!Number.isFinite(dt)||dt<=0)return{hurt:false,dx:0,dy:0,attack:null};dt=Math.min(.05,dt);if(input.x||input.y){f.goal=null;f.target=null;}let dx=input.x,dy=input.y;const selected=f.foes.find(o=>o.id===f.target&&o.hp>0);if(selected){const d=Math.hypot(selected.x-hero.x,selected.y-hero.y);if(d>2.7){dx=selected.x-hero.x;dy=selected.y-hero.y;}else{dx=dy=0;}}
 if((input.x||input.y)){f.goal=null;f.target=null;}else if(!selected&&f.goal){dx=f.goal.x-hero.x;dy=f.goal.y-hero.y;if(Math.hypot(dx,dy)<.12){f.goal=null;dx=dy=0;}}
 const d=Math.hypot(dx,dy),step=Math.min(d,dt*FLIGHT_SPEED),nx=hero.x+(d?dx/d*step:0),ny=hero.y+(d?dy/d*step:0);hero.moving=d>.01;if(flightBounds({x:nx,y:ny},width,height)){hero.x=nx;hero.y=ny;}else{f.goal=null;hero.moving=false;}
 const event=stepSkyCreatures(f,hero,dt,true);return {...event,dx:hero.moving?dx:0,dy:hero.moving?dy:0,attack:selected&&Math.hypot(selected.x-hero.x,selected.y-hero.y)<=3&&!f.cooldown?selected:null};}
export function stepSkyCreatures(f,hero,dt,engage=false){
 if(!Number.isFinite(dt)||dt<=0)return {hurt:false};
 // Only simulation dt counts. Paused, hidden, indoor and modal callers skip
 // this step; elapsed wall-clock time never advances a respawn timer.
 f.age+=dt;f.patrolAge=(f.patrolAge||0)+dt;f.cooldown=Math.max(0,f.cooldown-dt);f.invulnerable=Math.max(0,f.invulnerable-dt);
 stepSkyRespawns(f,hero,dt);
 const distance=skyDistance,live=f.foes.filter(o=>o.hp>0),attacking=engage&&f.active;
 const withinHome=o=>!Number.isFinite(o.homeX)||distance({x:o.homeX,y:o.homeY},hero)<14;
 const old=f.attackers||[],near=live.filter(o=>distance(o,hero)<7&&withinHome(o)).sort((a,b)=>distance(a,hero)-distance(b,hero));
 const target=near.find(o=>o.id===f.target),ids=target?[target.id]:[];
 if(attacking){for(const id of [...old,...near.map(o=>o.id)])if(ids.length<SKY_MAX_ATTACKERS&&!ids.includes(id)&&live.some(o=>o.id===id&&distance(o,hero)<9&&withinHome(o)))ids.push(id);}
 f.attackers=attacking?ids:[];
 let hurt=stepSkyShots(f,hero,dt,attacking);
 for(const o of f.foes){
  if(o.hp<=0)continue;
  recoverEnemy(o,dt,!attacking||distance(o,hero)>9);
  const profile=skyProfile(o);o.skyPulse=Math.max(0,(o.skyPulse||0)-dt);
  const slot=f.attackers.indexOf(o.id),chasing=slot>=0,phase=o.patrolPhase??o.phase??0;
  o.engaged=chasing;
  if(!chasing)clearSkyAttack(o);
  if(o.skyDash&&chasing){hurt=stepSkyDash(f,o,hero,Math.min(dt,.05),p=>!f.skyWorld||flightBounds(p,f.skyWorld.width,f.skyWorld.height))||hurt;continue;}
  // Three distinct flanks keep pursuit readable instead of converging on the
  // hero's body. A windup holds position for the whole warning circle.
  const flank=slot*Math.PI*2/SKY_MAX_ATTACKERS,radius=Math.max(1.2,profile.skyRange*.65)+Math.max(0,slot)*.08;
  let tx=chasing?hero.x+Math.cos(flank)*radius:o.homeX+Math.sin(f.patrolAge*.4+phase)*PATROL_RADIUS_X;
  let ty=chasing?hero.y+Math.sin(flank)*radius:o.homeY+Math.cos(f.patrolAge*.4+phase)*PATROL_RADIUS_Y;
  if(chasing){for(const q of live){if(q===o)continue;const d=distance(o,q);if(d>0&&d<2.1){tx+=(o.x-q.x)/d*(2.1-d);ty+=(o.y-q.y)/d*(2.1-d);}}}
  const od=Math.hypot(tx-o.x,ty-o.y),n=o.windup>0&&chasing?0:Math.min(od,dt*(chasing?profile.skySpeed:.65));
  if(od&&n){const nx=o.x+(tx-o.x)/od*n,ny=o.y+(ty-o.y)/od*n;if(!f.skyWorld||flightBounds({x:nx,y:ny},f.skyWorld.width,f.skyWorld.height)){o.x=nx;o.y=ny;}}
  o.moving=n>.001;o.walk=(o.walk||0)+n*8;o.hitTime=Math.max(0,(o.hitTime||0)-dt);o.rest=Math.max(0,(o.rest||0)-dt);o.facing=tx-ty>o.x-o.y?1:-1;
  if(!chasing){o.windup=0;continue;}
  if(o.windup>0){o.windup=Math.max(0,o.windup-dt);if(!o.windup)hurt=releaseSkyAttack(f,o,hero)||hurt;}
  else if(distance(o,hero)<profile.skyRange&&!o.rest)beginSkyAttack(o,hero);
 }
 return {hurt};
}
