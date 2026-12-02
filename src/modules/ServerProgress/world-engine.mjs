import {clearStormhornThreats} from '../../../outputs/sky-island-preview/rig/encounters.mjs';
// Trusted rules only. The caller supplies a private server checkpoint and its clock;
// never accept world, coordinates of actors, damage, inventory or elapsed time from a client.
import {fresh,defenseState,blocked,land,costs,hit,collisionSnapshot,advanceDefense,readyForNight} from '../../../outputs/sky-island-preview/world.mjs';
import {constructionEdit,placeConstruction,removeConstruction,moveConstruction,turnConstruction,undoConstruction,restoreConstructionHistory,boundedConstructionHistory} from '../../../outputs/sky-island-preview/construction.mjs';
import {blueprints,buildBlueprint,stepHomes,interactHome} from '../../../outputs/sky-island-preview/building.mjs';
import {currentWeapon} from '../../../outputs/sky-island-preview/equipment.mjs';
import {canAttackTarget} from '../../../outputs/sky-island-preview/rig/targetApproach.mjs';
import {stepWildBehavior} from '../../../outputs/sky-island-preview/rig/wildBehavior.mjs';
import {stepCreatureLife} from '../../../outputs/sky-island-preview/creature-life.mjs';
import {nearHome} from '../../../outputs/sky-island-preview/rig/homeSafety.mjs';
import {addFloor,changeFloor,craft,enterHome,homestead,insideRoute,placeFurniture} from '../../../outputs/sky-island-preview/homestead.mjs';
import {homeExit,recoverAtHome,rescueExit} from '../../../outputs/sky-island-preview/rig/homeExit.mjs';
import {craftStoryNest} from '../../../outputs/sky-island-preview/rig/homeBuilding.mjs';
import {adventure,collectHomeGift,homeStage,stepHomeCare,welcomeFox,homeGatheringSpot} from '../../../outputs/sky-island-preview/rig/homeAdventure.mjs';
import {combatParticipants,attackPreparation} from '../../../outputs/sky-island-preview/rig/combatPressure.mjs';
import {firstNightUnlocked} from '../../../outputs/sky-island-preview/rig/playability.mjs';
import {encounterFor,shielded,stepEncounters,encounterShots,restoreEncounterShots} from '../../../outputs/sky-island-preview/rig/encounters.mjs';
import {retreatProtected} from '../../../outputs/sky-island-preview/rig/combatBoundary.mjs';
import {recoverEnemy} from '../../../outputs/sky-island-preview/cave/enemyRecovery.mjs';
import {REALMS,REALM_GEAR,newRealmRun,realmWork,realmPath} from '../../../outputs/sky-island-preview/rig/realmState.mjs';
import {realmExitResult} from '../../../outputs/sky-island-preview/rig/realmExit.mjs';
import {taskDefinition} from '../../../outputs/sky-island-preview/rig/islandTasks.mjs';
import {beginRealmPhrase,answerRealmPhrase} from '../../../outputs/sky-island-preview/rig/realmPhrases.mjs';
import {advanceTrailFinds,beginTrailReview,answerTrailReview} from './world-trail-finds.mjs';
import {applyFlight,advanceGroundedSky} from './world-flight.mjs';
import {bindDefense} from '../../../outputs/sky-island-preview/rig/fortifications.mjs';
import {starterTools} from '../../../outputs/sky-island-preview/cave/starterJourney.mjs';
import {CAVES} from '../../../outputs/sky-island-preview/cave/caveContent.mjs';
import {newCaveRun,caveAttack,caveRoute,caveStep} from '../../../outputs/sky-island-preview/cave/caveEngine.mjs';
import {SNOW_ID,SNOW_GATE,SNOW_HALL_START,newSnowRun,newSnowHallRun,normalizeSnowProgress,attackSnow,stepSnow,claimSnowVictory,claimSnowHallVictory} from '../../../outputs/sky-island-preview/cave/snowIsland.mjs';
import {SNOW_ICE_GATE} from '../../../outputs/sky-island-preview/rig/snowPreparation.mjs';
import {nearbyRescue} from '../../../outputs/sky-island-preview/cave/phraseRescue.mjs';
import {settleRescuedCave} from '../../../outputs/sky-island-preview/cave/caveCompletion.mjs';
import {claimPrismrootVault,populatePrismrootVault} from '../../../outputs/sky-island-preview/cave/dungeon.mjs';
import {maxHeroHp} from '../../../outputs/sky-island-preview/rig/speakingHealth.mjs';
import {rareDamage,rareGuard} from '../../../outputs/sky-island-preview/rig/realmState.mjs';
import {weaponFeel} from '../../../outputs/sky-island-preview/rig/weaponFeel.mjs';
import {isLiveIslandObject} from '../../../outputs/sky-island-preview/rig/meadowTrees.mjs';

const shape=(c,keys)=>!!c&&typeof c==='object'&&!Array.isArray(c)&&Object.keys(c).length===keys.length&&keys.every(k=>Object.hasOwn(c,k));
const id=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(v);
const vec=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&Math.abs(x)<=1&&Math.abs(y)<=1;
const fail=reason=>({ok:false,reason});
// Server time, server collision and server-owned actor HP. No live clock is
// awarded for a player being offline. Persist active shots across requests.
export function advanceOutdoorCombat(s,d,combat,elapsed){
 restoreEncounterShots(s,combat.shots||[]);
 const tools=starterTools(s);let left=Math.max(0,Math.min(600,elapsed));
 while(left>0){
  const ms=Math.min(left,100),dt=ms/1000;left-=ms;combat.immune=Math.max(0,(combat.immune||0)-dt);
  const indoors=s.homestead?.location?.kind==='house';
  advanceDefense(s,d,dt,{heroAway:indoors});stepHomes(s,dt);stepHomeCare(s,d,dt);
  if(indoors){clearStormhornThreats(s);continue;}
  const safe=nearHome(s,s.hero.x,s.hero.y)||!!homeGatheringSpot(s,d);
  const participants=tools.fight&&!safe&&d.phase==='day'?combatParticipants(s,encounterFor):new Set();
  let contact=false;
  for(const o of s.objects){
   if(o.type!=='slime')continue;
   o.cloudRecovery??=null;o.cloudChase??=null;o.cloudPatrol??=null;
   recoverEnemy(o,dt,safe||retreatProtected(s,o,encounterFor(o))||Math.hypot(o.x-s.hero.x,o.y-s.hero.y)>9);
   o.rest=Math.max(0,(o.rest||0)-dt);o.hitTime=Math.max(0,(o.hitTime||0)-dt);o.leap=Math.max(0,(o.leap||0)-dt);
   if(o.hp<=0||o.raid||encounterFor(o))continue;
   if(!participants.has(o)){o.windup=0;continue;}
   const distance=Math.hypot(s.hero.x-o.x,s.hero.y-o.y);
   if(o.windup>0){o.windup=Math.max(0,o.windup-dt);if(o.windup===0){o.castSerial=(o.castSerial||0)+1;contact=contact||distance<1.65;o.rest=1.5;}}
   else if(!o.rest&&distance<1.3)o.windup=attackPreparation(o.kind);
  }
  let cache;const hits=stepEncounters(s,{...d,paused:!tools.fight},dt,(x,y)=>(cache??=collisionSnapshot(s))(x,y));
  if((hits.length||contact||d.heroHit)&&!(combat.immune>0)){combat.immune=2;if(!rareGuard(s))s.hp--;
   if(s.hp<=0){s.hp=maxHeroHp(s);Object.assign(s.hero,{x:7,y:9,moving:false});}}
  stepWildBehavior(s,d,dt);stepCreatureLife(s,d,dt);
 }
 combat.shots=encounterShots(s);
}
export function freshServerWorld(now){
 if(!Number.isSafeInteger(now)||now<0)throw Error('invalid_clock');
 return {version:1,state:fresh(),defense:defenseState(),last:now,nextStep:now,nextHit:now,cave:null};
}
export function applyWorldIntent(prior,c,now,{liveClock=false,trailActive=true}={}){
 if(!Number.isSafeInteger(now)||now<prior.last)return fail('invalid_clock');
 // A swing at the end of a predicted path uses ONE receipt and server clock.
 // Only legal movement survives a miss; the client can never supply damage.
 if((c?.kind==='steer_path'||c?.kind==='walk_path')&&Object.hasOwn(c,'strike')){
  if(!id(c.strike))return fail('invalid_command');
  const {strike,...path}=c,moved=applyWorldIntent(prior,path,now,{liveClock});
  if(!moved.ok)return moved;
  const hit=applyWorldIntent(moved.next,{kind:'attack',target:strike},now);
  return hit.ok?hit:['unknown_target','out_of_range','protected','cooldown'].includes(hit.reason)?moved:hit;
 }
 // A short walk is one transaction, not a client-authored position. Replay
 // ordinary steps against the same collision, combat and server clock rules.
 if(c?.kind==='walk_path'){
  if(!shape(c,['kind','fromX','fromY','dirs'])||!Number.isSafeInteger(c.fromX)||!Number.isSafeInteger(c.fromY)||typeof c.dirs!=='string'||!/^[NESW]{1,4}$/.test(c.dirs))return fail('invalid_command');
  if(prior.cave||prior.flight?.active)return fail('wrong_scene');
  if(c.fromX!==Math.round(prior.state.hero.x)||c.fromY!==Math.round(prior.state.hero.y))return fail('blocked');
  const first=now-(c.dirs.length-1)*TILE_STEP_MS;
  if(first<Math.max(liveClock?0:prior.last,prior.nextStep))return fail('cooldown');
  if(liveClock){
   // Autonomous combat has already advanced the clock. Consume movement credit
   // without rewinding it and without simulating combat a second time per step.
   let result={ok:true,next:prior};
   for(const dir of c.dirs){const [x,y]={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]}[dir];
    result=applyWorldIntent({...result.next,nextStep:0},{kind:'step',x,y},now);
    if(!result.ok)return result;
   }
   result.next.nextStep=now+TILE_STEP_MS;return result;
  }
  let result={ok:true,next:prior},t=first;
  for(const d of c.dirs){const [x,y]={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]}[d];result=applyWorldIntent(result.next,{kind:'step',x,y},t);if(!result.ok)return result;t+=TILE_STEP_MS;}
  return result;
 }
 const bindings={home_enter:['id'],home_leave:[],home_walk:['x','y'],home_craft:['recipe'],home_add_floor:[],home_change_floor:['direction'],home_place_nest:['x','y'],home_welcome:[],home_story_start:[],home_story_gift:['gift'],home_craft_nest:[],takeoff:[],land:[],flight_input:['x','y'],sky_attack:['target'],outdoor_tick:[],start_night:[],undo_build:[],blueprint:['plan','x','y','turn'],move_building:['x','y','toX','toY','whole'],rotate_building:['x','y'],harvest_garden:['x','y'],step:['x','y'],gather:['target'],attack:['target'],build:['x','y','piece','turn'],remove:['x','y','piece'],equip_realm:['id','wear'],realm_enter:['id'],realm_begin:[],realm_answer:['question','choice'],realm_work:['step'],realm_claim:[],realm_walk:['x','y'],cave_enter:['id'],cave_input:['x','y'],cave_attack:['target'],trail_begin:['words','pileId'],trail_answer:['word','choice','pileId'],snow_hall:[],snow_walk:['x','y'],cave_phrase_begin:[],cave_phrase_rescue:['question','answer'],cave_leave:[]};
 bindings.steer_path=['fromX','fromY','dirs'];
 if(!c||!Object.hasOwn(bindings,c.kind)||!shape(c,['kind',...bindings[c.kind]]))return fail('invalid_command');
 if(c.kind==='steer_path'){
  if(typeof c.dirs!=='string'||!c.dirs.length||c.dirs.length>MAX_STEER_BATCH||/[^0-7]/.test(c.dirs))return fail('invalid_command');
  if(prior.cave||prior.flight?.active)return fail('wrong_scene');
  if(now-(c.dirs.length-1)*STEP_MS<prior.nextStep)return fail('cooldown');
 }
 // Failed or stale actions can never leak partial changes to the stored row.
 const next=structuredClone(prior),s=next.state,d=next.defense;
 bindDefense(s,d);
 if(s.creative||d.paused)return fail('world_paused');
 if(s.hp<=0)return fail('not_alive');
 const w=currentWeapon(s),tool=starterTools(s);
 const room=s.homestead?.location;
 if(c.kind.startsWith('home_')){
  if(next.cave||next.flight?.active)return fail('wrong_scene');
  if(c.kind==='home_enter'){
   if(room||typeof c.id!=='string'||!/^\d{1,3},\d{1,3}$/.test(c.id)||enterHome(s,c.id))return fail('out_of_range');
   s.fortifications.openGates=s.fortifications.openGates.filter(id=>id!==c.id);
  }else if(c.kind==='home_leave'){
   if(room?.kind!=='house')return fail('wrong_scene');
   const exit=homeExit(s,room.id)||rescueExit(s);if(!exit)return fail('blocked');
   s.hero={...exit};s.fox={...exit};homestead(s).location=null;
  }else if(c.kind==='home_story_start'){
   if(room||homeStage(s)!=='start')return fail('protected');
   adventure(s).started=true;
  }else if(c.kind==='home_story_gift'){
   if(!collectHomeGift(s,c.gift))return fail('protected');
  }else if(c.kind==='home_craft_nest'){
   if(homeStage(s)!=='home'||!craftStoryNest(s).startsWith('Nest ready!'))return fail('protected');
  }else{
   if(room?.kind!=='house')return fail('wrong_scene');
   if(c.kind==='home_walk'){
    const path=insideRoute(s,c.x,c.y);if(!path.length)return fail('blocked');
    Object.assign(room,path.at(-1));
   }else if(c.kind==='home_craft'){
    if(!['planks','stairs'].includes(c.recipe)||!craft(s,c.recipe).startsWith('Made '))return fail('protected');
   }else if(c.kind==='home_add_floor'){
    if(!addFloor(s).startsWith('Floor '))return fail('protected');
   }else if(c.kind==='home_change_floor'){
    if(![-1,1].includes(c.direction)||!changeFloor(s,c.direction))return fail('out_of_range');
   }else if(c.kind==='home_place_nest'){
    if(placeFurniture(s,'nest',c.x,c.y)!=='Placed!')return fail('protected');
   }else if(c.kind==='home_welcome'&&!welcomeFox(s,room.id))return fail('protected');
  }
  return {ok:true,next};
 }
 if(room?.kind==='house'&&c.kind!=='outdoor_tick')return fail('wrong_scene');
 if(next.flight?.active||['takeoff','land','flight_input','sky_attack'].includes(c.kind)){
  const error=applyFlight(next,c,now,w);if(error)return fail(error);next.last=now;return {ok:true,next};
 }
 if(!next.cave)advanceOutdoorCombat(s,d,next.combat??={immune:0,shots:[]},now-prior.last);
 advanceGroundedSky(next,now-prior.last);
 if(c.kind==='trail_answer'||c.kind==='trail_begin'){
  const error=(c.kind==='trail_begin'?beginTrailReview:answerTrailReview)(next,c);if(error)return fail(error);next.last=now;return {ok:true,next};
 }
 if(trailActive)advanceTrailFinds(next,now-prior.last);
 if(next.cave){
  const {run}=next.cave;for(const enemy of run.enemies)enemy.cloudRecovery??=null;
  const realm=next.cave.realm?REALMS.find(r=>r.id===next.cave.id):null;
  const snow=next.cave.snow===true;
  if(!['cave_attack','cave_input','cave_leave',...(snow?['snow_hall','snow_walk']:realm?['realm_begin','realm_answer','realm_work','realm_claim','realm_walk']:['cave_phrase_begin','cave_phrase_rescue'])].includes(c.kind))return fail('wrong_scene');
  if(c.kind==='cave_input'&&!vec(c.x,c.y))return fail('invalid_command');
  if(c.kind==='cave_attack'&&(!id(c.target)||!run.enemies.some(e=>e.id===c.target&&e.hp>0)))return fail('unknown_target');
  // A reading prompt anchors the player at the acknowledged encounter; the
  // previous chase/path must not carry the child away while choosing an answer.
  if(c.kind==='snow_walk'){
   if(!Number.isInteger(c.x)||!Number.isInteger(c.y)||!run.layout.floor.has(c.x+','+c.y))return fail('blocked');
   run.target=null;run.path=caveRoute(run.hero,{x:c.x,y:c.y},run.layout);next.cave.input=null;
  }
  if(c.kind==='snow_hall'){
   const hall=next.cave.hall===true,gate=hall?SNOW_HALL_START:SNOW_ICE_GATE;
   if(Math.hypot(run.hero.x-gate.x,run.hero.y-gate.y)>=3)return fail('out_of_range');
   const active=hall?next.cave.outside:newSnowHallRun(run.hp,run.maxHp);
   if(!active)return fail('wrong_scene');
   active.hp=run.hp;active.maxHp=run.maxHp;active.target=null;active.path=[];active.moving=false;
   next.cave={id:SNOW_ID,snow:true,hall:!hall,run:active,input:null,...(!hall?{outside:{...run,target:null,path:[],moving:false}}:{})};
   next.last=now;return {ok:true,next};
  }
  if(c.kind==='cave_phrase_begin'){
   if(!nearbyRescue(next.cave,s.caveAdventure))return fail('out_of_range');
   next.cave.input=null;run.path=[];run.target=null;run.moving=false;
  }
  if(c.kind==='realm_begin'){
   if(!beginRealmPhrase(s,realm.id,run,now))return fail('out_of_range');next.cave.input=null;run.path=[];run.target=null;
  }
  const weapon={...w,duration:weaponFeel(w).duration};
  // Integrate only the *previously accepted* controls; a late request cannot
  // back-date a swing. Idle/offline time never earns unattended progress.
  run.damageRoll=wid=>rareDamage(s,wid);run.guard=()=>rareGuard(s);
  let ms=Math.min(500,now-prior.last);
  while(ms>0&&run.hp>0){const t=Math.min(ms,50);(snow?stepSnow:caveStep)(run,t/1000,weapon,next.cave.input);ms-=t;}
  run.damageRoll=null;run.guard=null;
  const defeated=run.events.filter(e=>e.name.startsWith('death:')).length;
  run.events.length=0;
  if(defeated)s.defeated+=defeated;
  if(snow)(next.cave.hall?claimSnowHallVictory:claimSnowVictory)(s,run);
  else if(run.enemies.some(e=>e.boss&&e.hp===0))claimPrismrootVault(s.caveAdventure,s.materials);
  if(run.hp<=0){
   // Rescue receipts require a living cave scene to grant the spirit reward.
   // Leave this hit for the next simulation tick if it races an answer.
   if(c.kind==='cave_phrase_rescue')return fail('not_alive');
   recoverAtHome(s);next.cave=null;next.nextHit=now+800;next.last=now;
   return {ok:true,next};
  }
  if(c.kind==='cave_phrase_rescue'){
   const q=nearbyRescue(next.cave,s.caveAdventure);
   if(!q)return fail('out_of_range');
   if(c.question!==q.id||!q.choices.some(([key])=>key===c.answer))return fail('invalid_command');
   if(c.answer!==q.answer)return fail('wrong_answer');
   s.caveAdventure.rescued.push(next.cave.id);settleRescuedCave(run,s.caveAdventure,next.cave.id);next.cave.input=null;
  }
  if(realm){
   if(c.kind==='realm_answer'){const err=answerRealmPhrase(s,realm.id,run,c.question,c.choice);if(err)return fail(err);}
   if(c.kind==='realm_work'&&(s.realmProgress.runs[realm.id].step!==c.step||!realmWork(s,realm.id,run.hero)))return fail('out_of_range');
   if(c.kind==='realm_walk'){if(!Number.isInteger(c.x)||!Number.isInteger(c.y)||!run.layout.floor.has(c.x+','+c.y))return fail('blocked');run.path=realmPath(run,{x:c.x,y:c.y});next.cave.input=null;run.target=null;}
   if(c.kind==='realm_claim'&&realmExitResult(s,realm.id,run.hero).kind!=='claimed')return fail('out_of_range');
  }
  if(c.kind==='cave_leave'||c.kind==='realm_claim'){
   s.hp=run.hp;next.cave=null;next.nextHit=now+800;
  }else{
   s.hp=run.hp;
   if(c.kind==='cave_input')next.cave.input=c.x||c.y?{x:c.x,y:c.y}:null;
   if(c.kind==='cave_attack'){run.target=c.target;(snow?attackSnow:caveAttack)(run,weapon);}
  }
 }else if(c.kind==='outdoor_tick'){
  if(now-prior.last<200)return fail('cooldown');
 }else if(c.kind==='start_night'){
  if(!firstNightUnlocked(s,d)||!readyForNight(d))return fail('protected');
  s.hero={x:7,y:9};s.fox={x:6,y:10};
 }else if(c.kind==='steer_path'){
  if(s.hero.x!==c.fromX||s.hero.y!==c.fromY)return fail('blocked');
  const clear=collisionSnapshot(s),old={...s.hero};
  for(const dir of c.dirs){const p=steerPoint(s.hero,Number(dir),clear);if(!p)return fail('blocked');Object.assign(s.hero,p);}
  // Consume server-clock credit instead of resetting it at packet arrival.
  // Resetting to now discarded partial intervals and rejected legitimate next
  // batches under response jitter. Credit stays bounded to one legal batch.
  Object.assign(s.fox,{x:old.x,y:old.y});
  next.nextStep=Math.max(prior.nextStep,now-(MAX_STEER_BATCH-1)*STEP_MS)+c.dirs.length*STEP_MS;
 }else if(c.kind==='step'){
  if(!vec(c.x,c.y)||Math.abs(c.x)+Math.abs(c.y)!==1)return fail('invalid_command');
  if(now<next.nextStep)return fail('cooldown');
  const x=Math.round(s.hero.x)+c.x,y=Math.round(s.hero.y)+c.y;
  if(blocked(s,x,y))return fail('blocked');
  if(!blocked(s,Math.round(s.hero.x),Math.round(s.hero.y)))Object.assign(s.fox,{x:s.hero.x,y:s.hero.y});Object.assign(s.hero,{x,y});next.nextStep=now+TILE_STEP_MS;
 }else if(c.kind==='gather'||c.kind==='attack'){
  if(!id(c.target))return fail('invalid_command');
  const o=s.objects.find(a=>a.id===c.target&&isLiveIslandObject(a));
  if(!o||(c.kind==='gather'?!['tree','rock'].includes(o.type):o.type!=='slime'))return fail('unknown_target');
  if(now<next.nextHit)return fail('cooldown');
  if(c.kind==='attack'&&(!tool.fight||retreatProtected(s,o,encounterFor(o))||shielded(o)))return fail('protected');
  const occupied=(x,y)=>!(c.kind==='gather'&&x===o.x&&y===o.y)&&blocked(s,x,y);
  if(!canAttackTarget(s.hero,o,c.kind==='gather'?1.85:w.range,occupied))return fail('out_of_range');
  hit(s,o,w.id);next.nextHit=now+Math.ceil(1000*(c.kind==='gather'?.8:w.cooldown));
 }else if(c.kind==='undo_build'){
  if(!tool.build)return fail('protected');restoreConstructionHistory(s,next.buildHistory);
  if(!undoConstruction(s,d).ok)return fail('invalid_construction');next.buildHistory=boundedConstructionHistory(s);
 }else if(['blueprint','move_building','rotate_building','harvest_garden'].includes(c.kind)){
  if(!tool.build||!Number.isInteger(c.x)||!Number.isInteger(c.y)||!land(c.x,c.y))return fail('invalid_construction');
  const key=c.x+','+c.y;
  if(c.kind==='harvest_garden'){
   if(!s.tiles.get(key)?.garden||Math.hypot(s.hero.x-c.x,s.hero.y-c.y)>2)return fail('out_of_range');
   if((s.gardenTimers.get(key)||0)<25)return fail('cooldown');
   if(!interactHome(s,c.x,c.y)?.startsWith('Your garden is ready!'))return fail('invalid_construction');
  }else{
   if(c.kind==='blueprint'&&(typeof c.plan!=='string'||!Object.hasOwn(blueprints,c.plan)||!Number.isInteger(c.turn)||c.turn<0||c.turn>3))return fail('invalid_construction');
   if(c.kind==='move_building'&&(typeof c.whole!=='boolean'||!Number.isInteger(c.toX)||!Number.isInteger(c.toY)||!land(c.toX,c.toY)))return fail('invalid_construction');
   restoreConstructionHistory(s,next.buildHistory);
   const result=constructionEdit(s,d,()=>c.kind==='blueprint'?buildBlueprint(s,c.plan,c.x,c.y,c.turn):c.kind==='move_building'?moveConstruction(s,d,key,c.toX+','+c.toY,c.whole):turnConstruction(s,key));
   if(!result.ok)return fail('invalid_construction');next.buildHistory=boundedConstructionHistory(s);
  }
 }else if(c.kind==='build'||c.kind==='remove'){
  if(!tool.build||!Number.isInteger(c.x)||!Number.isInteger(c.y)||!land(c.x,c.y)||typeof c.piece!=='string'||!Object.hasOwn(costs,c.piece)||
    (c.kind==='build'&&(!Number.isInteger(c.turn)||c.turn<0||c.turn>3)))return fail('invalid_construction');
  restoreConstructionHistory(s,next.buildHistory);
  const edit=constructionEdit(s,d,()=>c.kind==='build'?placeConstruction(s,c.x,c.y,c.piece,c.turn):removeConstruction(s,d,c.x+','+c.y,c.piece));
  if(!edit.ok)return fail('invalid_construction');next.buildHistory=boundedConstructionHistory(s);
 }else if(c.kind==='equip_realm'){
  const gear=REALM_GEAR.find(g=>g.id===c.id);
  if(!gear||typeof c.wear!=='boolean'||!s.rareGear?.owned?.includes(c.id)||!tool.gear)return fail('protected');
  if(gear.type==='armor')s.rareGear.armor=c.wear?gear.id:null;
  else if(c.wear)s.weapon=gear.id;else return fail('invalid_command');
 }else if(c.kind==='realm_enter'){
  const realm=REALMS.find(r=>r.id===c.id),portal=realm&&taskDefinition(realm.id);
  if(!portal||!tool.fight||Math.hypot(s.hero.x-portal.x,s.hero.y-portal.y)>=4)return fail('out_of_range');
  next.cave={id:realm.id,realm:true,input:null,run:newRealmRun(s,realm.id)};
 }else if(c.kind==='cave_enter'&&c.id===SNOW_ID){
  if(!tool.fight||Math.hypot(s.hero.x-SNOW_GATE.x,s.hero.y-SNOW_GATE.y)>2.5)return fail('out_of_range');
  s.snowIsland=normalizeSnowProgress(s.snowIsland);s.snowIsland.visited=true;
  next.cave={id:SNOW_ID,snow:true,hall:false,input:null,run:newSnowRun(s.hp,maxHeroHp(s))};
 }else if(c.kind==='cave_enter'){
  const cave=CAVES.find(e=>e.id===c.id);if(!cave||!tool.fight||Math.hypot(s.hero.x-cave.x,s.hero.y-cave.y)>2.5)return fail('out_of_range');
  const run=newCaveRun(s.hp,cave.id,maxHeroHp(s));
  if(cave.dungeon)populatePrismrootVault(run);else{run.enemies.forEach((e,i)=>{e.kind=cave.enemies[i];});settleRescuedCave(run,s.caveAdventure,cave.id);}
  next.cave={id:cave.id,run,input:null};s.caveAdventure.visits++;
 }else return fail('wrong_scene');
 next.last=now;return {ok:true,next};
}
import {steerPoint,STEP_MS,TILE_STEP_MS,MAX_STEER_BATCH} from '../../../outputs/sky-island-preview/rig/steering.mjs';
