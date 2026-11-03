import {blocked,collisionSnapshot} from './world.mjs';
import {encounterFor} from './rig/encounters.mjs';
import {isChasing} from './rig/wildBehavior.mjs';
import {homeGatheringSpot} from './rig/homeAdventure.mjs';
import {wildRestricted as nearHome} from './rig/homeSafety.mjs';
import {stepEliteRespawns} from './rig/eliteRespawn.mjs';
const patrols=new WeakMap();
function patrolPath(s,o,seed){
 const isBlocked=collisionSnapshot(s);
 const homeDistance=Math.hypot(o.x-o.home.x,o.y-o.home.y),radius=Math.max(3.8,homeDistance+.5),start={x:Math.round(o.x),y:Math.round(o.y)},queue=[start],previous=new Map([[`${start.x},${start.y}`,null]]);
 for(let i=0;i<queue.length&&i<90;i++)for(const[dx,dy]of [[1,0],[0,1],[-1,0],[0,-1]]){
  const p={x:queue[i].x+dx,y:queue[i].y+dy},key=`${p.x},${p.y}`;
  if(previous.has(key)||Math.hypot(p.x-o.home.x,p.y-o.home.y)>radius||nearHome(s,p.x,p.y)||isBlocked(p.x,p.y))continue;
  previous.set(key,queue[i]);queue.push(p);
 }
 const choices=queue.filter(p=>Math.hypot(p.x-o.x,p.y-o.y)>1.5&&(homeDistance<=4||Math.hypot(p.x-o.home.x,p.y-o.home.y)<homeDistance-.75));if(!choices.length)return [];
 let p=choices[seed%choices.length];const path=[];while(p){path.unshift(p);p=previous.get(`${p.x},${p.y}`);}return path.slice(1);
}
// Peaceful roaming is separate from chase/attack behavior, including Creative.
export function stepCreatureLife(s,d,dt){
 if(d.paused||!Number.isFinite(dt)||dt<=0)return;
 const revived=stepEliteRespawns(s,d,dt);if(revived){patrols.delete(revived);if(Object.hasOwn(revived,'cloudPatrol'))revived.cloudPatrol=null;}
 for(const o of s.objects){
  if(o.type!=='slime'||o.hp<=0||o.raid||o.isSummoned===true||!o.home||o.windup||o.rest>0||o.slow>0||o.hitTime>0||o.spiritStun>0||(!s.creative&&isChasing(o)))continue;
  const encounter=encounterFor(o);if(encounter?.move==='stormhorn')continue;
  const nearCombat=encounter?Math.hypot(s.hero.x-o.home.x,s.hero.y-o.home.y)<=6&&Math.hypot(o.x-s.hero.x,o.y-s.hero.y)<6:Math.hypot(o.x-s.hero.x,o.y-s.hero.y)<4;
  if(!s.creative&&(d.phase!=='day'||nearCombat&&!homeGatheringSpot(s,d)||o.dash))continue;
  const seed=[...o.id].reduce((n,c)=>n+c.charCodeAt(0),0);let patrol=o.cloudPatrol||patrols.get(o);
  if(!patrol){patrol={path:[],wait:0,trip:0};if(Object.hasOwn(o,'cloudPatrol'))o.cloudPatrol=patrol;else patrols.set(o,patrol);}
  if(patrol.wait>0){patrol.wait-=dt;continue;}
  if(!patrol.path.length){patrol.path=patrolPath(s,o,seed+patrol.trip++*7);if(!patrol.path.length){patrol.wait=.7;continue;}}
  const p=patrol.path[0];if(nearHome(s,p.x,p.y)||blocked(s,p.x,p.y)){patrol.path=[];continue;}
  const dx=p.x-o.x,dy=p.y-o.y,len=Math.hypot(dx,dy),distance=Math.min(len,Math.min(dt,.1)*(o.kind==='stone'?.46:o.kind==='runner'?.9:.7));
  if(len<=distance){o.x=p.x;o.y=p.y;patrol.path.shift();if(!patrol.path.length)patrol.wait=.35+(seed%4)*.15;}
  else{const nx=o.x+dx/len*distance,ny=o.y+dy/len*distance;if(blocked(s,Math.round(nx),Math.round(ny))){patrol.path=[];patrol.wait=.2;}else{o.x=nx;o.y=ny;}}
 }
}
export function idleBreath(time,seed=0){return 1+Math.sin(time*2+seed)*.012;}
