import {enemyHitReaction,enemyPreparation} from './combatRecovery';
import {recoverEnemy} from './enemyRecovery';
import {attackAim,updateStrikeAim} from './combatAim';
export type CavePoint={x:number;y:number};
export type CaveWeapon={id:string;kind:string;range:number;cooldown:number;speed?:number;slow?:number;duration?:number};
// Gait is transient presentation state; optional fields also accept older in-memory enemies.
export type CaveEnemy=CavePoint&{id:string;kind:string;hp:number;maxHp:number;path:CavePoint[];think:number;memory:number;warn:number;rest:number;slow:number;facing:number;hitTime:number;leap?:number;castSerial?:number;moving?:boolean;walk?:number;boss?:boolean;vaultType?:string;attackReach?:number;attackWindup?:number;moveSpeed?:number;lastHitAt?:number;regen?:number;respawnAt?:number;cloudRecovery?:Parameters<typeof recoverEnemy>[0]['cloudRecovery']};
export const CAVE_START={x:3,y:17},CAVE_FRIEND={x:19,y:5};
export const CAVE_LAMPS=[{x:6,y:14},{x:10,y:10},{x:13,y:7},{x:18,y:5}];
export const CAVE_WATER=[{x:3,y:4},{x:4,y:4},{x:3,y:5},{x:4,y:5}];
const floor=new Set<string>();
for(const[x0,y0,x1,y1]of [[2,15,7,18],[5,11,8,16],[5,8,13,13],[11,4,14,10],[13,3,21,7],[16,10,22,15],[12,11,18,12],[2,3,5,8],[5,7,7,10]])for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)floor.add(`${x},${y}`);
for(const p of CAVE_WATER)floor.delete(`${p.x},${p.y}`);
export const caveTiles=[...floor].map(k=>{const[x,y]=k.split(',').map(Number);return{x,y};});
export type CaveLayout={id:string;start:CavePoint;friend:CavePoint;lamps:CavePoint[];water:CavePoint[];tiles:CavePoint[];floor:Set<string>;enemies:CavePoint[]};
const originalLayout:CaveLayout={id:'glow-grotto',start:CAVE_START,friend:CAVE_FRIEND,lamps:CAVE_LAMPS,water:CAVE_WATER,tiles:caveTiles,floor,enemies:[{x:9,y:11},{x:14,y:8},{x:19,y:13}]};
function makeLayout(id:string,rooms:number[][],lamps:number[][],enemies:number[][]):CaveLayout{
 const cells=new Set<string>();for(const[x0,y0,x1,y1]of rooms)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)cells.add(`${x},${y}`);
 const water=id==='crystal-hollow'?[{x:11,y:10},{x:12,y:10},{x:11,y:11},{x:12,y:11}]:[{x:4,y:4},{x:5,y:4}];for(const p of water)cells.delete(`${p.x},${p.y}`);
 return {id,start:{...CAVE_START},friend:{...CAVE_FRIEND},floor:cells,water,lamps:lamps.map(([x,y])=>({x,y})),enemies:enemies.map(([x,y])=>({x,y})),tiles:[...cells].map(k=>{const[x,y]=k.split(',').map(Number);return{x,y};})};
}
export const CAVE_LAYOUTS:Record<string,CaveLayout>={
 'glow-grotto':originalLayout,
 'crystal-hollow':makeLayout('crystal-hollow',[[2,15,7,18],[5,5,7,16],[5,5,20,7],[17,5,20,17],[5,15,19,17],[9,9,15,12],[6,10,10,11],[14,10,18,11]],[[6,14],[6,9],[10,6],[16,6],[18,12],[13,16],[14,11]],[[6,10],[13,6],[18,14]]),
 'moss-den':makeLayout('moss-den',[[2,15,12,18],[10,4,12,16],[4,9,18,11],[4,3,6,10],[17,5,19,11],[17,3,21,7],[10,13,19,14],[17,13,20,16]],[[7,16],[11,13],[11,9],[6,10],[5,6],[16,10],[18,7],[18,14]],[[11,12],[6,9],[18,14]]),
 'stormhorn-vault':makeLayout('stormhorn-vault',[[2,15,7,19],[6,16,14,18],[12,10,14,17],[13,10,23,12],[21,5,23,11],[22,5,35,7],[32,3,39,10],[14,16,26,18],[24,12,26,17],[25,10,34,12],[32,9,34,12],[8,18,10,24]],[[6,17],[13,15],[20,11],[22,7],[27,6],[34,7],[37,5],[25,16]],[[12,16],[21,11],[29,6]])
};
export const caveLayout=(id='glow-grotto')=>CAVE_LAYOUTS[id]||originalLayout;
export const caveWalkable=(x:number,y:number,layout:CaveLayout=originalLayout)=>layout.floor.has(`${Math.round(x)},${Math.round(y)}`);
export function caveSight(a:CavePoint,b:CavePoint,layout:CaveLayout=originalLayout){const distance=Math.hypot(b.x-a.x,b.y-a.y),steps=Math.max(1,Math.ceil(distance*5));for(let i=0;i<=steps;i++){const x=Math.round(a.x+(b.x-a.x)*i/steps),y=Math.round(a.y+(b.y-a.y)*i/steps);if(!caveWalkable(x,y,layout)&&!layout.water.some(p=>p.x===x&&p.y===y))return false;}return true;}
export function caveRoute(from:CavePoint,to:CavePoint,layout:CaveLayout=originalLayout):CavePoint[]{const caveWalkable=(x:number,y:number)=>layout.floor.has(`${Math.round(x)},${Math.round(y)}`);const start={x:Math.round(from.x),y:Math.round(from.y)},end={x:Math.round(to.x),y:Math.round(to.y)},key=(p:CavePoint)=>`${p.x},${p.y}`;if(!caveWalkable(end.x,end.y))return[];const queue=[start],previous=new Map<string,CavePoint|null>([[key(start),null]]);for(let i=0;i<queue.length;i++){const p=queue[i];if(key(p)===key(end))break;for(const[dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:p.x+dx,y:p.y+dy};if(caveWalkable(n.x,n.y)&&!previous.has(key(n))){previous.set(key(n),p);queue.push(n);}}}if(!previous.has(key(end)))return[];const path:CavePoint[]=[];let p:CavePoint|null=end;while(p&&key(p)!==key(start)){path.unshift(p);p=previous.get(key(p))||null;}return path;}
export const CAVE_WALK_SPEED=4.03;
export function newCaveRun(hp=5,id='glow-grotto',maximumHp=5){const layout=caveLayout(id),maxHp=Math.max(5,Math.min(10,Number.isInteger(maximumHp)?maximumHp:5));return{moveSpeed:CAVE_WALK_SPEED,damageRoll:null as null|((id:string)=>number),guard:null as null|(()=>boolean),layout,hero:{...layout.start},hp:Math.max(1,Math.min(maxHp,hp)),maxHp,path:[] as CavePoint[],target:null as string|null,face:1,facing:'front' as 'front'|'back'|'left'|'right',walk:0,moving:false,clock:0,cooldown:0,immune:0,attackTime:0,strike:null as null|{weapon:CaveWeapon;target:string|null;time:number;resolved:boolean;aim:ReturnType<typeof attackAim>},shots:[] as {x:number;y:number;dx:number;dy:number;distance:number;weapon:CaveWeapon}[],events:[] as {name:string;weapon?:CaveWeapon}[],discovered:new Set<string>(),enemies:[['moss',9,11,3],['runner',14,8,3],['stone',19,13,4]].map(([kind,,,hp],i)=>({id:`cave-enemy-${i}`,kind:String(kind),x:layout.enemies[i].x,y:layout.enemies[i].y,hp:Number(hp),maxHp:Number(hp),path:[],think:0,memory:0,warn:0,rest:1,slow:0,facing:-1,hitTime:0,moving:false,walk:0} as CaveEnemy))};}
export type CaveRun=ReturnType<typeof newCaveRun>;
export const VAULT_BOSS_HOME={x:36,y:6};
function stepCaveRespawn(run:CaveRun,enemy:CaveEnemy){
 // Snow owns its own encounter and victory flow; realms are puzzle scenes.
 if(!Object.hasOwn(CAVE_LAYOUTS,run.layout.id))return;
 const slot=/^cave-enemy-([0-2])$/.exec(enemy.id);
 const home=enemy.id==='prismroot-vault-boss'&&run.layout.id==='stormhorn-vault'?VAULT_BOSS_HOME:slot?run.layout.enemies[Number(slot[1])]:null;
 if(!home||!caveWalkable(home.x,home.y,run.layout))return;
 const delay=enemy.boss?600:300;
 const deadline=enemy.respawnAt;
 if(typeof deadline!=='number'||!Number.isFinite(deadline)||deadline>run.clock+delay+1e-6){enemy.respawnAt=run.clock+delay;return;}
 if(run.clock+1e-7<deadline||Math.hypot(run.hero.x-home.x,run.hero.y-home.y)<(enemy.boss?12:9)||
  run.enemies.some(other=>other!==enemy&&other.hp>0&&Math.hypot(other.x-home.x,other.y-home.y)<1.5))return;
 Object.assign(enemy,home,{hp:enemy.maxHp,path:[],think:0,memory:0,warn:0,rest:1.5,slow:0,hitTime:0,leap:0,moving:false,walk:0});
 if(Object.hasOwn(enemy,'cloudRecovery'))enemy.cloudRecovery=null;
 delete enemy.respawnAt;
}
const sightInLayout=caveSight,routeInLayout=caveRoute;
function move(actor:CavePoint,path:CavePoint[],speed:number,dt:number){const before={...actor};let budget=Math.max(0,speed*dt);while(path.length&&budget>0){const p=path[0],dx=p.x-actor.x,dy=p.y-actor.y,d=Math.hypot(dx,dy);if(d<.00001){path.shift();continue;}const step=Math.min(d,budget);actor.x+=dx/d*step;actor.y+=dy/d*step;budget-=step;if(step>=d)path.shift();}return Math.hypot(actor.x-before.x,actor.y-before.y)>.0001;}
function moveInput(actor:CavePoint,input:CavePoint,speed:number,dt:number,layout:CaveLayout){const caveWalkable=(x:number,y:number)=>layout.floor.has(`${Math.round(x)},${Math.round(y)}`);const d=Math.hypot(input.x,input.y);if(!d||speed<=0)return false;const old={...actor},x=actor.x+input.x/d*speed*dt,y=actor.y+input.y/d*speed*dt;if(caveWalkable(x,y)&&caveWalkable(x,actor.y)&&caveWalkable(actor.x,y)){actor.x=x;actor.y=y;}else{if(caveWalkable(x,actor.y))actor.x=x;if(caveWalkable(actor.x,y))actor.y=y;}return Math.hypot(actor.x-old.x,actor.y-old.y)>.0001;}
export function caveAttack(run:CaveRun,weapon:CaveWeapon){const caveTiles=run.layout.tiles,caveSight=(a:CavePoint,b:CavePoint)=>sightInLayout(a,b,run.layout),caveRoute=(a:CavePoint,b:CavePoint)=>routeInLayout(a,b,run.layout);if(run.cooldown>0||run.hp<=0)return false;const target=run.enemies.find(e=>e.id===run.target&&e.hp>0)||run.enemies.filter(e=>e.hp>0&&Math.hypot(e.x-run.hero.x,e.y-run.hero.y)<=weapon.range&&caveSight(run.hero,e)).sort((a,b)=>Math.hypot(a.x-run.hero.x,a.y-run.hero.y)-Math.hypot(b.x-run.hero.x,b.y-run.hero.y))[0];if(target&&(!caveSight(run.hero,target)||Math.hypot(target.x-run.hero.x,target.y-run.hero.y)>weapon.range)){const ends=caveTiles.filter(p=>Math.hypot(p.x-target.x,p.y-target.y)<=weapon.range&&caveSight(p,target)).sort((a,b)=>Math.hypot(a.x-run.hero.x,a.y-run.hero.y)-Math.hypot(b.x-run.hero.x,b.y-run.hero.y));run.path=[];for(const end of ends){const route=caveRoute(run.hero,end);if(route.length){run.path=route;break;}};return false;}const aim=attackAim(run.hero,target,run.facing,run.face);run.cooldown=weapon.cooldown;run.attackTime=.7;run.strike={weapon,target:target?.id||null,time:0,resolved:false,aim};run.face=aim.face;run.facing=aim.facing;return true;}
function hit(run:CaveRun,enemy:CaveEnemy,weapon:CaveWeapon){enemy.hp=Math.max(0,enemy.hp-(run.damageRoll?.(weapon.id)||1));enemy.hitTime=.25;enemy.lastHitAt=run.clock;enemy.regen=0;enemy.memory=Math.max(enemy.memory,5);enemyHitReaction(enemy,weapon,run.clock);run.events.push({name:'hit',weapon});run.events.push({name:(enemy.hp?'hurt:':'death:')+enemy.kind});}
export function caveStrikeDuration(weapon:CaveWeapon){return weapon.duration||Math.min(weapon.cooldown,.76);}
export function caveTravelPace(strike:CaveRun['strike']){
 if(!strike)return 1;
 const phase=Math.max(0,Math.min(1,strike.time/caveStrikeDuration(strike.weapon))),recovery=Math.max(0,Math.min(1,(phase-.46)/.54));
 // Damage delivery is not a locomotion state change. Ease out of the plant
 // instead of jumping from .55 straight to full speed on the release frame.
 return .55+.45*recovery*recovery*(3-2*recovery);
}
export function caveStep(run:CaveRun,dt:number,weapon:CaveWeapon,input:CavePoint|null=null,travelPace=caveTravelPace){const caveTiles=run.layout.tiles,caveSight=(a:CavePoint,b:CavePoint)=>sightInLayout(a,b,run.layout),caveRoute=(a:CavePoint,b:CavePoint)=>routeInLayout(a,b,run.layout),caveWalkable=(x:number,y:number)=>run.layout.floor.has(`${Math.round(x)},${Math.round(y)}`);dt=Math.min(.05,Math.max(0,dt));run.clock+=dt;run.cooldown=Math.max(0,run.cooldown-dt);run.immune=Math.max(0,run.immune-dt);run.attackTime=Math.max(0,run.attackTime-dt);const before={...run.hero},speed=run.moveSpeed*travelPace(run.strike);if(input){run.target=null;run.path=[];run.moving=moveInput(run.hero,input,speed,dt,run.layout);}else run.moving=move(run.hero,run.path,speed,dt);if(run.moving){run.walk+=Math.hypot(run.hero.x-before.x,run.hero.y-before.y)*2.25;const sx=run.hero.x-before.x-(run.hero.y-before.y),sy=(run.hero.x-before.x+run.hero.y-before.y)*.55;if(Math.hypot(sx,sy)>.001){run.face=sx>=0?1:-1;run.facing=Math.abs(sy)>Math.abs(sx)*.75?(sy>0?'front':'back'):(sx>0?'right':'left');}}
 if(run.strike){const strike=run.strike;strike.time+=dt;const duration=caveStrikeDuration(strike.weapon);run.attackTime=.7*Math.max(0,1-strike.time/duration);if(!strike.resolved&&strike.time>=duration*.46){strike.resolved=true;run.events.push({name:'release',weapon:strike.weapon});const target=run.enemies.find(e=>e.id===strike.target&&e.hp>0);if(target)strike.aim=updateStrikeAim(run.hero,target,strike.aim,strike.weapon.id);if(strike.weapon.speed&&target){run.shots.push({...run.hero,dx:strike.aim.dx,dy:strike.aim.dy,distance:0,weapon:strike.weapon});}else if(target&&caveSight(run.hero,target)&&Math.hypot(target.x-run.hero.x,target.y-run.hero.y)<=strike.weapon.range)hit(run,target,strike.weapon);}run.face=strike.aim.face;run.facing=strike.aim.facing;if(strike.time>=duration)run.strike=null;}
 for(let i=run.shots.length-1;i>=0;i--){const shot=run.shots[i],step=(shot.weapon.speed||7)*dt,n=Math.max(1,Math.ceil(step/.1));let stopped=false;for(let j=0;j<n;j++){shot.x+=shot.dx*step/n;shot.y+=shot.dy*step/n;shot.distance+=step/n;if(!caveWalkable(shot.x,shot.y)||shot.distance>=shot.weapon.range){stopped=true;break;}const e=run.enemies.find(e=>e.hp>0&&Math.hypot(e.x-shot.x,e.y-shot.y)<.45);if(e){hit(run,e,shot.weapon);stopped=true;break;}}if(stopped)run.shots.splice(i,1);}
 for(const e of run.enemies){
  e.moving=false;e.walk=e.walk??0;
  e.hitTime=Math.max(0,e.hitTime-dt);e.leap=Math.max(0,(e.leap||0)-dt);e.rest=Math.max(0,e.rest-dt);e.slow=Math.max(0,e.slow-dt);if(e.hp<=0){recoverEnemy(e,dt,false);stepCaveRespawn(run,e);continue;}
  const d=Math.hypot(e.x-run.hero.x,e.y-run.hero.y);e.memory=Math.max(0,e.memory-dt);if(d<7&&caveSight(e,run.hero))e.memory=5;e.think-=dt;
  recoverEnemy(e,dt,d>9&&e.memory<=0);
  if(e.warn>0){e.warn-=dt;if(e.warn<=0){e.leap=.35;e.castSerial=(e.castSerial||0)+1;run.events.push({name:'attack:'+e.kind});if(d<(e.attackReach??(e.boss?1.7:1.15))&&caveSight(e,run.hero)&&run.immune<=0){const guarded=run.guard?.()===true;if(!guarded)run.hp=Math.max(0,run.hp-1);run.immune=1;run.events.push({name:guarded?'shield':'hurt'});}e.rest=e.boss?1.8:1.3;}continue;}
  if(e.rest>0)continue;if(d<(e.attackReach??(e.boss?1.55:1.05))&&caveSight(e,run.hero)){e.warn=enemyPreparation(e.attackWindup??(e.boss?1.05:.55));e.path=[];continue;}
  if(e.memory>0){if(e.think<=0){e.path=caveRoute(e,run.hero);e.think=.55;}const beforeX=e.x,beforeY=e.y;move(e,e.path,e.slow>0?.6:e.moveSpeed??(e.boss?1.05:1.4),dt);const dx=e.x-beforeX,dy=e.y-beforeY,distance=Math.hypot(dx,dy);e.moving=distance>.0001;if(e.moving)e.walk+=distance*(e.kind==='stone'?6:9);if(Math.abs(dx-dy)>.001)e.facing=dx-dy>0?1:-1;}
 }
 if(run.target&&!run.strike&&run.cooldown<=0){const e=run.enemies.find(e=>e.id===run.target&&e.hp>0);if(e)caveAttack(run,weapon);else run.target=null;}
 for(const p of caveTiles)if(Math.hypot(p.x-run.hero.x,p.y-run.hero.y)<=5&&caveSight(run.hero,p))run.discovered.add(`${p.x},${p.y}`);
}
