import {islandURL} from './siteRuntime.mjs';
import {drawPlayerOverhead} from './playerOverhead.mjs';
import {maxHeroHp} from './speakingHealth.mjs';
import {syncRunHeroHealth,syncRunHealthToWorld} from './heroHealth.mjs';
import {SNOW_ART,SNOW_START,SNOW_GATE,SNOW_REGIONS,SNOW_BOSS_HP,SNOW_BUILDINGS,SNOW_HALL_START,snowLand,newSnowHallRun,claimSnowHallVictory,newSnowRun,attackSnow,stepSnow,snowCreature,snowTravelPace,claimSnowVictory,normalizeSnowProgress} from '../cave/snowIsland.mjs';
import {caveRoute,caveSight,caveStrikeDuration} from '../cave/caveEngine.mjs';
import {attackAim} from '../cave/combatAim.mjs';
import {gridAxes,ISLAND_WALK_SPEED} from './steering.mjs';
import {actorFrames} from './groundMotion.mjs';
import {createLocalCaveWalk} from './caveDisplayMotion.mjs';
import {createSnowHeroMotion} from './snowDisplayMotion.mjs';
import {adventureArtwork} from './decodedArtwork.mjs';
import {createAdventureRig} from './adventureRig.mjs';
import {rareArmorLoadout,rareDamage,rareGuard} from './snowIslandWear.mjs';
import {currentWeapon} from '../equipment.mjs';
import {drawEnemyHealth} from './enemyHealth.mjs';
import {hintDuration,setHintText} from './hintPresentation.mjs';
import {stopHintNarration} from './hintNarration.mjs';
import {drawTargetRing} from './ribbonCombat.mjs';
import {drawSpell,drawGroundSwingTrace} from './spellArt.mjs';
import {drawRareEquipment} from './rareGearUI.mjs';
import {ONLINE_GROUND_SWING_SECONDS} from './attackRenderMode.mjs';
import {weaponCue} from './weaponEffects.mjs';
import {createJumpMotion} from './jumpMotion.mjs';
import {islandEntranceArt} from './islandEntranceArt.mjs';
import {frameReady,renderRatio} from './playability.mjs';
import {performanceSession} from './performanceSession.mjs';
import {prepareSnowCoast,prepareOrganicSnowCoast,prepareSnowCoastRaster,drawSnowCliffs,drawSnowLip,drawSnowSurface} from './snowCoast.mjs';
import {drawLocalOcclusion} from './localOcclusion.mjs';
import {drawContactShadow,prepareSurfaceTiles,surfaceTileIndex,drawFloorEdges,drawSurfacePlane} from './artPolish.mjs';
import {drawWeaponImpact} from './weaponEffects.mjs';
import {createImpactLayer,playCombatContact} from './impactLayer.mjs';
import {createFrameLoop} from './frameLoop.mjs';
import {createPausePainting} from './pausePainting.mjs';
import {prepareRig} from './rigPreparation.mjs';
import {createTerrainViewport} from './terrainViewport.mjs';
import {drawSnowMotion,snowMotionFrame,prepareSnowMotion,pickSnowCreature,SNOW_WALK_ART} from './snowMotion.mjs';
import {SNOW_MOTION_FITS} from './snowMotionFits.mjs';
import {drawSnowLake} from './snowLake.mjs';
import {heroDrawSize} from './heroSize.mjs';
import {createHeroHitFeedback} from './heroHitFeedback.mjs';
import {snowMainTrail,snowTrailScenery} from './snowTrailScenery.mjs';
import {christmasTreeActor,snowChristmasTree} from './christmasTree.mjs';
import {SNOW_REQUIRED_ART,SNOW_ICE_GATE,snowEntryArtwork,snowApproachArtwork,loadConnectedSnowArtwork,prepareSnowVisit} from './snowPreparation.mjs';

// Independent scene: world coordinates, actors and transient combat never
// replace the home island's hero, objects, buildings or active save key.
export function mountSnowIsland({getState,save,notify,sounds,onOpen,onClose,onDefeat=()=>{},getWorldScale=()=>1,canEnter=()=>true,preview=false,sharedHero,cloudSend=null,cloudAttack=()=>{},readDirection=()=>({x:0,y:0}),drawTrail=()=>[]}){
 const css=document.createElement('link');css.rel='stylesheet';css.href=islandURL('/snow-island.css');document.head.append(css);
 const overlay=document.createElement('section');overlay.className='snow-island';overlay.hidden=true;overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Snow Island');
 overlay.innerHTML=`<header><div><small>A NEW BIG ISLAND</small><h2>Snow Island</h2><b data-load-percent hidden aria-live="off"></b></div><strong data-health></strong><button data-pause>Pause</button><button data-leave data-action-icon="home">Go home</button></header><div class="snow-boss" hidden><b>Snow King</b><progress max="30" value="30"></progress><span></span></div><canvas tabindex="0" role="img" aria-label="Snow Island map. Click to walk. Click a monster to attack."></canvas><div class="snow-hint" role="status" aria-live="polite"></div><footer><span data-region>Snow Camp</span><button data-gate hidden>Enter Ice Hall</button><button data-attack>Attack · Space</button></footer><div class="snow-result" hidden role="dialog" aria-modal="true" aria-label="Snow Island result"><article><div class="snow-boss-picture"></div><small>SNOW ISLAND</small><h2></h2><p></p><button data-again>Keep exploring</button><button data-home data-action-icon="home">Go home</button></article></div>`;
 document.body.append(overlay);const canvas=overlay.querySelector('canvas'),c=canvas.getContext('2d'),rig=sharedHero||createAdventureRig(),keys=new Set(),jump=createJumpMotion(),art={},loadErrors=new Set();
 const heroHitFeedback=createHeroHitFeedback(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const health=overlay.querySelector('[data-health]'),hint=overlay.querySelector('.snow-hint'),bossHud=overlay.querySelector('.snow-boss'),result=overlay.querySelector('.snow-result');
 const bossProgress=bossHud.querySelector('progress'),bossHP=bossHud.querySelector('span');
 const regionLabel=overlay.querySelector('[data-region]'),gate=overlay.querySelector('[data-gate]');
 const retry=document.createElement('button');retry.dataset.retry='';retry.textContent='Try loading again';retry.hidden=true;overlay.querySelector('footer').prepend(retry);
 retry.onclick=()=>{
  if(!open||ready||retry.disabled)return;
  if(cloudSend){void loadCloudScene();return;}
  open=false;void enter();
 };
 bossProgress.max=SNOW_BOSS_HP;bossProgress.value=SNOW_BOSS_HP;
 const bossAttack=document.createElement('button');bossAttack.textContent='Tap to attack';bossHud.append(bossAttack);
 bossAttack.onclick=()=>{if(open&&ready&&!paused&&result.hidden){const boss=run.enemies.find(e=>e.boss&&e.hp>0);if(boss)attack(boss.id);}};
 const entrance=document.createElement('button');entrance.className='snow-travel';entrance.innerHTML=`<span>❄</span><b>Snow Island</b><small>A new island to explore</small>`;entrance.onclick=()=>cloudSend?cloudSend({kind:'cave_enter',id:'snow-island'}):enter();document.querySelector('.travel').append(entrance);
 let coast=null,hallCoast=null;let telemetry=performanceSession();let effects=[];let outsideRun=null;const inHall=()=>run?.layout.id==='snow-hall';
 const animation=createFrameLoop(frame),coasts=new Map(),terrainView=createTerrainViewport(),pictures=new Map(),lastFailure=new Map();let visit=0,changingHall=false,nextPrefetch=0;
 const pausePainting=createPausePainting();
 let run=null,open=false,paused=false,last=0,W=900,H=600,z=1,ox=0,oy=0,ready=false,hallTile=null,campHeal=0,saveAt=0,hintUntil=0,wasBoss=false;
 const cloudHeroMotion=createSnowHeroMotion((x,y)=>run.layout.floor.has(`${Math.round(x)},${Math.round(y)}`));
 const cloudImpact=createImpactLayer();
 const localWalk=createLocalCaveWalk();
 const cloudEnemyFrames=actorFrames({pace:e=>Math.max(1,e.moveSpeed||1.4)*1.25,walkScale:9});
 let cloudDirection=null,cloudPaintedHero=null,cloudPaintedEnemies=null,cloudClock=0,cloudSwing=null,confirmedStrikeStart=null,nextSwingAt=0;
 function previewSwing(actor){
  const now=performance.now();
  if(!open||!ready||paused||changingHall||!result.hidden||!run||run.hp<=0||now<nextSwingAt)return;
  const weapon=currentWeapon(getState());
  // Already-paced local input must not wait for a second (possibly stale)
  // cooldown from the server. Hits and HP still come only from its snapshot.
  if(actor&&(Math.hypot(actor.x-run.hero.x,actor.y-run.hero.y)>weapon.range||!caveSight(run.hero,actor,run.layout)))return;
  const facing=cloudPaintedHero||run;
  const aim=attackAim(run.hero,actor,facing.facing,facing.face);
  nextSwingAt=now+Math.max(220,(weapon.cooldown||.5)*1000);
  cloudSwing={aim,weapon,until:now+ONLINE_GROUND_SWING_SECONDS*1000,predictedAt:actor?run.clock:undefined,sounded:true};
  sounds.play(weaponCue(weapon,'release'));
 }
 function syncCloudSwing(now){
  const strike=run.strike;
  if(!strike)return;
  const started=run.clock-strike.time;
  if(confirmedStrikeStart!==null&&Math.abs(started-confirmedStrikeStart)<.03)return;
  confirmedStrikeStart=started;
  // The acknowledgement confirms the local swing. Do not start it from frame one again.
  if(cloudSwing?.predictedAt!==undefined&&started>=cloudSwing.predictedAt-.03){
   cloudSwing.predictedAt=undefined;
   return;
  }
  const remaining=Math.max(0,1-strike.time/caveStrikeDuration(strike.weapon));
  cloudSwing={aim:strike.aim,weapon:strike.weapon,until:now+remaining*ONLINE_GROUND_SWING_SECONDS*1000};
 }
 function acceptCloudMotion(now){
  cloudHeroMotion.accept({...run.hero,hp:run.hp,walk:run.walk,face:run.face,facing:run.facing},now,!!run.path?.length);
  cloudEnemyFrames.accept(run.enemies,now);
  syncCloudSwing(now);
  cloudImpact.observe(run.enemies,now/1000,currentWeapon(getState()),(enemy,weapon)=>{
   if(Math.hypot(enemy.x-run.hero.x,enemy.y-run.hero.y)<9)playCombatContact(sounds,enemy,weapon);
  });
 }
 function resetCloudMotion(){cloudHeroMotion.reset();cloudEnemyFrames.reset();cloudImpact.reset();cloudPaintedHero=null;cloudPaintedEnemies=null;cloudClock=run?.clock||0;cloudSwing=null;confirmedStrikeStart=null;nextSwingAt=0;}
 function load(id,priority=8){
  if(art[id])return Promise.resolve(art[id]);
  const url=SNOW_REQUIRED_ART[id];
  if(pictures.has(id)){if(adventureArtwork.isPending(url))void adventureArtwork.load(url,priority);return pictures.get(id);}
  const job=adventureArtwork.load(url,priority).then(async im=>{
   if(SNOW_WALK_ART[id.replace(/-walk$/,'')])await prepareSnowMotion({[id]:im},SNOW_MOTION_FITS);
   if(id==='hall-ground')hallTile=prepareSurfaceTiles(im,'ice');
   art[id]=im;loadErrors.delete(id);lastFailure.delete(id);return im;
  }).catch(()=>{loadErrors.add(id);lastFailure.set(id,performance.now());return null;}).finally(()=>pictures.delete(id));
  pictures.set(id,job);return job;
 }
 const loadLabel=overlay.querySelector('[data-load-percent]');
 function showLoadPercent(value){loadLabel.hidden=false;loadLabel.textContent=value+'%';}
 function visitArtwork(scene,connected,current){
  const ids=snowEntryArtwork(scene).filter(id=>!connected||!id.endsWith('-walk'));
  let finished=0;
  showLoadPercent(0);
  const tracked=async id=>{
   const image=await load(id);
   if(image&&open&&current===visit&&!loadLabel.hidden)showLoadPercent(Math.round(90*++finished/ids.length));
   return image;
  };
  return connected?loadConnectedSnowArtwork(scene,tracked):Promise.all(ids.map(tracked)).then(items=>items.every(Boolean));
 }
 function warmScene(scene){return Promise.all(snowEntryArtwork(scene).map(id=>load(id))).then(items=>items.every(Boolean));}
 function prefetch(ids,limit=Infinity){
  const now=performance.now();
  for(const id of ids){
   if(pictures.size>=limit)return;
   if(!art[id]&&!pictures.has(id)&&(!lastFailure.has(id)||now-lastFailure.get(id)>4000))void load(id,2);
  }
 }
 function configureRun(next){heroHitFeedback.reset();run=next;if(inHall())prepareHallDecor(next.layout);const signature=run.layout.id+':'+[...run.layout.floor].join(';'),cached=coasts.get(signature);if(cached){coast=cached.coast;hallCoast=cached.hallCoast;}else{coast=inHall()?null:prepareOrganicSnowCoast(run.layout);hallCoast=inHall()?prepareSnowCoast(run.layout):null;coasts.set(signature,{coast,hallCoast});}if(art.cliff)prepareSnowCoastRaster(coast||hallCoast,art.cliff);run.damageRoll=id=>rareDamage(getState(),id);run.guard=()=>jump.dodging||Math.hypot(run.hero.x-run.layout.start.x,run.hero.y-run.layout.start.y)<(inHall()?2.5:5)||rareGuard(getState());}
 async function switchHall(){
  if(!open||!ready||changingHall||paused||!result.hidden)return;
  if(cloudSend){await cloudSend({kind:'snow_hall'});return;}
  syncRunHeroHealth(run,getState());
  if(!inHall()&&Math.hypot(run.hero.x-SNOW_ICE_GATE.x,run.hero.y-SNOW_ICE_GATE.y)>3)return;
  const current=visit,started=performance.now(),next=inHall()?outsideRun:newSnowHallRun(run.hp,run.maxHp);
  changingHall=true;keys.clear();
  if(!inHall()&&snowEntryArtwork(next).some(id=>!art[id]))say('Getting Ice Hall ready…',60);
  const loaded=inHall()||await visitArtwork(next,false,current);
  if(!open||visit!==current)return;
  changingHall=false;loadLabel.hidden=true;
  if(!loaded){say('Ice Hall could not load. Tap Enter Ice Hall to try again.');last=performance.now();return;}
  syncRunHeroHealth(run,getState());
  if(inHall()){const hp=run.hp,maxHp=run.maxHp;configureRun(outsideRun);outsideRun=null;run.maxHp=maxHp;run.hp=Math.min(maxHp,hp);say('Back at Ice Gate. Your island is unchanged.');}
  else{next.hp=run.hp;next.maxHp=run.maxHp;outsideRun=run;configureRun(next);say('Ice Hall. Follow the lights. Find the Ice Guard.',10);}
  nextPrefetch=0;keys.clear();jump.reset();effects=[];campHeal=0;wasBoss=false;saveAt=run.clock+8;overlay.querySelector('h2').textContent=inHall()?'Ice Hall':'Snow Island';bossHud.querySelector('b').textContent=inHall()?'Ice Guard':'Snow King';draw();last=performance.now();if(preview)canvas.dataset.snowTransition=JSON.stringify({milliseconds:+(last-started).toFixed(1),map:run.layout.id});canvas.focus();
 }
 gate.onclick=switchHall;
 const point=(x,y,height=0)=>({x:ox+(x-y)*43*z,y:oy+(x+y)*23*z-height*z});
 function toTile(x,y){const a=(x-ox)/(43*z),b=(y-oy)/(23*z);return{x:(a+b)/2,y:(b-a)/2};}
 function resize(){pausePainting.invalidate();if(!open)return;const b=canvas.getBoundingClientRect(),d=renderRatio(devicePixelRatio,matchMedia('(pointer:coarse)').matches,b.width,b.height);if(!b.width||!b.height)return;
  const width=Math.round(b.width*d),height=Math.round(b.height*d);
  if(W===b.width&&H===b.height&&canvas.width===width&&canvas.height===height)return;
  W=b.width;H=b.height;if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;
  c.setTransform(d,0,0,d,0,0);z=Math.max(.7,Math.min(1.25,W/1100));
  if(ready&&run)draw();}
 new ResizeObserver(resize).observe(canvas);
 function say(text,seconds=7){setHintText(hint,text);hintUntil=(run?.clock||0)+Math.max(seconds,hintDuration(text));}
 async function enter(){
  if(open)return false;if(!canEnter()){notify('Land and finish your current activity first. Tap Resume if paused.');return false;}
  const current=++visit,started=performance.now();onOpen();open=true;paused=false;ready=false;changingHall=false;nextPrefetch=0;run=null;keys.clear();jump.reset();effects=[];outsideRun=null;
  if(preview){for(const key of ['snowPreparation','snowPerformance','snowView','snowTerrain','snowTransition'])delete canvas.dataset[key];}
  overlay.hidden=false;result.hidden=true;overlay.querySelector('[data-pause]').textContent='Pause';entrance.setAttribute('aria-expanded','true');overlay.querySelector('h2').textContent='Snow Island';bossHud.querySelector('b').textContent='Snow King';
  retry.hidden=true;retry.disabled=true;bossHud.hidden=true;health.textContent=`♥ ${Math.max(1,getState().hp)} / ${maxHeroHp(getState())}`;canvas.dataset.snowLoadStatus='loading';showLoadPercent(0);
  say('Loading Snow Island… Your save is safe.',60);resize();canvas.focus();
  // Show loading before work, and never let enemies attack a decoding hero.
  await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
  if(!open||visit!==current)return false;
  configureRun(newSnowRun(Math.max(1,getState().hp),maxHeroHp(getState())));
  const stress=preview?new URLSearchParams(location.search).get('stress'):null;
  if(stress==='snow-hall-boss'){outsideRun=run;configureRun(newSnowHallRun(5));run.hero={x:28,y:7};run.guard=()=>true;overlay.querySelector('h2').textContent='Ice Hall';bossHud.querySelector('b').textContent='Ice Guard';}
  if(stress==='snow-coast'){run.hero={x:61,y:44};run.guard=()=>true;}
  if(stress==='snow-gate'){run.hero={x:65,y:19};run.guard=()=>true;}
  if(stress==='snow-boss'){run.hero={x:46,y:14};run.guard=()=>true;}
  if(stress==='snow-lake'){run.hero={x:41,y:26};run.guard=()=>true;}
  if(stress==='snow-motion'){run.hero={x:24,y:29};run.guard=()=>true;for(const [i,e] of run.enemies.entries()){e.home={x:24+(i%5)*1.5,y:31+Math.floor(i/5)*1.5};e.x=e.home.x;e.y=e.home.y;e.memory=5;}}
  draw();
  const prepared=await prepareSnowVisit({loadArt:()=>visitArtwork(run,false,current),cancelled:()=>!open||visit!==current,prepareBody:async()=>{
   await new Promise(resolve=>setTimeout(resolve,0));prepareSnowCoastRaster(coast||hallCoast,art.cliff);
   return await prepareRig(rig,rareArmorLoadout(getState()),getState().weapon||'practice',()=>!open||visit!==current);
  }});
  const loaded=prepared.loaded;
  if(!open||visit!==current)return false;
  if(!loaded||!prepared.ready){canvas.dataset.snowLoadStatus='failed';loadLabel.hidden=true;canvas.dataset.snowLoadErrors=JSON.stringify({reason:prepared.reason,pictures:[...loadErrors]});retry.hidden=false;retry.disabled=false;say('Snow Island could not load. Tap Try loading again, or Go home. Your save is safe.',60);draw();return false;}
  canvas.dataset.snowLoadStatus='ready';loadLabel.hidden=true;delete canvas.dataset.snowLoadErrors;
  getState().snowIsland=normalizeSnowProgress(getState().snowIsland);getState().snowIsland.visited=true;save();
  saveAt=0;campHeal=0;wasBoss=false;ready=true;
  // Warm the actual viewport once behind loading. Keep preparation timings
  // separate and visible; do not claim they are playable FPS samples.
  draw();telemetry=performanceSession();last=performance.now();
  if(preview)canvas.dataset.snowPreparation=JSON.stringify({milliseconds:+(last-started).toFixed(1),rig:prepared,cachedCoasts:coasts.size});
  say('Follow the blue path.',10);animation.start();return true;
 }
 function closeCloudScene(){stopHintNarration();open=false;ready=false;visit++;animation.stop();resetCloudMotion();keys.clear();overlay.hidden=true;entrance.setAttribute('aria-expanded','false');}
 function leave(defeated=false){if(!open)return;stopHintNarration();if(cloudSend){void cloudSend({kind:'cave_leave'});return;}syncRunHeroHealth(run,getState());const wasReady=ready;open=false;visit++;animation.stop();keys.clear();jump.reset();if(run&&wasReady&&!defeated)getState().hp=Math.max(1,run.hp);overlay.hidden=true;entrance.setAttribute('aria-expanded','false');onClose(defeated);const committed=run&&wasReady?save():true;void Promise.resolve(committed).then(ok=>notify(preview?'Back home. Preview only. Nothing was saved.':ok===false?'Could not save. Keep this page open and export a backup.':defeated?'Cloud Fox brought you home. Your bag is safe.':wasReady?'Back on your island. Your Snow Island progress is saved.':'Back home. Your island is unchanged.'));}
 function pause(){if(cloudSend)return;if(result.hidden&&!changingHall){paused=!paused;keys.clear();overlay.querySelector('[data-pause]').textContent=paused?'Resume':'Pause';canvas.focus();}}
 overlay.querySelector('[data-pause]').onclick=pause;overlay.querySelector('[data-leave]').onclick=()=>leave();overlay.querySelector('[data-home]').onclick=()=>leave();
 overlay.querySelector('[data-again]').onclick=()=>{result.hidden=true;paused=false;canvas.focus();};
 function attack(id){if(!open||!ready||changingHall||paused||!result.hidden)return;if(cloudSend){cloudAttack(id);return;}if(id)run.target=id;attackSnow(run,currentWeapon(getState()));canvas.focus();}
 overlay.querySelector('[data-attack]').onclick=()=>attack();
 window.addEventListener('keydown',e=>{if(cloudSend||document.querySelector('.beginner-guide[open]'))return;if(!open)return;if(e.target.closest('button')&&(e.key==='Enter'||e.key===' '))return;const key=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright','w','a','s','d','escape'].includes(key)){e.preventDefault();e.stopImmediatePropagation();}if(key==='escape'){if(!e.repeat)pause();return;}if(paused||changingHall||!result.hidden||!ready)return;keys.add(key);if(key===' '&&!e.repeat)attack();},true);
 window.addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());});window.addEventListener('blur',()=>keys.clear());document.addEventListener('visibilitychange',()=>{if(document.hidden)keys.clear();});
 const creaturePoint=(e,clock=run.clock)=>point(e.x,e.y,'flying'in snowCreature(e.kind)?36+Math.sin(clock*3+e.id.length)*2:0);
 async function walkToSnowTile(tile){
  const finish=cloudHeroMotion.previewWalk(hero=>caveRoute(hero,tile,run.layout));
  let accepted=false;
  try{accepted=await cloudSend({kind:'snow_walk',...tile});}finally{finish(accepted&&!!run.path?.length);}
 }
 canvas.addEventListener('pointerdown',e=>{if(!open||!ready||changingHall||paused||!result.hidden)return;const b=canvas.getBoundingClientRect(),p={x:e.clientX-b.left,y:e.clientY-b.top};canvas.focus();const clock=cloudSend?cloudClock:run.clock;const foe=pickSnowCreature(cloudPaintedEnemies||run.enemies,p,e=>creaturePoint(e,clock),e=>snowCreature(e.kind).size*z,clock,art,SNOW_MOTION_FITS);if(foe){attack(foe.id);return;}const dest=toTile(p.x,p.y),rounded={x:Math.round(dest.x),y:Math.round(dest.y)};if(run.layout.floor.has(`${rounded.x},${rounded.y}`)){if(cloudSend)void walkToSnowTile(rounded);else{run.target=null;run.path=caveRoute(run.hero,rounded,run.layout);}}else say('Try the snow path, not the lake.');});
 const decor=[...snowTrailScenery(),...SNOW_BUILDINGS.map(b=>({...b,building:true}))];
 let hallDecor=[];
 function prepareHallDecor(layout){
  hallDecor=[{x:31,y:4,cell:3,building:true,size:260},...layout.lamps.map(p=>({...p,cell:1,size:85}))];
  for(const t of layout.tiles)if((t.x+t.y)%3===0&&(!layout.floor.has(`${t.x-1},${t.y}`)||!layout.floor.has(`${t.x},${t.y-1}`)))hallDecor.push({x:t.x-.45,y:t.y-.45,cell:1,size:120});
 }
 function scenery(d,p){drawContactShadow(c,p,d.size*(d.building?.28:.15),z);const hero=point(run.hero.x,run.hero.y),occludes=p.y>hero.y+12*z&&p.y-hero.y<d.size*z*.8&&Math.abs(p.x-hero.x)<d.size*z*.32;drawLocalOcclusion(c,hero,z,occludes,()=>{c.save();if(d.building){const im=art.buildings;if(im){const sw=im.naturalWidth/2,sh=im.naturalHeight/2,h=d.size*z,w=h*sw/sh;c.drawImage(im,d.cell%2*sw,Math.floor(d.cell/2)*sh,sw,sh,p.x-w/2,p.y-h,w,h);}}else{const im=art[d.cell===1?'rock':d.cell===2?'camp':d.cell===3||d.cell===4?'portal':'pine'];if(im){const h=d.size*z,w=h*im.naturalWidth/im.naturalHeight;c.translate(p.x,p.y);if(d.flip)c.scale(-1,1);c.drawImage(im,-w/2,-h,w,h);}}c.restore();});}
 function drawCreature(e){
  const clock=cloudSend?cloudClock:run.clock;
  const d=snowCreature(e.kind),p=creaturePoint(e,clock),size=d.size*z;
  const selected=e.id===(run.target??run.strike?.target);
  if(selected)drawTargetRing(c,p,size,z);
  const hero=point(run.hero.x,run.hero.y);
  // Enemies remain solid: their red health bars already identify the target.
  if(!drawSnowMotion(c,e,p,size,clock,art,SNOW_MOTION_FITS))label(inHall()?'Ice Guard':'Snow King',p.x,p.y-28*z);
  if(!e.boss)drawEnemyHealth(c,p,size*.88,z,e.hp,e.maxHp,{...hero,size:heroDrawSize(getWorldScale()),viewportWidth:W});
  if(!e.boss&&('elite'in d||selected)){const close=Math.abs(p.x-hero.x)<90*z&&Math.abs(p.y-hero.y)<130*z,labelX=p.x+(close?(p.x>=hero.x?1:-1)*85*z:0);label(('elite'in d?'ELITE · ':'')+d.name,Math.max(100,Math.min(W-100,labelX)),p.y-size*.94-22*z,'elite'in d?'#725d2b':'#30576d');}
  if(e.warn>0){c.strokeStyle='#e96b6b';c.lineWidth=3*z;c.beginPath();c.ellipse(p.x,p.y,38*z,19*z,0,0,Math.PI*2);c.stroke();}
 }
 function label(text,x,y,fill='#244e65'){c.save();c.font=`700 ${Math.max(18,Math.min(27,18*z))}px Inter, Noto Sans TC, sans-serif`;const w=c.measureText(text).width+20;c.fillStyle=fill;c.beginPath();c.roundRect(x-w/2,y-25,w,36,10);c.fill();c.fillStyle='#fffdf1';c.textAlign='center';c.fillText(text,x,y);c.restore();}
 function drawTerrain(c,point,W,H){
 // Lake is genuine non-walkable terrain. No fog is laid over health/UI.
 drawSnowCliffs(c,coast||hallCoast,point,z,{texture:art.cliff,width:W,height:H});
 if(inHall()){for(const t of run.layout.tiles){const p=point(t.x,t.y);if(p.x<-150||p.x>W+150||p.y<-120||p.y>H+180)continue;c.drawImage(hallTile[surfaceTileIndex(t.x,t.y)],p.x-44*z,p.y-24*z,88*z,48*z);}drawSurfacePlane(c,art['hall-ground'],run.layout.tiles,point,z,W,H);}
 else drawSnowSurface(c,coast,art['ground-soft'],point,z,W,H);
 if(inHall())drawFloorEdges(c,run.layout.tiles,run.layout.floor,point,z,W,H,true);
 if(!inHall())drawSnowLip(c,coast,point,z);
 if(!inHall())drawSnowLake(c,point,z,art.lake);
 // Clear blue stepping stones lead from the safe camp to each new region.
 c.strokeStyle=inHall()?'#99f1ef99':'#527c96b3';c.lineWidth=10*z;c.setLineDash([3*z,22*z]);c.lineCap='round';c.beginPath();for(const[p,i]of (inHall()?run.layout.lamps:snowMainTrail).map((p,i)=>[p,i])){const q=point(p.x,p.y);if(!i)c.moveTo(q.x,q.y);else c.lineTo(q.x,q.y);}c.stroke();c.setLineDash([]);
 }
 function drawHero(p,size,clock,pose,aim){
  const state=getState(),weapon=currentWeapon(state),attack=run.attackTime;
  const facing=attack&&aim?aim.facing:pose.facing,face=attack&&aim?aim.face:pose.face;
  const side=facing==='left'||facing==='right',moving=pose.moving&&!jump.active,hurt=!attack&&run.immune>.65?1.8:0;
  c.save();
  heroHitFeedback.tint(c,performance.now()/1000,{reduced:reduced.matches});
  const drawn=rig(c,p,size,rareArmorLoadout(state),state.weapon||'practice',moving,face,clock,attack,hurt,pose.walk,side,{facing,running:false,airborne:false});
  drawRareEquipment(c,p,size,state,facing,clock,attack,moving,pose.walk,hurt,side,face,null,
   !!drawn&&canvas.dataset.bodyAtlasSprite==='true',!!drawn&&canvas.dataset.rigHandAsset===state.weapon);
  drawGroundSwingTrace(c,p,getWorldScale(),face,attack,weapon,aim);
  c.restore();
 }
 function draw(confirmedHero=run.hero,pose=run,aim=run.strike?.aim){const visualClock=cloudSend?cloudClock:run.clock;const heroSize=heroDrawSize(getWorldScale()),heroScale=heroSize/198;const center=point(run.hero.x,run.hero.y);ox+=W/2-center.x;oy+=H*.58-center.y;c.clearRect(0,0,W,H);const sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,inHall()?'#263f60':'#8eabc2');sky.addColorStop(.6,inHall()?'#52758c':'#b0c4d2');sky.addColorStop(1,inHall()?'#243d59':'#829fb9');c.fillStyle=sky;c.fillRect(0,0,W,H);
 if(!ready){label(canvas.dataset.snowLoadStatus==='failed'?'Tap Try loading again.':inHall()?'Ice Hall is loading…':'Snow Island is loading…',W/2,H/2);return;}
 terrainView.draw(c,{key:run.layout,width:W,height:H,z,ratio:canvas.width/W,project:point,paint:drawTerrain});
 // Static chevrons point away from camp, including with reduced motion.
 if(!inHall()&&Math.hypot(confirmedHero.x-SNOW_START.x,confirmedHero.y-SNOW_START.y)<5){
  const a=point(SNOW_START.x,SNOW_START.y),b=point(snowMainTrail[1].x,snowMainTrail[1].y);
  for(let i=1;i<=3;i++){const t=.07*i;c.save();c.translate(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);c.rotate(Math.atan2(b.y-a.y,b.x-a.x));c.lineJoin='round';c.lineCap='round';c.beginPath();c.moveTo(-5*z,-5*z);c.lineTo(2*z,0);c.lineTo(-5*z,5*z);c.strokeStyle='#146a93';c.lineWidth=6*z;c.stroke();c.strokeStyle='#d6ffff';c.lineWidth=2.5*z;c.stroke();c.restore();}
 }
 if(preview){canvas.dataset.snowTerrain=JSON.stringify(terrainView.stats());canvas.dataset.snowTarget=run.target||'';}
 if(preview)canvas.dataset.snowGait=JSON.stringify(run.enemies.filter(e=>e.hp>0).map(e=>({id:e.id,kind:e.kind,moving:e.moving,walk:e.walk,facing:e.facing,pose:snowMotionFrame(e,run.clock)})));
 const sceneDecor=inHall()?hallDecor:decor;
 const objects=[];
 for(const d of sceneDecor){const p=point(d.x,d.y);if(p.x>-260&&p.x<W+260&&p.y>-50&&p.y<H+300)objects.push({depth:d.x+d.y,draw:()=>scenery(d,p)});}
 if(!inHall()){
  const christmasTree=christmasTreeActor(snowChristmasTree,c,point,point(run.hero.x,run.hero.y),z,W,H);
  if(christmasTree)objects.push(christmasTree);
  objects.push(...drawTrail(c,point,z,canvas));
 }
 for(const e of run.enemies)if(e.hp>0){const p=point(e.x,e.y);if(p.x>-250&&p.x<W+250&&p.y>-100&&p.y<H+300)objects.push({depth:e.x+e.y,draw:()=>{drawContactShadow(c,p,snowCreature(e.kind).size*.26,z,'flying'in snowCreature(e.kind)?36:0);drawCreature(e);}});}objects.push({depth:run.hero.x+run.hero.y,draw:()=>{const ground=point(run.hero.x,run.hero.y),p={x:ground.x,y:ground.y-jump.height*z};
 drawContactShadow(c,ground,20,heroScale,jump.height*z/heroScale);
 drawHero(p,heroSize,visualClock,pose,aim);}});objects.sort((a,b)=>a.depth-b.depth).forEach(o=>o.draw());const heroHud=point(run.hero.x,run.hero.y,jump.height);drawPlayerOverhead(c,{x:heroHud.x,y:heroHud.y-142*heroScale-8},{name:getState().backpack?.heroName,hp:run.hp,maxHp:run.maxHp,viewport:{width:W,height:H}});
 if(inHall())for(const lamp of run.layout.lamps){const p=point(lamp.x,lamp.y,24),g=c.createRadialGradient(p.x,p.y,4*z,p.x,p.y,75*z);g.addColorStop(0,'#b2f8ff77');g.addColorStop(1,'#8bd8ff00');c.fillStyle=g;c.fillRect(p.x-75*z,p.y-75*z,150*z,150*z);}
 for(const fx of effects){const p=point(fx.x,fx.y,36),age=run.clock-fx.at;if(age<0||age>.3)continue;drawWeaponImpact(c,p,z,fx.weapon,.3-age);}
 if(cloudSend)cloudImpact.draw(c,point,z,performance.now()/1000);
 for(const shot of run.shots){const p=point(shot.x,shot.y,40);drawSpell(c,p,Math.atan2((shot.dx+shot.dy)*23,(shot.dx-shot.dy)*43),z,run.clock,shot.weapon.effectStyle||'ice',shot.weapon.effectVariant||0);}
 if(run.pulsePoint){const p=point(run.pulsePoint.x,run.pulsePoint.y);c.fillStyle='#e8576144';c.strokeStyle='#d74956';c.lineWidth=4*z;c.beginPath();c.ellipse(p.x,p.y,145*z,74*z,0,0,Math.PI*2);c.fill();c.stroke();label('Move out!',p.x,p.y-24,'#9a344d');}
 for(const r of (inHall()?[]:SNOW_REGIONS)){const p=point(r.x,r.y);if(Math.hypot(r.x-run.hero.x,r.y-run.hero.y)<8)label(r.name,p.x,p.y+34*z,'#47798abf');}
 // Sparse deterministic snow: capped particles, no DOM snowflakes or filters.
 c.fillStyle=inHall()?'#ffffffbc':'#dce8ef80';for(let i=0;i<38;i++){const x=(i*137+Math.sin(visualClock*.25+i)*20+visualClock*(inHall()?1:8))%W,y=(i*89+visualClock*(inHall()?1:9+i%5))%H;c.beginPath();c.arc(x,y,1+i%2,0,Math.PI*2);c.fill();}
 heroHitFeedback.draw(c,heroHud,heroSize,performance.now()/1000,{reduced:reduced.matches,width:W,height:H});
 minimap();const hearts=`♥ ${run.hp} / ${run.maxHp}`;if(health.textContent!==hearts)health.textContent=hearts;const king=run.enemies.find(e=>e.boss),near=king&&king.hp>0&&Math.hypot(king.x-run.hero.x,king.y-run.hero.y)<12;if(bossHud.hidden===Boolean(near))bossHud.hidden=!near;if(near){if(bossProgress.max!==king.maxHp)bossProgress.max=king.maxHp;if(bossProgress.value!==king.hp)bossProgress.value=king.hp;const hp=`${king.hp} / ${king.maxHp}`;if(bossHP.textContent!==hp)bossHP.textContent=hp;}if(near&&!wasBoss)say((inHall()?'Ice Guard!':'Snow King!')+' Step out of the red circle.',8);wasBoss=near;
 const region=SNOW_REGIONS.reduce((a,b)=>Math.hypot(a.x-run.hero.x,a.y-run.hero.y)<Math.hypot(b.x-run.hero.x,b.y-run.hero.y)?a:b);const place=inHall()?'Ice Hall':region.name;if(regionLabel.textContent!==place)regionLabel.textContent=place;const gatePoint=inHall()?SNOW_HALL_START:SNOW_ICE_GATE,nearGate=Math.hypot(confirmedHero.x-gatePoint.x,confirmedHero.y-gatePoint.y)<3;if(gate.hidden===nearGate)gate.hidden=!nearGate;const gateText=inHall()?'Leave Ice Hall':'Enter Ice Hall';if(gate.textContent!==gateText){gate.textContent=gateText;if(inHall())gate.dataset.actionIcon='exit';else delete gate.dataset.actionIcon;}if(nearGate){const p=point(gatePoint.x,gatePoint.y);label(inHall()?'Exit':'! Enter Ice Hall',p.x,p.y-36*z,'#695326');}if(run.clock>hintUntil)setHintText(hint,paused?'Paused. Tap Resume.':inHall()?'Ice Hall. Follow the lights. Find the Ice Guard.':run.enemies.some(e=>e.hp>0&&Math.hypot(e.x-run.hero.x,e.y-run.hero.y)<4)?'Follow the blue path. ⚔ Tap a monster to fight.':'Follow the blue path.');
 if(preview)canvas.dataset.snowView=JSON.stringify({hero:{tile:{...run.hero},hp:run.hp,maxHp:run.maxHp,size:heroSize,scale:heroScale,...point(run.hero.x,run.hero.y)},floor:run.layout.tiles.length,ready,artwork:Object.keys(art).sort(),errors:[...loadErrors],monsters:run.enemies.map(e=>({id:e.id,kind:e.kind,name:snowCreature(e.kind).name,hp:e.hp,maxHp:e.maxHp,tile:{x:e.x,y:e.y},...point(e.x,e.y)}))});
 }
 let minimapLayout,minimapLayer;
 function minimap(){
  const w=150,h=118,x=W-w-20,y=20,sx=inHall()?4:1.85,sy=inHall()?3.6:1.8;
  if(minimapLayout!==run.layout){
   minimapLayout=run.layout;
   minimapLayer??=document.createElement('canvas');
   minimapLayer.width=w+16;minimapLayer.height=h+38;
   const map=minimapLayer.getContext('2d');map.translate(8,8);
   map.fillStyle='#17384adf';map.beginPath();map.roundRect(-8,-8,w+16,h+38,14);map.fill();
   map.fillStyle='#cde8ed';map.beginPath();
   for(const t of run.layout.tiles)map.rect(t.x*sx,t.y*sy,2.6,2.1);
   map.fill();
   if(!inHall()){
    map.fillStyle='#638da4';map.beginPath();map.ellipse(35*sx,26*sy,13,7,0,0,Math.PI*2);map.fill();
    for(const r of SNOW_REGIONS){map.fillStyle=r.name==='King Hill'?'#e66f7f':'#d3b96c';map.beginPath();map.arc(r.x*sx,r.y*sy,3,0,Math.PI*2);map.fill();}
   }
  }
  c.save();c.drawImage(minimapLayer,x-8,y-8);
  c.fillStyle='#214b6b';c.beginPath();c.arc(x+run.hero.x*sx,y+run.hero.y*sy,3.5,0,Math.PI*2);c.fill();
  c.fillStyle='#fff5d8';c.font='700 12px Inter, Noto Sans TC, sans-serif';
  c.fillText(inHall()?'ICE HALL · EXIT ↓':'BOSS ↑ · CAMP ↓',x+7,y+h+16);c.restore();
 }
 function paintCloudScene(ms){
  if(!ready||document.hidden||!frameReady(ms,last))return;
  const dt=last?Math.min(.05,(ms-last)/1000):0;last=ms;
  cloudClock=Math.max(cloudClock,Math.min(run.clock+.25,cloudClock+dt),run.clock-.2);
  // Decode optional snow art one sheet at a time while movement is active.
  if(ms>=nextPrefetch&&!run.strike&&!(cloudSwing?.until>ms)){nextPrefetch=ms+350;prefetch(snowApproachArtwork(run),1);}
  const confirmed=run;
  const pace=(run.moveSpeed||ISLAND_WALK_SPEED)*snowTravelPace(run.strike);
  const hero=cloudHeroMotion.step(readDirection(),cloudDirection,ms,pace);
  cloudPaintedHero=hero;
  cloudPaintedEnemies=run.enemies.map(enemy=>cloudEnemyFrames.pose(enemy,ms));
  const swing=cloudSwing&&cloudSwing.until>ms?cloudSwing:null;
  const attackTime=swing ? Math.min(ONLINE_GROUND_SWING_SECONDS,(swing.until-ms)/1000) : 0;
  run={...confirmed,hero,enemies:cloudPaintedEnemies,moving:hero.moving,walk:hero.walk,face:swing?.aim.face??hero.face,facing:swing?.aim.facing??hero.facing,attackTime};
  try{
   draw(confirmed.hero,run,swing?.aim);
   const paintedSwing=canvas.dataset.equipmentPaintedSet||(canvas.dataset.rigReady==='true'&&canvas.dataset.equipmentAttackFrame);
   if(swing&&paintedSwing&&!swing.sounded){
    swing.sounded=true;
    sounds.play(weaponCue(swing.weapon,'release'));
   }
  }finally{run=confirmed;}
 }
function frame(ms){if(!open)return;if(document.documentElement.dataset.parentSessionPaused==='true'){last=ms;keys.clear();return;}if(cloudSend){paintCloudScene(ms);return;}if(syncRunHeroHealth(run,getState()))pausePainting.invalidate();if(changingHall){last=ms;keys.clear();return;}if(document.hidden){last=ms;keys.clear();return;}if(!frameReady(ms,last))return;if(!pausePainting.shouldPaint(paused)){last=ms;return;}const frameMs=ms-last,cpuStart=performance.now(),dt=Math.min(.05,Math.max(0,frameMs/1000));last=ms;let input=null;if(ready&&!paused&&result.hidden){jump.step(dt);const sx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')),sy=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));input=sx||sy?gridAxes(sx,sy):null;const hpBefore=run.hp;stepSnow(run,dt,currentWeapon(getState()),input);for(const event of run.events.splice(0)){if(event.name.startsWith("death:"))onDefeat();if(event.name==='release')sounds.play(weaponCue(event.weapon,'release'));else if(event.name==='hit'){sounds.play(weaponCue(event.weapon,'hit'));for(const e of run.enemies)if(e.hitTime>.15)effects.push({x:e.x,y:e.y,at:run.clock,weapon:event.weapon});effects=effects.filter(f=>run.clock-f.at<.32).slice(-24);}else if(event.name==='hurt'||event.name==='shield'){heroHitFeedback.record(hpBefore,run.hp,performance.now()/1000,jump.dodging?'dodge':event.name);sounds.play(event.name);}else if(event.name.includes(':')){const[type,kind]=event.name.split(':');sounds.play(`creature:${kind}:${type}`);}}
 if(ms>=nextPrefetch){nextPrefetch=ms+350;prefetch(snowApproachArtwork(run));}
 if(!inHall()&&Math.hypot(run.hero.x-SNOW_START.x,run.hero.y-SNOW_START.y)<4&&run.hp<run.maxHp){campHeal+=dt;if(campHeal>3){run.hp++;campHeal=0;say('Warm camp. One heart is back.');}}else campHeal=0;
 const reward=inHall()?claimSnowHallVictory(getState(),run):claimSnowVictory(getState(),run);if(reward){save();paused=true;keys.clear();result.hidden=false;result.querySelector('h2').textContent=inHall()?'Ice Guard defeated!':'Snow King defeated!';result.querySelector('p').textContent=reward.first?`🎁 Your gift: 💎 ${reward.crystal} · 🪨 ${reward.stone}`:'You won again! You already have this gift.';result.querySelector('[data-again]').focus();}
 if(run.hp<=0){leave(true);return;}
 if(run.clock>saveAt){getState().hp=Math.max(1,run.hp);save();saveAt=run.clock+8;}}
 draw(run.hero,localWalk(run,!paused&&result.hidden?input:null,dt,run.moveSpeed*snowTravelPace(run.strike)));if(preview&&ready&&!paused){telemetry.add(frameMs,performance.now()-cpuStart);canvas.dataset.snowPerformance=JSON.stringify(telemetry.snapshot());}}
 function applyCloudView(scene,reset=false){
  if(!cloudSend)return;
  if(!scene?.snow){if(open)closeCloudScene();return;}
  cloudDirection=scene.input;
  const layoutId=scene.hall?'snow-hall':'snow-island';
  if(open&&run?.layout.id===layoutId){
   const now=performance.now();
   const hit=heroHitFeedback.observe(scene.run.hp,now/1000,{reset});
   run={...scene.run,layout:run.layout,discovered:new Set(scene.run.discovered)};
   if(reset)resetCloudMotion();
   acceptCloudMotion(now);
   if(hit)sounds.play('hurt');
   return;
  }
  const layout=(scene.hall?newSnowHallRun():newSnowRun()).layout;
  configureRun({...scene.run,layout,discovered:new Set(scene.run.discovered)});
  open=true;ready=false;keys.clear();overlay.hidden=false;result.hidden=true;
  overlay.querySelector('h2').textContent=scene.hall?'Ice Hall':'Snow Island';
  overlay.querySelector('[data-pause]').hidden=true;
  bossHud.querySelector('b').textContent=scene.hall?'Ice Guard':'Snow King';
  void loadCloudScene();
 }
 async function loadCloudScene(){
  const current=++visit,hall=inHall(),name=hall?'Ice Hall':'Snow Island';
  animation.stop();resetCloudMotion();acceptCloudMotion(performance.now());ready=false;last=0;nextPrefetch=0;
  retry.hidden=true;retry.disabled=true;bossHud.hidden=true;
  gate.hidden=true;
  const attackButton=overlay.querySelector('[data-attack]');attackButton.disabled=true;
  health.textContent=`♥ ${run.hp} / ${run.maxHp}`;
  canvas.dataset.snowLoadStatus='loading';showLoadPercent(0);
  say(hall?'Getting Ice Hall ready…':'Loading Snow Island… Your save is safe.');
  resize();draw();canvas.focus();
  const loaded=await visitArtwork(run,true,current);
  if(current!==visit||!open)return;
  if(!loaded){
   canvas.dataset.snowLoadStatus='failed';loadLabel.hidden=true;retry.hidden=false;retry.disabled=false;
   say(`${name} could not load. Tap Try loading again, or Go home. Your save is safe.`);
   draw();return;
  }
  ready=true;canvas.dataset.snowLoadStatus='ready';loadLabel.hidden=true;attackButton.disabled=false;
  // Give the first few steps to the player before decoding optional motion.
  nextPrefetch=performance.now()+2500;
  say(hall?'Ice Hall. Follow the lights. Find the Ice Guard.':'Follow the blue path.');
  draw();animation.start();
 }
 function gateAt(x,y,project,scale){const p=project(SNOW_GATE.x,SNOW_GATE.y);return Math.abs(x-p.x)<78*scale&&y>p.y-170*scale&&y<p.y+38*scale;}
 return{applyCloudView,previewSwing,gateAt,syncHealthToWorld:()=>open&&syncRunHealthToWorld(run,getState()),enter,isOpen:()=>open,fighting:()=>!!run?.strike?.target||heroHitFeedback.sample(performance.now()/1000)?.kind==='hurt',simulationPaused:()=>paused||!ready||changingHall||!result.hidden,isIndoor:inHall,prepare:()=>warmScene(newSnowRun(5)),drawGate(ctx,project,scale){const p=project(SNOW_GATE.x,SNOW_GATE.y);if(p.x < -180*scale||p.y < -60*scale||p.x>ctx.canvas.clientWidth+180*scale||p.y>ctx.canvas.clientHeight+190*scale)return;const portal=islandEntranceArt('snow');ctx.save();if(portal){const h=170*scale,w=h*portal.naturalWidth/portal.naturalHeight;ctx.drawImage(portal,p.x-w/2,p.y-h,w,h);}ctx.fillStyle='#202226';ctx.strokeStyle='#ad9860';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(p.x-75*scale,p.y+2*scale,150*scale,35*scale,14*scale);ctx.fill();ctx.stroke();ctx.fillStyle='#f3eee3';ctx.font=`750 ${18*scale}px Inter, Noto Sans TC, sans-serif`;ctx.textAlign='center';ctx.fillText('Snow Island',p.x,p.y+25*scale);ctx.restore();},hit(x,y,project,scale){const p=project(SNOW_GATE.x,SNOW_GATE.y);if(Math.abs(x-p.x)<78*scale&&y>p.y-170*scale&&y<p.y+38*scale){enter();return true;}return false;}};
}
