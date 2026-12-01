import {newCaveRun,caveAttack,caveStep,caveRoute,caveSight,caveStrikeDuration,type CaveEnemy,type CaveLayout,type CavePoint,type CaveRun,type CaveWeapon} from './caveEngine';

export const SNOW_ID='snow-island';
export const SNOW_GATE={x:27,y:11};
export const SNOW_START={x:10,y:38};
export const SNOW_BOSS_POINT={x:49,y:13};
export const SNOW_ART='/assets/cultivation/snow-island';
export const SNOW_BUILDINGS=[
 {name:'Snow Lodge',x:16,y:43,cell:0,size:260},
 {name:'Bell Tower',x:57,y:30,cell:1,size:280},
 {name:'Ice Gate',x:65,y:18,cell:2,size:245},
] as const;
export const SNOW_HALL_START={x:4,y:24};
export const SNOW_CREATURES=[
 {id:'snow-puff',name:'Snow Puff',hp:6,size:86,speed:1.5,windup:.40,reach:1.1,rest:1.1},
 {id:'ice-crab',name:'Ice Crab',hp:7,size:92,speed:1.25,windup:.48,reach:1.2,rest:1.15},
 {id:'snow-bat',name:'Snow Bat',hp:5,size:90,speed:1.95,windup:.34,reach:1.15,rest:1.05,flying:true},
 {id:'ice-wolf',name:'Ice Wolf',hp:14,size:130,speed:2,windup:.45,reach:1.45,rest:1,elite:true},
 {id:'snow-king',name:'Snow King',hp:42,size:225,speed:1.1,windup:.65,reach:1.8,rest:1.45,boss:true},
] as const;
export const SNOW_BOSS_HP=SNOW_CREATURES.find(c=>c.id==='snow-king')!.hp;
export const SNOW_PRESSURE={notice:8,enrage:.6,pulseNormal:7,pulseEnraged:4.8,pulseWarning:.95,firstSummon:6,summonInterval:13,maxHelpers:3} as const;
export const SNOW_REGIONS=[
 {name:'Snow Camp',x:10,y:38,color:'#e1c995'},
 {name:'White Woods',x:22,y:30,color:'#76b4b4'},
 {name:'Ice Lake',x:28,y:26,color:'#76b7db'},
 {name:'Wolf Hill',x:43,y:39,color:'#a7a1c5'},
 {name:'King Hill',x:49,y:13,color:'#c4ab65'},
 {name:'Bell Tower',x:57,y:30,color:'#e1c995'},
 {name:'Ice Gate',x:65,y:18,color:'#76b7db'},
];
export const snowCreature=(id:string)=>SNOW_CREATURES.find(c=>c.id===id)||SNOW_CREATURES[0];
export type SnowProgress={visited:boolean;bossCleared:boolean;rewardClaimed:boolean;wins:number;hallCleared:boolean};
export function normalizeSnowProgress(raw?:Partial<SnowProgress>):SnowProgress{return{visited:raw?.visited===true,bossCleared:raw?.bossCleared===true,rewardClaimed:raw?.rewardClaimed===true,wins:Math.max(0,Math.min(9999,Math.floor(Number(raw?.wins)||0))),hallCleared:raw?.hallCleared===true };}
export function snowLand(x:number,y:number){
 const edge=((x-31)/29)**2+((y-29)/24)**2;
 const bite=x<15&&y<23||x>50&&y>40;
 const lake=((x-35)/6)**2+((y-26)/4)**2<1;
 const east=((x-59)/19)**2+((y-27)/23)**2<1;
 return (edge<1&&!bite||east)&&!lake;
}
export function snowLayout():CaveLayout{
 const floor=new Set<string>();for(let x=2;x<79;x++)for(let y=4;y<54;y++)if(snowLand(x,y))floor.add(`${x},${y}`);
 return{id:SNOW_ID,start:{...SNOW_START},friend:{...SNOW_BOSS_POINT},lamps:[],water:[],enemies:[],floor,tiles:[...floor].map(k=>{const[x,y]=k.split(',').map(Number);return{x,y};})};
}
type SnowEnemy=CaveEnemy&{home:CavePoint;respawnAt?:number};
export type SnowRun=CaveRun&{enemies:SnowEnemy[];pulse:number;pulseWait:number;pulsePoint:CavePoint|null;summonWait:number;victory:boolean};
function enemy(kind:string,x:number,y:number,index:number):SnowEnemy{const c=snowCreature(kind);return{id:`snow-${index}`,kind,x,y,home:{x,y},hp:c.hp,maxHp:c.hp,attackReach:c.reach,attackWindup:c.windup,moveSpeed:c.speed,boss:'boss'in c&&c.boss,path:[],think:0,memory:0,warn:0,rest:1,slow:0,facing:1,hitTime:0,moving:false,walk:0};}
export function newSnowRun(hp=5,maxHp=5):SnowRun{
 const run=newCaveRun(hp,undefined,maxHp) as SnowRun;run.layout=snowLayout();run.hero={...SNOW_START};
 const points:[string,number,number][]=[['snow-puff',19,33],['snow-puff',23,28],['snow-puff',27,38],['ice-crab',29,24],['ice-crab',39,29],['ice-crab',40,20],['snow-bat',20,21],['snow-bat',29,15],['snow-bat',37,38],['snow-bat',48,30],['snow-puff',31,44],['ice-wolf',43,39],['ice-wolf',37,15],['snow-king',49,13],['snow-puff',53,35],['ice-crab',60,39],['snow-bat',64,30],['snow-bat',68,22],['ice-wolf',61,14],['ice-crab',70,33],['snow-puff',54,43],['snow-bat',58,23]];
 run.enemies=points.map(([kind,x,y],i)=>enemy(kind,x,y,i));run.pulse=0;run.pulseWait=SNOW_PRESSURE.pulseNormal;run.pulsePoint=null;run.summonWait=SNOW_PRESSURE.firstSummon;run.victory=false;return run;
}
// A separate, replayable five-room run. No outdoor actors or progress are reset.
export function newSnowHallRun(hp=5,maxHp=5):SnowRun{
 const run=newSnowRun(hp,maxHp),floor=new Set<string>();
 for(const[x0,y0,x1,y1]of [[2,21,9,27],[7,22,15,24],[13,13,16,24],[14,12,25,15],[23,5,26,15],[24,4,35,9],[19,18,27,23],[23,14,25,19]])for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)floor.add(`${x},${y}`);
 run.layout={id:'snow-hall',start:{...SNOW_HALL_START},friend:{x:30,y:6},floor,tiles:[...floor].map(k=>{const[x,y]=k.split(',').map(Number);return{x,y};}),lamps:[{x:8,y:23},{x:15,y:18},{x:24,y:13},{x:28,y:6}],water:[],enemies:[]};
 run.hero={...SNOW_HALL_START};run.enemies=[enemy('ice-crab',12,23,0),enemy('snow-bat',15,16,1),enemy('ice-wolf',22,20,2),enemy('ice-crab',24,11,3),enemy('snow-bat',26,7,4),enemy('snow-king',31,6,5)];
 const boss=run.enemies[5];boss.hp=boss.maxHp=54;return run;
}
export function claimSnowHallVictory(state:{snowIsland?:SnowProgress;materials:{stone:number;crystal:number}},run:SnowRun){
 if(run.layout.id!=='snow-hall'||run.victory||!run.enemies.some(e=>e.boss&&e.hp<=0))return null;
 run.victory=true;state.snowIsland=normalizeSnowProgress(state.snowIsland);const first=!state.snowIsland.hallCleared;state.snowIsland.hallCleared=true;
 if(first){state.materials.crystal+=12;state.materials.stone+=6;}
 return{first,crystal:first?12:0,stone:first?6:0};
}
export function claimSnowVictory(state:{snowIsland?:SnowProgress;materials:{stone:number;crystal:number}},run:SnowRun){
 if(run.victory||!run.enemies.some(e=>e.kind==='snow-king'&&e.hp<=0))return null;
 run.victory=true;for(const enemy of run.enemies)if(enemy.id.startsWith('snow-help'))enemy.hp=0;state.snowIsland=normalizeSnowProgress(state.snowIsland);state.snowIsland.bossCleared=true;state.snowIsland.wins++;
 const first=!state.snowIsland.rewardClaimed;if(first){state.materials.stone+=10;state.materials.crystal+=20;state.snowIsland.rewardClaimed=true;}
 return{first,stone:first?10:0,crystal:first?20:0};
}
export function snowTravelPace(strike:CaveRun['strike']){
 if(!strike)return 1;
 // Ease in around windup and out during recovery without a change at impact.
 const phase=Math.max(0,Math.min(1,strike.time/caveStrikeDuration(strike.weapon)));
 return 1-.14*Math.sin(Math.PI*phase)**2;
}
export function attackSnow(run:SnowRun,weapon:CaveWeapon){
 const started=caveAttack(run,weapon);
 if(started)run.target=null;
 return started;
}
export function stepSnow(run:SnowRun,dt:number,weapon:CaveWeapon,input:CavePoint|null=null){
 dt=Math.min(.05,Math.max(0,dt));const guard=run.guard,safe=Math.hypot(run.hero.x-run.layout.start.x,run.hero.y-run.layout.start.y)<(run.layout.id==='snow-hall'?2.5:5);
 const warnings=new Set(run.enemies.filter(e=>e.warn>0).map(e=>e.id));
 // A snow-only notice radius and recovery. Home-island/cave balance stays intact.
 if(!safe)for(const e of run.enemies)if(e.hp>0&&Math.hypot(e.x-run.hero.x,e.y-run.hero.y)<SNOW_PRESSURE.notice&&caveSight(e,run.hero,run.layout))e.memory=Math.max(e.memory,4);
 const previousStrike=run.strike;
 if(safe)run.guard=()=>true;caveStep(run,dt,weapon,input,snowTravelPace);run.guard=guard;
 if(run.strike&&run.strike!==previousStrike)run.target=null;
 for(const e of run.enemies){
  if(warnings.has(e.id)&&e.warn<=0&&e.leap) e.rest=snowCreature(e.kind).rest;
  if(e.hp<=0){
   if(e.id.startsWith('snow-help'))continue;
   if(e.respawnAt===undefined)e.respawnAt=run.clock+(e.boss?600:e.kind==='ice-wolf'?180:90);
   if(run.clock>=e.respawnAt&&Math.hypot(e.home.x-run.hero.x,e.home.y-run.hero.y)>(e.boss?12:9)&&
    (!e.boss||!run.enemies.some(other=>other!==e&&other.hp>0&&Math.hypot(other.x-e.home.x,other.y-e.home.y)<1.5))){
    Object.assign(e,{...e.home,hp:e.maxHp,path:[],think:0,memory:0,warn:0,rest:1.5,slow:0,hitTime:0,leap:0,moving:false,walk:0,respawnAt:undefined});
    if(e.boss)run.victory=false;
   }
   continue;
  }
  // Shared caveStep owns recovery; do not heal twice in snow scenes.
  // The camp remains safe. Pursuers return home rather than camping the exit.
  if(safe){e.memory=0;e.warn=0;e.rest=.2;if(Math.hypot(e.x-e.home.x,e.y-e.home.y)<.05){e.moving=false;e.path=[];continue;}if(e.think<=0||!e.path.length){e.path=caveRoute(e,e.home,run.layout);e.think=.6;}const next=e.path[0];if(next){const dx=next.x-e.x,dy=next.y-e.y,d=Math.hypot(dx,dy),step=Math.min(d,(e.moveSpeed||1)*dt);if(d){e.x+=dx/d*step;e.y+=dy/d*step;e.moving=true;e.walk=(e.walk||0)+step*8;e.facing=dx-dy>=0?1:-1;}if(step>=d)e.path.shift();}}
 }
 const boss=run.enemies.find(e=>e.boss&&e.hp>0);if(!boss||Math.hypot(boss.x-run.hero.x,boss.y-run.hero.y)>9){run.pulse=0;run.pulsePoint=null;return;}
 if(run.pulse>0){run.pulse=Math.max(0,run.pulse-dt);if(!run.pulse&&run.pulsePoint){if(Math.hypot(run.hero.x-run.pulsePoint.x,run.hero.y-run.pulsePoint.y)<2.5&&run.immune<=0){if(!run.guard?.())run.hp=Math.max(0,run.hp-1);run.immune=1;run.events.push({name:'hurt'});}run.events.push({name:'snow-burst'});run.pulsePoint=null;}}
 else if((run.pulseWait-=dt)<=0){run.pulse=SNOW_PRESSURE.pulseWarning;run.pulsePoint={...run.hero};run.pulseWait=boss.hp<=boss.maxHp*SNOW_PRESSURE.enrage?SNOW_PRESSURE.pulseEnraged:SNOW_PRESSURE.pulseNormal;}
 if(boss.hp<=boss.maxHp*SNOW_PRESSURE.enrage&&(run.summonWait-=dt)<=0){run.summonWait=SNOW_PRESSURE.summonInterval;const alive=run.enemies.filter(e=>e.id.startsWith('snow-help')&&e.hp>0).length;if(alive<SNOW_PRESSURE.maxHelpers)for(const[dx,dy]of [[-2,0],[0,2]].slice(0,SNOW_PRESSURE.maxHelpers-alive)){if(run.layout.floor.has(`${Math.round(boss.x+dx)},${Math.round(boss.y+dy)}`)){const n=enemy('snow-puff',Math.round(boss.x+dx),Math.round(boss.y+dy),run.enemies.length);n.id='snow-help-'+run.enemies.length;n.memory=5;run.enemies.push(n);}}}
}
