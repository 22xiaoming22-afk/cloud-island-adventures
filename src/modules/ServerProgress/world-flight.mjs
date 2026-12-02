import {land,blocked,WORLD_WIDTH,WORLD_HEIGHT,advanceDefense} from '../../../outputs/sky-island-preview/world.mjs';
import {flightState,startIslandFlight,landIslandFlight,stepIslandFlight,ensureSkyPatrols,isFlightShore,shouldAutoLand,stepSkyRespawns,queueSkyRespawn} from '../../../outputs/sky-island-preview/rig/islandFlight.mjs';
import {claimSkyReward} from '../../../outputs/sky-island-preview/rig/coastalWildlife.mjs';
import {rareDamage,rareGuard} from '../../../outputs/sky-island-preview/rig/realmState.mjs';
import {recoverAtHome} from '../../../outputs/sky-island-preview/rig/homeExit.mjs';
import {starterTools} from '../../../outputs/sky-island-preview/cave/starterJourney.mjs';
export const atFlightEdge=p=>isFlightShore(p,land);
const skyWorld={isLand:land,width:WORLD_WIDTH,height:WORLD_HEIGHT};
export function advanceGroundedSky(next,elapsedMs){
 if(!next.flight?.active&&next.flight&&!next.cave&&next.state.homestead?.location?.kind!=='house')stepSkyRespawns(next.flight,next.state.hero,Math.min(500,elapsedMs)/1000,skyWorld);
}
export function applyFlight(next,cmd,now,weapon){
 const s=next.state;
 if(cmd.kind==='takeoff'){
  if(next.cave||next.flight?.active||!starterTools(s).flight||!atFlightEdge(s.hero)||blocked(s,Math.round(s.hero.x),Math.round(s.hero.y)))return 'protected';
  const f=next.flight??flightState();ensureSkyPatrols(f,s.hero,land,WORLD_WIDTH,WORLD_HEIGHT);delete f.skyWorld;
  if(!startIslandFlight(f,s.hero))return 'protected';next.flight=f;f.position={...s.hero};f.input={x:0,y:0};return null;
 }
 const f=next.flight;if(!f?.active||!['flight_input','sky_attack','land'].includes(cmd.kind))return 'wrong_scene';
 if(cmd.kind==='flight_input'&&![cmd.x,cmd.y].every(v=>Number.isInteger(v)&&Math.abs(v)<=1))return 'invalid_command';
 if(cmd.kind==='sky_attack'&&(typeof cmd.target!=='string'||!f.foes.some(o=>o.id===cmd.target&&o.hp>0)))return 'unknown_target';
 for(const foe of f.foes)foe.cloudRecovery??=null;
 f.skyWorld=skyWorld;
 const canLand=(x,y)=>!blocked(s,x,y);
 function finish(){landIslandFlight(f,f.position,canLand);Object.assign(s.hero,{x:Math.round(f.position.x),y:Math.round(f.position.y),moving:false});Object.assign(s.fox,s.hero);f.position=null;f.input={x:0,y:0};}
 if(cmd.kind==='land'||shouldAutoLand(f,f.position,land)){finish();delete f.skyWorld;return null;}
 function strike(o){if(!o||o.hp<=0||f.cooldown>0||Math.hypot(o.x-f.position.x,o.y-f.position.y)>3)return;f.cooldown=.8;o.hp=Math.max(0,o.hp-rareDamage(s,weapon.id));o.hitTime=.3;if(!o.hp){queueSkyRespawn(o);if(claimSkyReward(s,o))s.defeated++;f.target=null;}}
 let left=Math.max(0,Math.min(500,now-next.last));while(left&&f.active){
  const ms=Math.min(50,left);left-=ms;const dt=ms/1000,ev=stepIslandFlight(f,f.position,dt,f.input,WORLD_WIDTH,WORLD_HEIGHT);
  if(shouldAutoLand(f,f.position,land)){finish();break;}
  if(ev.attack)strike(ev.attack);if(ev.hurt&&!rareGuard(s)&&--s.hp<=0){finish();f.landing=0;f.attackers=[];f.shots=[];recoverAtHome(s);break;}
  advanceDefense(s,next.defense,dt,{heroAway:true});
 }
 if(f.active){if(cmd.kind==='flight_input')f.input={x:cmd.x,y:cmd.y};else{const o=f.foes.find(o=>o.id===cmd.target&&o.hp>0);if(o){f.input={x:0,y:0};f.target=o.id;f.goal=null;strike(o);}}}
 delete f.skyWorld;return null;
}
