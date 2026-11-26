import {attackAim} from './cave/combatAim.mjs';
import {appURL,islandURL} from './rig/siteRuntime.mjs';
import {maxHeroHp,applyHeroHealthSummary} from './rig/speakingHealth.mjs';
import {syncRunHeroHealth,syncRunHealthToWorld} from './rig/heroHealth.mjs';
import {createCaveWater} from './cave/caveWater.mjs';
import {starterTools} from "./cave/starterJourney.mjs";
import {beginnerSpeechURL} from "./rig/beginnerSupport.mjs";
import {drawTaskMarker,hitTaskMarker} from './rig/taskMarker.mjs';
import {setHintText} from './rig/hintPresentation.mjs';
import {renderRatio,frameReady} from './rig/playability.mjs';
import {caveDisplayMotion} from './rig/caveDisplayMotion.mjs';
import {combatDisplay} from './rig/combatDisplay.mjs';
import {actorFrames} from './rig/groundMotion.mjs';
import {previewGroundApproach} from './rig/groundGaitPreview.mjs';
import {CAVES,normalizeCaveProgress} from './cave/caveContent.mjs';
import {caveRescueFinished,settleRescuedCave} from './cave/caveCompletion.mjs';
import * as caveEngine from './cave/caveEngine.mjs';
import {createAdventureRig} from './rig/adventureRig.mjs';
import {drawRareEquipment,rareArmorLoadout} from './rig/rareGearUI.mjs';
import {createJumpMotion} from './rig/jumpMotion.mjs';
import {drawEnemyHealth} from './rig/enemyHealth.mjs';
import {drawContactShadow} from './rig/artPolish.mjs';
import {drawTargetRing} from './rig/ribbonCombat.mjs';
import {createImpactLayer,playCombatContact} from './rig/impactLayer.mjs';
import {currentWeapon} from './equipment.mjs';
import {syncParty} from './spirits.mjs';
import {caveReceipt} from './cave/caveLink.mjs';
import {populatePrismrootVault,claimPrismrootVault,PRISMROOT_REWARD,PRISMROOT_MONSTERS,PRISMROOT_BOSS} from './cave/dungeon.mjs';
import {atlasRect,drawCreatureCombat,prepareCreatureCombatArt,creatureKinds} from './animation.mjs';
import {drawSpell} from './rig/spellArt.mjs';
import {weaponCue} from './rig/weaponEffects.mjs';
import {CAVE_ART,drawCaveRock,drawCaveLamp,clearCaveLampFog,caveLampLight} from "./cave/caveArt.mjs";
import {drawCaveEntrance} from './rig/skyScenery.mjs';
import {islandEntranceArt} from './rig/islandEntranceArt.mjs';
import {weaponFeel} from './rig/weaponFeel.mjs';
import {adventureArtwork} from './rig/decodedArtwork.mjs';
import {createCaveFloorCache,caveFloorVisible} from './cave/caveFloorCache.mjs';
import {frameTelemetry} from './rig/frameTelemetry.mjs';
import {createFrameLoop} from './rig/frameLoop.mjs';
import {createPausePainting} from './rig/pausePainting.mjs';
import {createSpritePicker} from './rig/spritePicking.mjs';
import {prepareRig} from './rig/rigPreparation.mjs';
import {heroDrawSize,HERO_BASE_SIZE} from './rig/heroSize.mjs';
import {prepareCreatureFrames} from './rig/creatureFrameIsolation.mjs';
import {createHeroHitFeedback} from './rig/heroHitFeedback.mjs';
import {caveLightSettings,mountCaveHealthHUD,drawCavePlayerHealth,caveHurtTime} from './rig/caveCombatUI.mjs';
function mountSingleCave({cave,readDirection=()=>({x:0,y:0}),sharedHero,getState,getWorldScale=()=>1,blocked,route,notify,save,onOpen,onClose,onSpoken=()=>{},onDefeat=()=>{},beforeNavigate=()=>{},guideOnline=null,sounds,preview=false,getSpeakingAllowed=()=>true,verifySpeakingAllowed=getSpeakingAllowed}){
 const CAVE_ID=cave.id,CAVE_SPIRIT=cave.spirit,dungeon=!!cave.dungeon;
 const layout=caveEngine.caveLayout(CAVE_ID),CAVE_FRIEND=layout.friend,CAVE_LAMPS=layout.lamps,CAVE_WATER=layout.water,caveTiles=layout.tiles,caveWalkable=(x,y)=>caveEngine.caveWalkable(x,y,layout),caveSight=(a,b)=>caveEngine.caveSight(a,b,layout),caveRoute=(a,b)=>caveEngine.caveRoute(a,b,layout),newCaveRun=hp=>{const run=caveEngine.newCaveRun(hp,CAVE_ID,maxHeroHp(getState()));if(preview&&new URLSearchParams(location.search).get('stress')==='ground-gait')previewGroundApproach(run);if(preview&&new URLSearchParams(location.search).get('view')==='lake'&&CAVE_WATER.length){const water=CAVE_WATER[0],near=caveTiles.filter(p=>Math.hypot(p.x-water.x,p.y-water.y)<3).sort((a,b)=>Math.hypot(a.x-water.x,a.y-water.y)-Math.hypot(b.x-water.x,b.y-water.y))[0];if(near){run.hero={...near};run.facing='back';run.face=1;}}return run;},{caveAttack,caveStep}=caveEngine;
 const link=document.createElement('link');link.rel='stylesheet';link.href=islandURL('/cave.css');document.head.append(link);
 const panel=document.createElement('section');panel.className='cave-panel';panel.dataset.caveId=CAVE_ID;panel.innerHTML='<small>A CAVE TO EXPLORE</small><h3>Glow Cave</h3><p>A little light. A friend to find.</p><button>Find the cave</button><details><summary>Story level · For parents</summary><label>English grade <select><option value="1">Grade 1</option><option value="2">Grade 2</option><option value="3">Grade 3</option></select></label></details>';document.querySelector('aside').append(panel);
 const overlay=document.createElement('section');overlay.className='cave-overlay';overlay.hidden=true;overlay.setAttribute('role','dialog');overlay.setAttribute('aria-label','Glow Cave adventure');overlay.setAttribute('aria-modal','true');overlay.innerHTML='<header><div><small>UNDER THE ISLAND</small><strong>Glow Cave</strong></div><span class="cave-health" aria-label="Cave health"></span><button class="cave-leave" data-action-icon="exit">Leave cave</button></header><canvas tabindex="0" role="img" aria-label="Dark cave. Click nearby paths to walk, click creatures to attack."></canvas><div class="cave-hint" role="status">Follow the amber lights.</div><footer><span>Click to walk · Space to attack</span><button class="cave-attack">Attack</button><button class="cave-talk" disabled>Talk to Glowtail</button></footer><div class="cave-wait" hidden><strong>Your new friend is listening.</strong><p>Finish the rescue in the conversation window.</p><button>Keep exploring</button></div>';document.body.append(overlay);
 panel.innerHTML=panel.innerHTML.replaceAll('Glow Cave',cave.name);panel.querySelector('p').textContent=dungeon?'Fight 3 monsters and a big boss.':CAVE_SPIRIT.name+' needs your help.';panel.querySelector('button').textContent=dungeon?'Enter '+cave.name:'Find '+cave.name;panel.querySelector('details').hidden=dungeon;overlay.innerHTML=overlay.innerHTML.replaceAll('Glow Cave',cave.name).replaceAll('Glowtail',CAVE_SPIRIT.name);overlay.setAttribute('aria-label',cave.name+' adventure');overlay.querySelector('.cave-talk').hidden=dungeon;
 const victory=document.createElement('div');victory.className='cave-wait';victory.hidden=true;victory.innerHTML='<img loading="lazy" alt="Crystal King" style="width:min(60vw,270px);max-height:210px;object-fit:contain"/><strong>Crystal King defeated!</strong><p></p><button data-action-icon="exit">Back to island</button>';overlay.append(victory);victory.querySelector('button').onclick=()=>leave();
 const canvas=overlay.querySelector('canvas'),ctx=canvas.getContext('2d'),fog=document.createElement('canvas'),fc=fog.getContext('2d'),drawHero=sharedHero||createAdventureRig(),images={},floorCache=createCaveFloorCache(caveTiles),lake=createCaveWater(CAVE_WATER),telemetry=preview&&new URLSearchParams(location.search).has('perf')?frameTelemetry():null;
 const rigAudit=preview&&new URLSearchParams(location.search).has('rig-audit');
 if(rigAudit)canvas.dataset.rigAudit='true';
 if(telemetry)document.addEventListener('visibilitychange',()=>{if(document.hidden)telemetry.suspend(performance.now());});
 const impactLayer=createImpactLayer(),animation=createFrameLoop(frame);
 const enemyHits=createSpritePicker();
 const pausePainting=createPausePainting();
 const artwork={...CAVE_ART,friend:CAVE_SPIRIT.image,trapped:CAVE_SPIRIT.trappedImage,walk:'/assets/room/cloudhaven-preview/creature-walk-v1.png',combat:'/assets/room/accessories/creature-combat-v2.png',...(dungeon?Object.fromEntries([...PRISMROOT_MONSTERS,PRISMROOT_BOSS].map(monster=>[monster.kind,monster.image])):{})},loading=new Map();
 for(const name of Object.keys(artwork))images[name]={naturalWidth:0,naturalHeight:0};
 function loadArt(name,priority=0){if(loading.has(name))return loading.get(name);const pending=adventureArtwork.load(artwork[name],priority).then(async im=>{await prepareCreatureFrames([im],layers=>enemyHits.prepare(layers));if(name==='combat')await prepareCreatureCombatArt(im);images[name]=im;return im;}).catch(()=>{loading.delete(name);return null;});loading.set(name,pending);return pending;}
 const entryArt=['floor','rock',...(dungeon?['walk',...PRISMROOT_MONSTERS.map(m=>m.kind)]:['walk'])];
 function warmArtwork(){return Promise.all(entryArt.map(name=>loadArt(name,9)));}
 function warmCaveDetails(visit){
  // Start only for the cave actually entered, after showing the playable frame.
  requestAnimationFrame(()=>{if(!open||visit!==visitToken)return;for(const name of Object.keys(artwork))if(!entryArt.includes(name))void loadArt(name,1);});
 }
 function finishArtwork(visit){
  const z=getWorldScale(),d=renderRatio(devicePixelRatio,matchMedia('(pointer:coarse)').matches,W,H);
  floorCache.warm(images.floor,z,d,run.hero);pausePainting.invalidate();preparing=false;warmCaveDetails(visit);
 }
 let preparing=false,visitToken=0;
 let run=null,pending=false,open=false,last=0,W=900,H=620,scale=1,ox=0,oy=0,hovered=null,talking=false,paused=false,victoryOpen=false,bossResolved=false,popup=null,nonce='',held=new Set(),cachedState=null,cachedEntrance=null,lastHint='';
 const combatHUD=mountCaveHealthHUD(overlay,{dungeon,bossName:PRISMROOT_BOSS.name});
 // The touch cave menu overlays the map: opening it or receiving a save receipt
 // must not resize the canvas (the cave camera is anchored to its height).
 const header=overlay.querySelector('header'),menu=document.createElement('button');
 menu.type='button';menu.className='cave-pocket-toggle';menu.textContent='Menu';header.append(menu);
 function caveMenu(open){
  overlay.classList.toggle('cave-menu-open',open);menu.setAttribute('aria-expanded',String(open));menu.textContent=open?'Close':'Menu';
  const key=overlay.querySelector('.child-symbol-key');if(key){key.open=false;(open?header:overlay).append(key);}
 }
 matchMedia('(any-pointer: coarse) and (max-width: 1400px)').addEventListener('change',()=>{if(overlay.classList.contains('cave-menu-open'))caveMenu(false);});
 menu.setAttribute('aria-expanded','false');menu.onclick=()=>caveMenu(!overlay.classList.contains('cave-menu-open'));
 overlay.addEventListener('keydown',e=>{if(e.key==='Escape'&&overlay.classList.contains('cave-menu-open')){caveMenu(false);menu.focus();}});
 const jump=createJumpMotion(),heroHitFeedback=createHeroHitFeedback();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const pause=document.createElement('button');pause.className='cave-pause';pause.textContent='Pause';overlay.querySelector('.cave-leave').before(pause);pause.onclick=()=>{paused=!paused;held.clear();pause.textContent=paused?'Resume':'Pause';};
 const outside=document.createElement('div');outside.className='cave-outside';outside.hidden=true;overlay.append(outside);
 const entry=()=>{const s=getState();if(cachedState===s&&cachedEntrance&&!blocked(s,cachedEntrance.x,cachedEntrance.y))return cachedEntrance;cachedState=s;const candidates=[];for(let d=0;d<=5;d++)for(let dx=-d;dx<=d;dx++)for(let dy=-d;dy<=d;dy++){const x=cave.x+dx,y=cave.y+dy;if(!blocked(s,x,y)&&!s.objects.some(o=>o.hp>0&&Math.hypot(o.x-x,o.y-y)<1.1))candidates.push({x,y,d:dx*dx+dy*dy});}candidates.sort((a,b)=>a.d-b.d);cachedEntrance=candidates[0]||{x:cave.x,y:cave.y};return cachedEntrance;};
 const progress=()=>{const s=getState();s.caveAdventure=normalizeCaveProgress(s.caveAdventure);if(!dungeon&&s.backpack?.spirits?.some(f=>f.id===CAVE_SPIRIT.id))s.caveAdventure.rescued=[...new Set([...s.caveAdventure.rescued,CAVE_ID])];return s.caveAdventure;};
 const caveWeapon=()=>{const w=currentWeapon(getState());return{...w,duration:weaponFeel(w).duration};};
 panel.querySelector('select').value=String(progress().grade);panel.querySelector('select').onchange=e=>{progress().grade=Number(e.target.value);save();};
 function hint(text){text=text.replaceAll('Glowtail',CAVE_SPIRIT.name).replaceAll('Glow Cave',cave.name);if(text===lastHint)return;lastHint=text;overlay.querySelector('.cave-hint').classList.toggle('cave-routine-hint',text==='Follow the lights. Move with the arrows and tap Attack.');setHintText(overlay.querySelector('.cave-hint'),text);}
 const point=(x,y,z=0)=>({x:ox+(x-y)*36*scale,y:oy+(x+y)*19*scale-z*scale});
 function resize(){pausePainting.invalidate();if(!open)return;const r=canvas.getBoundingClientRect();W=r.width;H=r.height;const d=renderRatio(devicePixelRatio,matchMedia('(pointer:coarse)').matches,W,H),width=Math.round(W*d),height=Math.round(H*d);if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;ctx.setTransform(d,0,0,d,0,0);if(fog.width!==Math.round(W))fog.width=Math.round(W);if(fog.height!==Math.round(H))fog.height=Math.round(H);scale=getWorldScale();}
 new ResizeObserver(resize).observe(canvas);
 async function enter(){if(!starterTools(getState()).fight){notify("Let’s help our island friends first.");return false;}if(open)return;preparing=true;const visit=++visitToken;const loaded=warmArtwork();pending=false;open=true;paused=false;victoryOpen=false;bossResolved=false;victory.hidden=true;combatHUD.reset();jump.reset();heroHitFeedback.reset();pause.textContent='Pause';run=newCaveRun(getState().hp);run.damageRoll=id=>rareDamage(getState(),id);run.guard=()=>jump.dodging||preview&&['ground-gait','rare-armor'].includes(new URLSearchParams(location.search).get('stress'))||rareGuard(getState());if(dungeon){populatePrismrootVault(run);if(preview&&new URLSearchParams(location.search).get('stress')==='dungeon-combat'){const boss=run.enemies.find(e=>e.boss),spot=layout.tiles.find(p=>{const d=Math.hypot(p.x-boss.x,p.y-boss.y);return d>=2.8&&d<=3.2&&caveSight(p,boss);});if(spot)run.hero={...spot};run.guard=()=>true;}}else{run.enemies.forEach((enemy,i)=>enemy.kind=cave.enemies[i]);settleRescuedCave(run,progress(),CAVE_ID);}overlay.hidden=false;held.clear();lastHint='';hint(dungeon?'Follow the amber lights. Monsters heal when you leave the fight.':caveRescueFinished(progress(),CAVE_ID)?CAVE_SPIRIT.name+' is safe. This cave is peaceful now.':'Follow the amber lights. Find the little voice.');onOpen();resize();canvas.focus();last=performance.now();telemetry?.reset(last);if(telemetry)delete canvas.dataset.cavePerformance;animation.start();const assets=await loaded;if(!open||visit!==visitToken)return;const prepared=sharedHero?{ready:true}:await prepareRig(drawHero,rareArmorLoadout(getState()),getState().weapon||'practice',()=>!open||visit!==visitToken);if(!open||visit!==visitToken)return;if(assets.some(im=>!im)||!prepared.ready){hint('Pictures could not load. Go back and try again.');return;}finishArtwork(visit);progress().visits++;last=performance.now();telemetry?.reset(last);save();}
 function leave(defeated=false){if(!open)return;syncRunHeroHealth(run,getState());open=false;preparing=false;visitToken++;animation.stop();talking=false;popup?.close();popup=null;nonce='';held.clear();overlay.hidden=true;getState().hp=defeated?maxHeroHp(getState()):run.hp;onClose();save();notify(defeated?'Cloud Fox brought you outside. Your materials are safe.':'Back on your island. Your cave progress is safe.');}
 function navigate(){if(!starterTools(getState()).fight){notify("Let’s help our island friends first.");return false;}beforeNavigate();pending=true;const p=entry(),path=route(getState(),getState().hero,p);if(!path.length&&Math.hypot(getState().hero.x-p.x,getState().hero.y-p.y)>1.8){pending=false;notify('The cave path is blocked. Try another side.');return false;}warmArtwork();onOpen(path);notify('Follow the path to '+cave.name+'.');return true;}
 panel.querySelector('button').onclick=navigate;overlay.querySelector('.cave-leave').onclick=()=>leave();overlay.querySelector('.cave-attack').onclick=()=>{canvas.focus();if(open&&!preparing&&!paused&&!talking&&!victoryOpen)caveAttack(run,caveWeapon());};
 if(guideOnline){const guide=panel.querySelector('button');guide.dataset.caveGuide='';guide.onclick=()=>guideOnline(cave);panel.querySelector('details').hidden=true;}
 const nearFriend=()=>!preparing&&!dungeon&&run&&!caveRescueFinished(progress(),CAVE_ID)&&Math.hypot(run.hero.x-CAVE_FRIEND.x,run.hero.y-CAVE_FRIEND.y)<=2.3;
 function talk(){if(!getSpeakingAllowed())return;if(!open||preparing||paused||talking||!nearFriend())return;const s=getState(),slot=s.backpack?.slot||new URLSearchParams(location.search).get('slot');if(!preview&&!['1','2','3','test'].includes(slot)){hint('Ask a parent to connect your My Room slot first.');return;}nonce=crypto.randomUUID();const url=new URL(appURL('/labs/cave-rescue'));for(const[k,v]of Object.entries({cave:CAVE_ID,slot:slot||'test',grade:String(progress().grade),nonce,islandOrigin:location.origin,...(preview?{preview:'1'}:{})}))url.searchParams.set(k,v);popup=window.open(beginnerSpeechURL(url.toString(),s),'cloudhaven-cave-'+nonce);if(!popup){hint('Allow the conversation window, then tap Talk again.');return;}talking=true;held.clear();overlay.querySelector('.cave-wait').hidden=false;}
 overlay.querySelector('.cave-wait strong').textContent=CAVE_SPIRIT.name+' needs your help.';overlay.querySelector('.cave-wait p').textContent='Finish the rescue in the other window. The game is paused.';
 overlay.querySelector('.cave-talk').onclick=talk;overlay.querySelector('.cave-wait button').onclick=()=>{popup?.close();popup=null;nonce='';talking=false;overlay.querySelector('.cave-wait').hidden=true;held.clear();canvas.focus();};
 window.addEventListener('message',async event=>{if(!getSpeakingAllowed()&&!await verifySpeakingAllowed())return;const s=getState(),bp=caveReceipt(event,{popup,nonce,slot:s.backpack?.slot||new URLSearchParams(location.search).get('slot'),preview,cave:CAVE_ID});if(!bp)return;applyHeroHealthSummary(s,bp);s.backpack=bp;syncRunHeroHealth(run,s);if(run)s.hp=run.hp;progress().rescued=[...new Set([...progress().rescued,CAVE_ID])];syncParty(s);settleRescuedCave(run,progress(),CAVE_ID);save();onSpoken();nonce='';overlay.querySelector('.cave-wait strong').textContent=CAVE_SPIRIT.name+' is free!';overlay.querySelector('.cave-wait p').textContent='Return from the conversation window when you are ready.';hint('Glowtail is free! Choose your new buddy in Spirits.');});
 window.addEventListener('keydown',e=>{if(document.querySelector('.beginner-guide[open]'))return;if(!open||e.target.closest('input,select,textarea')||e.key===' '&&e.target.closest('button'))return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','w','a','s','d'].includes(e.key)){e.preventDefault();e.stopPropagation();if(preparing||talking||paused||victoryOpen)return;held.add(e.key.toLowerCase());if(e.key===' '&&!e.repeat)caveAttack(run,caveWeapon());}});window.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>held.clear());
 function pick(x,y){const a=(x-ox)/(36*scale),b=(y-oy)/(19*scale);return{x:Math.round((a+b)/2),y:Math.round((b-a)/2)};}
 const visibleEnemy=o=>o.hp>0&&caveSight(run.hero,o)&&Math.hypot(o.x-run.hero.x,o.y-run.hero.y)<5;
 canvas.onpointermove=e=>{const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;hovered=open&&!preparing&&!paused?enemyHits.hit(x,y,visibleEnemy):null;canvas.style.cursor=hovered?'pointer':'crosshair';};
 canvas.onpointerdown=e=>{
  if(!open||preparing||paused||talking||victoryOpen||e.button!==0)return;canvas.focus();const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  const monster=enemyHits.hit(x,y,visibleEnemy);
  if(monster){run.target=monster.id;caveAttack(run,caveWeapon());return;}
  if(getSpeakingAllowed()&&!dungeon&&!caveRescueFinished(progress(),CAVE_ID)&&caveSight(run.hero,CAVE_FRIEND)&&Math.hypot(run.hero.x-CAVE_FRIEND.x,run.hero.y-CAVE_FRIEND.y)<5){
   const friend=point(CAVE_FRIEND.x,CAVE_FRIEND.y);
   if(hitTaskMarker(x,y,friend,scale)||Math.abs(x-friend.x)<54*scale&&y>friend.y-108*scale&&y<friend.y+22*scale){
    run.target=null;if(nearFriend())talk();else{run.path=caveRoute(run.hero,CAVE_FRIEND);hint('Walk to your friend. Tap your friend to talk.');}return;
   }
  }
  const t=pick(x,y);if(!run.discovered.has(`${t.x},${t.y}`)&&(!caveSight(run.hero,t)||Math.hypot(t.x-run.hero.x,t.y-run.hero.y)>5)){hint('Stay near the light. Explore one turn at a time.');return;}
  run.target=null;run.path=caveRoute(run.hero,t);if(!run.path.length&&!caveWalkable(t.x,t.y))hint('That is a wall. Try the lit path.');
 };
 function tile(x,y,wall=false){const p=point(x,y),hp=point(run.hero.x,run.hero.y);if(wall)drawCaveRock(ctx,images.rock,p,scale,x,y,Math.abs(p.x-hp.x)<40*scale&&p.y>hp.y&&p.y<hp.y+65*scale);else if(caveFloorVisible(p,scale,W,H))floorCache.draw(ctx,images.floor,p,scale,x,y,canvas.width/Math.max(1,W));}
 const walls=new Map();for(const p of caveTiles)for(const[dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]])if(!caveWalkable(p.x+dx,p.y+dy)&&!CAVE_WATER.some(w=>w.x===p.x+dx&&w.y===p.y+dy))walls.set(`${p.x+dx},${p.y+dy}`,{x:p.x+dx,y:p.y+dy});
 function glow(c,p,r,color){const g=c.createRadialGradient(p.x,p.y,2,p.x,p.y,r);g.addColorStop(0,color);g.addColorStop(1,'#00000000');c.fillStyle=g;c.beginPath();c.arc(p.x,p.y,r,0,Math.PI*2);c.fill();}
 function drawVaultEnemy(e,p,size,ctx){
  const monster=e.boss?PRISMROOT_BOSS:PRISMROOT_MONSTERS.find(item=>item.kind===e.vaultType),im=images[e.vaultType];
  if(!monster||!im?.naturalWidth)return false;
  const gait=e.moving&&!paused&&!victoryOpen?Math.sin(e.walk*2.2):0,impact=e.warn>0?Math.sin(run.clock*18)*.035:0;
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(e.facing<0?-1:1,1);
  ctx.fillStyle='#030b1199';ctx.beginPath();ctx.ellipse(0,2*scale,size*.29,size*.08,0,0,Math.PI*2);ctx.fill();
  if(e.boss)glow(ctx,{x:0,y:-size*.43},size*.65,'#9b82fa55');
  ctx.translate(0,-Math.abs(gait)*2.3*scale);ctx.rotate(gait*.015+impact);if(e.leap>0){const lunge=Math.sin(Math.PI*Math.min(1,e.leap/.35));ctx.translate(-size*.045*lunge,-size*.018*lunge);ctx.rotate(-.035*lunge);}
  const height=size*(e.boss?1:.82),width=size*(e.boss?1:.9);
  if(e.hitTime>0)ctx.filter='brightness(1.6)';
  ctx.drawImage(im,-width/2,-height*.94,width,height);
  ctx.restore();
  if(e.boss&&e.hp>0){ctx.fillStyle='#fff2c8';ctx.font=`bold ${Math.max(20,Math.min(28,20*scale))}px Inter, Noto Sans TC, sans-serif`;ctx.textAlign='center';ctx.fillText(monster.name,p.x,p.y-size*.98);ctx.textAlign='start';}
  return true;
 }
 function render(){if(preparing){ctx.fillStyle='#17343e';ctx.fillRect(0,0,W,H);ctx.fillStyle='#fff4ce';ctx.font='700 22px Inter, Noto Sans TC, sans-serif';ctx.textAlign='center';ctx.fillText('Opening the cave…',W/2,H/2);ctx.textAlign='start';return;}ox=W*.5-(run.hero.x-run.hero.y)*36*scale;oy=H*.57-(run.hero.x+run.hero.y)*19*scale;ctx.fillStyle='#071015';ctx.fillRect(0,0,W,H);for(const p of caveTiles){const seen=run.discovered.has(`${p.x},${p.y}`);if(!seen&&Math.hypot(p.x-run.hero.x,p.y-run.hero.y)>5)continue;tile(p.x,p.y);}const objects=[];for(const p of walls.values())if(Math.hypot(p.x-run.hero.x,p.y-run.hero.y)<6)objects.push({depth:p.x+p.y,draw:()=>tile(p.x,p.y,true)});
 if(!jump.active)drawContactShadow(ctx,point(run.hero.x,run.hero.y),23,scale);
 for(const foe of run.enemies)if(foe.hp>0&&caveSight(run.hero,foe)&&Math.hypot(foe.x-run.hero.x,foe.y-run.hero.y)<5)drawContactShadow(ctx,point(foe.x,foe.y),foe.boss?38:23,scale);
 const fxTime=cloudSource?performance.now()/1000:run.clock;
 if(!cloudSource)impactLayer.observe(run.enemies,fxTime,caveWeapon());
 lake.draw(ctx,point,scale,run.clock,p=>caveSight(run.hero,p)&&Math.hypot(run.hero.x-p.x,run.hero.y-p.y)<6);
 for(const lamp of CAVE_LAMPS)if(caveSight(run.hero,lamp)&&Math.hypot(run.hero.x-lamp.x,run.hero.y-lamp.y)<6){const q=caveLampLight(point(lamp.x,lamp.y),scale);glow(ctx,q,q.radius,'#edb75f38');objects.push({depth:lamp.x+lamp.y,draw:()=>drawCaveLamp(ctx,images.lamp,point(lamp.x,lamp.y),scale,run.clock)});}
 enemyHits.clear();for(const e of [...run.enemies.filter(e=>e.hp>0),...impactLayer.fading(fxTime)])if(caveSight(run.hero,e)&&Math.hypot(e.x-run.hero.x,e.y-run.hero.y)<5){const drawEnemy=ctx=>{const p=point(e.x,e.y),size=(e.boss?PRISMROOT_BOSS.size:PRISMROOT_MONSTERS.find(item=>item.kind===e.vaultType)?.size||creatureKinds[e.kind]?.size||80)*scale;if(e.hp>0&&(cloudSource?cloudTarget??run.target:run.target)===e.id)drawTargetRing(ctx,p,size/scale,scale);else if(e.hp>0&&hovered===e){ctx.strokeStyle='#a7ded0';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,25*scale,10*scale,0,0,Math.PI*2);ctx.stroke();}if(e.warn>0){ctx.strokeStyle='#eda477';ctx.lineWidth=e.boss?4*scale:2;ctx.beginPath();ctx.ellipse(p.x,p.y,(e.boss?48:33)*scale,(e.boss?22:15)*scale,0,0,Math.PI*2);ctx.stroke();}if(e.vaultType&&drawVaultEnemy(e,p,size,ctx))return;const fallbackKind=e.vaultType?({'vault-beetle':'stone','vault-salamander':'runner','vault-pangolin':'stone','vault-colossus':'stone'}[e.vaultType]||'stone'):e.kind,renderEnemy={...e,kind:fallbackKind,windup:e.warn,rest:e.rest};if(!drawCreatureCombat(ctx,images.combat,renderEnemy,p,size)&&images.walk.naturalWidth){const row=creatureKinds[fallbackKind].row,bounds=[0,.324,.636,1],index=!paused&&!talking&&e.moving?Math.floor(e.walk||0)%4:0,r=atlasRect(images.walk.naturalWidth,images.walk.naturalHeight,4,3,row*4+index);r.y=Math.round(bounds[row]*images.walk.naturalHeight);r.h=Math.round(bounds[row+1]*images.walk.naturalHeight)-r.y;ctx.save();ctx.translate(p.x,p.y);ctx.scale(e.facing<0?-1:1,1);ctx.drawImage(images.walk,r.x,r.y,r.w,r.h,-size/2,-size*.97,size,size);ctx.restore();}};
 objects.push({depth:e.x+e.y,draw:()=>{if(e.hp>0)enemyHits.record(e,ctx,drawEnemy);else{ctx.save();ctx.globalAlpha=e.deathAlpha;drawEnemy(ctx);ctx.restore();}}});}
 if(!dungeon&&!caveRescueFinished(progress(),CAVE_ID)&&caveSight(run.hero,CAVE_FRIEND)&&Math.hypot(run.hero.x-CAVE_FRIEND.x,run.hero.y-CAVE_FRIEND.y)<5)objects.push({depth:CAVE_FRIEND.x+CAVE_FRIEND.y,draw:()=>{const p=point(CAVE_FRIEND.x,CAVE_FRIEND.y),im=progress().rescued.includes(CAVE_ID)?images.friend:images.trapped;glow(ctx,{x:p.x,y:p.y-35*scale},70*scale,'#bbdacf33');if(im.naturalWidth){const size=108*scale;ctx.drawImage(im,p.x-size/2,p.y-size,size,size);}ctx.fillStyle='#e4dfc6';ctx.font='700 18px Inter, Noto Sans TC, sans-serif';ctx.textAlign='center';if(!progress().rescued.includes(CAVE_ID)&&cave.id==='moss-den'){ctx.strokeStyle='#83ac54';ctx.lineWidth=4*scale;ctx.beginPath();ctx.ellipse(p.x-27*scale,p.y-17*scale,22*scale,10*scale,.4,0,Math.PI*2);ctx.stroke();}ctx.fillText(CAVE_SPIRIT.name,p.x,p.y+20);ctx.textAlign='start';}});
 if(run.path.length){const p=point(run.path.at(-1).x,run.path.at(-1).y);ctx.strokeStyle='#d9d5a888';ctx.beginPath();ctx.ellipse(p.x,p.y,15*scale,6*scale,0,0,Math.PI*2);ctx.stroke();}
 // The rig owns quest swords too; the legacy overlay is only a loading fallback.
 objects.push({depth:run.hero.x+run.hero.y,draw:()=>{
  const ground=point(run.hero.x,run.hero.y),p={x:ground.x,y:ground.y-jump.height*scale};
  if(jump.active){ctx.fillStyle='#07151a66';ctx.beginPath();ctx.ellipse(ground.x,ground.y,18*scale,6*scale,0,0,Math.PI*2);ctx.fill();}
  const state=getState(),size=heroDrawSize(scale),moving=run.moving&&!jump.active,side=run.facing==='left'||run.facing==='right',hurt=caveHurtTime(run.immune);
  ctx.save();heroHitFeedback.tint(ctx,performance.now()/1000,{reduced:reduced.matches});
  const drawn=drawHero(ctx,p,size,rareArmorLoadout(state),state.weapon||'practice',moving,run.face,run.clock,run.attackTime,hurt,run.walk,side,{facing:run.facing,running:false,airborne:jump.active});
  drawRareEquipment(ctx,p,size,state,run.facing,run.clock,run.attackTime,moving,run.walk,hurt,side,run.face,null,!!drawn&&ctx.canvas.dataset.bodyAtlasSprite==='true',!!drawn&&ctx.canvas.dataset.rigHandAsset===state.weapon);
  ctx.restore();
  if(rigAudit)canvas.dataset.caveHeroPose=JSON.stringify({size,moving,attack:run.attackTime,facing:run.facing,x:run.hero.x,y:run.hero.y,ready:!!drawn});
 }});objects.sort((a,b)=>a.depth-b.depth).forEach(o=>o.draw());for(const shot of run.shots)drawSpell(ctx,point(shot.x,shot.y,35),Math.atan2((shot.dx+shot.dy)*19,(shot.dx-shot.dy)*36),scale,run.clock,shot.weapon.effectStyle||'spirit');
 const lighting=caveLightSettings(W,scale,dungeon);fc.globalCompositeOperation='source-over';fc.fillStyle=lighting.fog;fc.fillRect(0,0,W,H);fc.globalCompositeOperation='destination-out';const hp=point(run.hero.x,run.hero.y,35),radius=lighting.radius,light=fc.createRadialGradient(hp.x,hp.y,lighting.inner,hp.x,hp.y,radius);light.addColorStop(0,'#ffffffff');light.addColorStop(.65,'#ffffffed');light.addColorStop(1,'#ffffff00');fc.fillStyle=light;fc.fillRect(0,0,W,H);
 for(const lamp of CAVE_LAMPS)if(caveSight(run.hero,lamp)&&Math.hypot(run.hero.x-lamp.x,run.hero.y-lamp.y)<6)clearCaveLampFog(fc,point(lamp.x,lamp.y),scale);
 for(const enemy of run.enemies)if(enemy.boss&&enemy.hp>0&&caveSight(run.hero,enemy)&&Math.hypot(enemy.x-run.hero.x,enemy.y-run.hero.y)<5){const p=point(enemy.x,enemy.y,70),g=fc.createRadialGradient(p.x,p.y,65*scale,p.x,p.y,250*scale);g.addColorStop(0,'#fffffff2');g.addColorStop(.55,'#ffffffd9');g.addColorStop(1,'#ffffff00');fc.fillStyle=g;fc.fillRect(0,0,W,H);}
 fc.globalCompositeOperation='source-over';ctx.drawImage(fog,0,0);
 impactLayer.draw(ctx,point,scale,fxTime,p=>caveSight(run.hero,p)&&Math.hypot(p.x-run.hero.x,p.y-run.hero.y)<5);
 // Health belongs above fog and scenery, so a dark room cannot hide combat feedback.
 for(const e of run.enemies)if(e.hp>0&&caveSight(run.hero,e)&&Math.hypot(e.x-run.hero.x,e.y-run.hero.y)<5){const p=point(e.x,e.y),size=(e.boss?PRISMROOT_BOSS.size:PRISMROOT_MONSTERS.find(item=>item.kind===e.vaultType)?.size||creatureKinds[e.kind]?.size||80)*scale;drawEnemyHealth(ctx,{x:p.x,y:Math.max(p.y,size+26*scale)},size,(e.boss?2.2:1.4)*scale,e.hp,e.maxHp||3);}
 drawCavePlayerHealth(ctx,point(run.hero.x,run.hero.y,HERO_BASE_SIZE+11+jump.height),scale,run.hp,run.maxHp,getState().backpack?.heroName,{width:W,height:H});
 heroHitFeedback.draw(ctx,point(run.hero.x,run.hero.y,jump.height),heroDrawSize(scale),performance.now()/1000,{reduced:reduced.matches,width:W,height:H});
 if(!dungeon&&!caveRescueFinished(progress(),CAVE_ID)&&caveSight(run.hero,CAVE_FRIEND)&&Math.hypot(run.hero.x-CAVE_FRIEND.x,run.hero.y-CAVE_FRIEND.y)<5)drawTaskMarker(ctx,point(CAVE_FRIEND.x,CAVE_FRIEND.y),scale,{label:'Talk to '+CAVE_SPIRIT.name,near:nearFriend(),time:run.clock});
 const boss=run.enemies.find(e=>e.boss);combatHUD.update(run.hp,boss,!!boss&&caveSight(run.hero,boss)&&Math.hypot(boss.x-run.hero.x,boss.y-run.hero.y)<5,run.maxHp);
 const caption=panel.querySelector('p'),captionText=dungeon?(progress().clearedDungeons.includes(CAVE_ID)?'You beat the boss! Play again.':'Defeat the guardians and Crystal King.'):caveRescueFinished(progress(),CAVE_ID)?CAVE_SPIRIT.name+' is safe with your friends.':CAVE_SPIRIT.name+' needs your help.';if(caption.textContent!==captionText)caption.textContent=captionText;const near=nearFriend();overlay.querySelector(".cave-talk").hidden=!getSpeakingAllowed()||dungeon||caveRescueFinished(progress(),CAVE_ID);overlay.querySelector('.cave-talk').disabled=!near||talking;if(getSpeakingAllowed()&&near&&!talking)hint(progress().rescued.includes(CAVE_ID)?'Glowtail remembers you. Visit your friend!':'A little voice! Talk to Glowtail to help.');
 if(preview)canvas.dataset.caveView=JSON.stringify({hero:run.hero,hp:run.hp,maxHp:run.maxHp,lightRadius:radius,friend:caveRescueFinished(progress(),CAVE_ID)?null:{tile:CAVE_FRIEND,...point(CAVE_FRIEND.x,CAVE_FRIEND.y)},visibleEnemies:run.enemies.filter(e=>e.hp>0&&Math.hypot(e.x-run.hero.x,e.y-run.hero.y)<5&&caveSight(run.hero,e)).map(e=>({id:e.id,hp:e.hp,...point(e.x,e.y)})),discovered:run.discovered.size,grade:progress().grade});
 }
 function enemyMotionSample(){if(preview)canvas.dataset.caveEnemyMotion=JSON.stringify(run.enemies.map(e=>({id:e.id,kind:e.kind,hp:e.hp,tile:{x:e.x,y:e.y},moving:!paused&&!talking&&!!e.moving,walk:e.walk||0,frame:!paused&&!talking&&e.moving?Math.floor(e.walk||0)%4:0,facing:e.facing,visible:e.hp>0&&caveSight(run.hero,e)&&Math.hypot(e.x-run.hero.x,e.y-run.hero.y)<5,...point(e.x,e.y)})));}
 const casts=combatDisplay({duration:.35});let poseClock=null;
 const enemyFrames=actorFrames({pace:e=>e.moveSpeed||(e.boss?1.05:1.4)}),heroFrames=caveDisplayMotion(caveWalkable);let cloudSource=false,cloudHero=null,acceptedDirection=null,cloudTarget=null;
 function applyCloudView(c,resetCombat=false){
  if(!c||c.id!==CAVE_ID){if(cloudSource){open=false;overlay.hidden=true;caveMenu(false);cloudSource=false;heroHitFeedback.reset();impactLayer.reset();cloudTarget=null;poseClock=null;casts.accept([],0,()=>false,null,[]);enemyFrames.reset();heroFrames.reset();}return;}
  const opening=!cloudSource;cloudSource=true;open=true;run={...c.run,layout,discovered:new Set(c.run.discovered)};enemyFrames.accept(run.enemies,performance.now());if(poseClock!==run.clock){poseClock=run.clock;casts.accept([],performance.now(),()=>false,null,run.enemies);}acceptedDirection=c.input;
  if(opening||resetCombat){impactLayer.reset();cloudTarget=null;swingUntil=0;}
  if(heroHitFeedback.observe(run.hp,performance.now()/1000,{reset:opening||resetCombat}))sounds.play('hurt');
  impactLayer.observe(run.enemies,performance.now()/1000,caveWeapon(),(e,w)=>{if(caveSight(run.hero,e)&&Math.hypot(e.x-run.hero.x,e.y-run.hero.y)<5)playCombatContact(sounds,e,w);});
  if(cloudTarget&&!run.enemies.some(e=>e.id===cloudTarget&&e.hp>0))cloudTarget=null;
  cloudHero={...run.hero,id:'hero',hp:run.hp,moveSpeed:run.moveSpeed||caveEngine.CAVE_WALK_SPEED,walk:run.walk,face:run.face,facing:run.facing};
  if(opening){overlay.hidden=false;resize();canvas.focus();preparing=true;const visit=++visitToken;void Promise.all([warmArtwork(),sharedHero?{ready:true}:prepareRig(drawHero,rareArmorLoadout(getState()),getState().weapon||'practice',()=>!open||visit!==visitToken,'entry')]).then(([images,rig])=>{if(!cloudSource||visitToken!==visit)return;if(!images.every(Boolean)||!rig.ready)throw Error('cave artwork');finishArtwork(visit);}).catch(()=>{if(cloudSource&&visitToken===visit)hint('Pictures could not load. Leave the cave and try again.');});}
  hint(run.enemies.some(e=>e.boss&&e.hp<=0)?'Crystal King defeated! Your cloud progress is saved.':'Follow the lights. Move with the arrows and tap Attack.');overlay.querySelector('.cave-talk').disabled=true;
 }
 function cloudHit(e){if(!cloudSource||e.target!==canvas)return null;const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  const enemy=run.enemies.filter(o=>o.hp>0).map(o=>({o,p:point(o.x,o.y,30)})).sort((a,b)=>Math.hypot(a.p.x-x,a.p.y-y)-Math.hypot(b.p.x-x,b.p.y-y))[0];
  return enemy&&Math.hypot(enemy.p.x-x,enemy.p.y-y)<55*scale?{kind:'cave_attack',target:enemy.o.id}:null;
 }
 function frame(ms){
  if(cloudSource)return;
  if(!open)return;if(document.documentElement.dataset.parentSessionPaused==='true'){last=ms;held.clear();telemetry?.suspend(ms);return;}if(syncRunHeroHealth(run,getState()))pausePainting.invalidate();if(document.hidden){last=ms;held.clear();telemetry?.suspend(ms);return;}if(!frameReady(ms,last))return;if(!pausePainting.shouldPaint(paused)){last=ms;telemetry?.suspend(ms);return;}const rawFrame=ms-last,dt=Math.min(.05,rawFrame/1000)||.016;last=ms;const measuring=!!telemetry&&!preparing&&!talking&&!paused,cpuStart=measuring?performance.now():0;
  if(!preparing&&!document.hidden&&!talking&&!paused&&!victoryOpen){jump.step(dt);
   const left=held.has('arrowleft')||held.has('a'),right=held.has('arrowright')||held.has('d'),up=held.has('arrowup')||held.has('w'),down=held.has('arrowdown')||held.has('s'),dx=(right?1:0)-(left?1:0)+(down?1:0)-(up?1:0),dy=(left?1:0)-(right?1:0)+(down?1:0)-(up?1:0);
   if(!dungeon)settleRescuedCave(run,progress(),CAVE_ID);const hpBefore=run.hp;caveStep(run,dt,caveWeapon(),dx||dy?{x:dx,y:dy}:null);
   if(dungeon&&!bossResolved&&run.enemies.some(e=>e.boss&&e.hp<=0)){bossResolved=true;victoryOpen=true;held.clear();const first=claimPrismrootVault(progress(),getState().materials);save();victory.querySelector('p').textContent=first?`🎁 Your gift: 🪨 ${PRISMROOT_REWARD.stone} · 💎 ${PRISMROOT_REWARD.crystal}`:'You won again! You already have this gift. Come back to play again.';victory.querySelector('img').src=CAVE_SPIRIT.image;victory.hidden=false;hint('Crystal King defeated!');}
   for(const event of run.events.splice(0)){if(event.name==='hurt'||event.name==='shield')heroHitFeedback.record(hpBefore,run.hp,performance.now()/1000,jump.dodging?'dodge':event.name);if(event.name.startsWith('death:'))onDefeat();if(event.weapon)sounds.play(weaponCue(event.weapon,event.name));else if(event.name.includes(':')){const[action,kind]=event.name.split(':');sounds.play(`creature:${kind}:${action}`);}else sounds.play(event.name);}
   if(run.hp<=0){leave(true);return;}
  }
  if(talking&&popup?.closed){talking=false;overlay.querySelector('.cave-wait').hidden=true;}
  const renderStart=measuring?performance.now():0;render();enemyMotionSample();if(preview)canvas.dataset.caveControls=JSON.stringify({paused,target:run.target,cooldown:run.cooldown,path:run.path.length,jumpHeight:jump.height,jumpDodging:jump.dodging,litPaths:caveTiles.filter(p=>Math.hypot(p.x-run.hero.x,p.y-run.hero.y)<4.7&&caveSight(run.hero,p)).map(p=>({tile:p,...point(p.x,p.y)}))});if(measuring){const sample=telemetry.add(ms,rawFrame,renderStart-cpuStart,performance.now()-renderStart);if(sample)canvas.dataset.cavePerformance=JSON.stringify({id:CAVE_ID,...sample});}else telemetry?.suspend(ms);
 }
 function interaction(mx,my,project,z){const p=project(entry().x,entry().y);return mx>=p.x-70*z&&mx<=p.x+70*z&&my>=p.y-130*z&&my<=p.y+52*z?{kind:'cave',label:cave.name,size:260,x:entry().x,y:entry().y}:null;}
 function drawSign(c,project,z){const p=project(entry().x,entry().y);c.save();c.font=`bold ${18*z}px Inter, Noto Sans TC, sans-serif`;const w=c.measureText(cave.name).width+32*z;c.fillStyle='#202226';c.strokeStyle=pending?'#e7be61':'#ad9860';c.lineWidth=2*z;c.beginPath();c.roundRect(p.x-w/2,p.y+19*z,w,36*z,12*z);c.fill();c.stroke();c.fillStyle='#f3eee3';c.textAlign='center';c.fillText(cave.name,p.x,p.y+43*z);c.restore();}
 let swingUntil=0,swingAim=null;
 function previewSwing(actor){if(!cloudSource||!run)return;cloudTarget=actor?.id??null;swingAim=attackAim(run.hero,actor,run.facing,run.face);swingUntil=performance.now()+480;}
 function paintOnline(){if(!cloudSource)return;const now=performance.now(),left=swingUntil-now,previous=run,hero=heroFrames.step(cloudHero,readDirection(),now,cloudHero.moveSpeed*caveEngine.caveTravelPace(run.strike),!preparing&&!paused&&!talking&&!victoryOpen,!!acceptedDirection);run={...previous,hero,walk:hero.walk,moving:hero.moving,face:hero.face,facing:hero.facing,enemies:previous.enemies.map(e=>{const pose=casts.actor(enemyFrames.pose(e,now),now);return {...pose,hitTime:Math.max(pose.hitTime||0,impactLayer.hurt(e.id,now/1000))};}),...(swingAim&&left>0?{facing:swingAim.facing,face:swingAim.face,attackTime:.7*left/480}:{})};try{render();}finally{run=previous;}}
 return{readyForActivity:()=>open&&!preparing,cloudPrepared:()=>cloudSource&&!preparing,warmArtwork,applyCloudView,cloudHit,previewSwing,paintCloudView:paintOnline,syncHealthToWorld:()=>open&&syncRunHealthToWorld(run,getState()),navigate,cancelNavigation:()=>{pending=false;},interaction,drawSign,isOpen:()=>open,fighting:()=>!!run?.strike?.target||heroHitFeedback.sample(performance.now()/1000)?.kind==='hurt',simulationPaused:()=>paused||talking,outsideStatus(text){outside.hidden=!text;if(outside.textContent!==text)outside.textContent=text;},open:enter,update(){if(pending&&Math.hypot(getState().hero.x-entry().x,getState().hero.y-entry().y)<=1.8)enter();},entry,hit(t){if(Math.hypot(t.x-entry().x,t.y-entry().y)<1.3){navigate();return true;}return false;},drawEntrance(c,point,zoom){const p=point(entry().x,entry().y);if(pending){c.save();c.strokeStyle='#ffdd8e';c.lineWidth=3*zoom;c.fillStyle='#f5cc5733';c.beginPath();c.ellipse(p.x,p.y+5*zoom,63*zoom,24*zoom,0,0,Math.PI*2);c.fill();c.stroke();c.restore();}drawCaveEntrance(c,islandEntranceArt('cave'),p,zoom,run?.clock||0);}};
}

export function mountCaveAdventure(options){
 const caves=[];const cancelNavigation=()=>caves.forEach(c=>c.cancelNavigation());for(const cave of CAVES)caves.push(mountSingleCave({...options,cave,beforeNavigate:cancelNavigation}));
 const active=()=>caves.find(c=>c.isOpen());
 const warmedDoors=new Set();

 function warmApproach(hero){
  if(!hero||active())return;
  // Use the fixed map landmark; do not run entrance pathfinding on each frame.
  const index=CAVES.findIndex((door,i)=>!warmedDoors.has(i)&&Math.hypot(hero.x-door.x,hero.y-door.y)<=6);if(index<0)return;
  warmedDoors.add(index);void caves[index].warmArtwork();
 }
 return {readyForActivity:()=>!!active()?.readyForActivity(),cloudPrepared:()=>!!active()?.cloudPrepared(),warmApproach,applyCloudView:(...args)=>caves.forEach(v=>v.applyCloudView(...args)),previewSwing:actor=>active()?.previewSwing(actor),paintCloudView:()=>active()?.paintCloudView(),cloudHit:e=>active()?.cloudHit(e),syncHealthToWorld:()=>active()?.syncHealthToWorld()??false,navigate:id=>{const at=CAVES.findIndex(c=>c.id===id);return !active()&&at>=0?caves[at].navigate():false;},cancelNavigation,entries:()=>caves.map(c=>({...c.entry(),cave:c})),entry:()=>caves[0].entry(),isOpen:()=>!!active(),fighting:()=>active()?.fighting()??false,simulationPaused:()=>active()?.simulationPaused()??false,outsideStatus:text=>active()?.outsideStatus(text),open:(id)=>{if(!active())caves[CAVES.findIndex(c=>c.id===id)>=0?CAVES.findIndex(c=>c.id===id):0].open();},update(){if(!active())caves.forEach(c=>c.update());},interaction:(...args)=>caves.map(c=>c.interaction(...args)).find(Boolean)||null,hit:t=>!active()&&caves.some(c=>c.hit(t)),drawSign:(...args)=>caves.forEach(c=>c.drawSign(...args)),drawEntrance:(...args)=>caves.forEach(c=>c.drawEntrance(...args))};
}
import {rareDamage,rareGuard} from './rig/realmState.mjs';
