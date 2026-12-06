import {attackAim} from '../cave/combatAim.mjs';
import {appURL,islandURL} from './siteRuntime.mjs';
import {drawPlayerOverhead} from './playerOverhead.mjs';
import {syncRunHeroHealth,syncRunHealthToWorld} from './heroHealth.mjs';
import {beginnerSpeechURL} from "./beginnerSupport.mjs";
import {drawTaskMarker,hitTaskMarker} from './taskMarker.mjs';
import {createFrameLoop} from './frameLoop.mjs';
import {createPausePainting} from './pausePainting.mjs';
import {createSpritePicker} from './spritePicking.mjs';
import {sceneryCell} from './scenerySprites.mjs';
import {adventureArtwork} from './decodedArtwork.mjs';
import {createRealmGroundWork,prepareRealmGround} from './realmGroundPreparation.mjs';
import {renderRatio,frameReady} from './playability.mjs';
import {REALMS,realmLayout,newRealmRun,newFlightRun,normalizeRealmProgress,realmSpeak,realmWork,realmPath,rareDamage,rareGuard} from './realmState.mjs';
import {caveStep,caveAttack,caveSight} from '../cave/caveEngine.mjs';
import {drawCaveRock,CAVE_ART} from '../cave/caveArt.mjs';
import {drawLocalOcclusion} from './localOcclusion.mjs';
import {createAdventureRig} from './adventureRig.mjs';
import {drawRareEquipment,drawFlyingSword,rareArmorLoadout} from './rareGearUI.mjs';
import {flightHeading} from './islandFlight.mjs';
import {currentWeapon} from '../equipment.mjs';
import {drawEnemyHealth} from './enemyHealth.mjs';
import {combatDisplay} from './combatDisplay.mjs';
import {sprintState} from './sprint.mjs';
import {stepRealmMovement} from './realmSprint.mjs';
import {createJumpMotion} from './jumpMotion.mjs';
import {helpReceipt} from '../companion-help.mjs';
import {drawSpell} from './spellArt.mjs';
import {weaponCue} from './weaponEffects.mjs';
import {SKY_ART} from './skyScenery.mjs';
import {drawLakeSurface} from './lakeSurface.mjs';
import {drawRealmFog,drawRealmTrail,REALM_PATH_SIGHT_RADIUS} from './realmFog.mjs';
import {createRealmFollower,realmCompanionPosition} from './realmFollower.mjs';
import {REALM_GARDEN_ART,realmGardenPosition,realmGardenBloom,drawRealmGarden,gardenForegroundEnemy} from './realmGarden.mjs';
import {drawEncounterBody,prepareEncounterArtwork} from './encounterPose.mjs';
import {encounterFor,encounterFrame} from './encounters.mjs';
import {GROUND_GAIT_ART,groundGaitFrame,prepareGroundGait} from './groundCreatureGait.mjs';
import {previewGroundApproach} from './groundGaitPreview.mjs';
import {REALM_FRIENDS,realmQuestion,realmClickTarget,realmFriendPosition} from './realmInteractions.mjs';
import {realmGuidance} from './realmGuidance.mjs';
import {besideRealmFriend,beginRealmPhrase,answerRealmPhrase} from './realmPhrases.mjs';
import {mountRealmCards} from './realmCards.mjs';
import {realmExitResult} from './realmExit.mjs';
import {SEAL_CLUE,sealChoice,drawPictureSeal,drawSealTablet} from './sealPuzzle.mjs';
import {frameTelemetry} from './frameTelemetry.mjs';
import {hintDuration,setHintText} from './hintPresentation.mjs';
import {drawContactShadow,drawFloorEdges} from './artPolish.mjs';
import {drawTargetRing} from './ribbonCombat.mjs';
import {createImpactLayer,playCombatContact} from './impactLayer.mjs';
import {prepareCreatureFrames} from './creatureFrameIsolation.mjs';
import {createHeroHitFeedback} from './heroHitFeedback.mjs';

export function mountRealms({getState,getScale,save,notify,sounds,onOpen,onClose,drawCompanion,getSprintState,onSpoken=()=>{},onDefeat=()=>{},preview=false,getSpeakingAllowed=()=>true,verifySpeakingAllowed=getSpeakingAllowed}){
 const link=document.createElement('link');link.rel='stylesheet';link.href=islandURL('/realm.css');document.head.append(link);
 const overlay=document.createElement('section');overlay.className='realm-overlay';overlay.hidden=true;overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.innerHTML=`<header><div><small>A NEW PLACE</small><strong></strong></div><span data-health></span><button data-pause>Pause</button><button data-exit>Back to island</button></header><canvas tabindex="0" role="img" aria-label="Adventure map. Click a path to walk; click a creature to attack."></canvas><div class="realm-objective" role="status"></div><div class="realm-feedback" data-realm-feedback role="status" aria-live="polite" aria-atomic="true" hidden></div><footer class="realm-taskbar"><span data-step-status></span><button data-action></button><button data-attack hidden>Attack</button></footer><div class="realm-speech" hidden><strong>Your friend is listening.</strong><p>The adventure is paused while you talk.</p><button>Back to exploring</button></div>`;document.body.append(overlay);
 const canvas=overlay.querySelector('canvas'),c=canvas.getContext('2d'),rig=createAdventureRig(),images={},held=new Set(),jump=createJumpMotion(),reduced=matchMedia('(prefers-reduced-motion: reduce)'),telemetry=preview&&new URLSearchParams(location.search).has('perf')?frameTelemetry():null;
 const feedback=overlay.querySelector('[data-realm-feedback]');let feedbackUntil=0;
 const header=overlay.querySelector('header'),menu=document.createElement('button');menu.type='button';menu.className='realm-pocket-toggle';header.append(menu);
 function setPocket(open){overlay.classList.toggle('realm-menu-open',open);menu.textContent=open?'Close':'Menu';menu.setAttribute('aria-expanded',String(open));if(open)held.clear();
  const key=overlay.querySelector('.child-symbol-key');if(key){key.open=false;(open?header:overlay).append(key);}
 }
 setPocket(false);menu.onclick=()=>setPocket(!overlay.classList.contains('realm-menu-open'));
 matchMedia('(any-pointer: coarse) and (max-width: 1400px)').addEventListener('change',()=>setPocket(false));
 overlay.addEventListener('keydown',e=>{if(e.key==='Escape'&&overlay.classList.contains('realm-menu-open')){setPocket(false);menu.focus();}});
 const forestFollower=createRealmFollower();
 const impactLayer=createImpactLayer();
 const enemyHits=createSpritePicker();
 const pausePainting=createPausePainting();
 function forestPose(){if(flight||realm?.id!=='mist-trail')return null;const progress=normalizeRealmProgress(getState().realmProgress),phase=progress.done.includes(realm.id)?'done':progress.runs[realm.id]?.phase||'talk';return forestFollower.pose(run,phase);}
 function realmNotice(text){notify(text);setHintText(feedback,text);feedback.hidden=false;feedbackUntil=performance.now()+hintDuration(text)*1000;}
 if(telemetry)document.addEventListener('visibilitychange',()=>{if(document.hidden)telemetry.suspend(performance.now());});
 const tablet=document.createElement('button');tablet.className='realm-tablet';tablet.textContent='Stone tablet · '+SEAL_CLUE;tablet.hidden=true;tablet.title='Read the picture order before touching the stones';tablet.onclick=()=>{setPocket(false);realmNotice('The tablet shows '+SEAL_CLUE+'. Touch these pictures in order.');canvas.focus();};overlay.querySelector('header').append(tablet);
 const touchAttack=document.createElement('button');touchAttack.className='touch-realm-attack';touchAttack.textContent='Attack';touchAttack.onclick=()=>{if(open&&!preparingVisit&&!paused&&!popup&&!questionOpen){caveAttack(run,weapon());canvas.focus();}};overlay.querySelector('header').append(touchAttack);
 const question=document.createElement('section');question.className='realm-question';question.hidden=true;question.setAttribute('role','dialog');question.setAttribute('aria-label','Help a spirit');question.innerHTML='<small>HELP A FRIEND</small><h2></h2><p data-opening></p><strong data-prompt></strong><button data-answer>Answer with your voice</button><details><summary>Need a clue?</summary><p data-clue></p></details><button data-close>Not now</button>';overlay.append(question);
 function closeQuestion(){questionOpen=false;question.hidden=true;canvas.focus();}
 let cloud=false;
 const localCards=mountRealmCards({state:getState,answer:(id,q,i)=>{const err=answerRealmPhrase(getState(),id,run,q,i);if(!err)save();return err;},onClose:()=>{questionOpen=false;canvas.focus();}});
 const extra=document.createElement('button');extra.type='button';extra.textContent='Practice more phrases';extra.hidden=true;overlay.querySelector('header').append(extra);
 function openLocalCards(){if(cloud||!open||!realm||getSpeakingAllowed()||!beginRealmPhrase(getState(),realm.id,run,Date.now()))return;held.clear();run.path=[];run.target=null;questionOpen=true;save();localCards.open(realm.id);}
 extra.onclick=openLocalCards;
 function showQuestion(){if(!getSpeakingAllowed()){openLocalCards();return;}const guidance=realmGuidance(getState(),realm.id,run.hero),q=realmQuestion(realm.id,getState().caveAdventure?.grade,getState().speakingLevel);if(!q||!guidance)return;questionOpen=true;question.hidden=false;held.clear();run.path=[];run.target=null;const speaking=guidance.phase==='talk';question.querySelector('small').textContent=speaking?'HELP A FRIEND':'YOUR NEXT STEP';question.querySelector('h2').textContent=speaking?q.friend+' needs help':q.friend;question.querySelector('[data-opening]').textContent=speaking?q.opening:guidance.phase==='work'?'Thanks! We already have our plan.':guidance.phase==='ready'?'You helped me! Your gift is waiting.':'Thank you for helping me!';question.querySelector('[data-prompt]').textContent=speaking?q.friend+': '+q.prompt:guidance.message;question.querySelector('[data-clue]').textContent=q.clue;question.querySelector('details').hidden=!speaking;const tourAnswer=question.querySelector('[data-tour-speech]');if(tourAnswer)tourAnswer.hidden=!speaking;question.querySelector('[data-answer]').textContent=speaking?'Answer with your voice':guidance.actionLabel;question.querySelector('[data-close]').textContent=speaking?'Not now':'Back to exploring';question.querySelector('[data-answer]').focus();}
 question.querySelector('[data-close]').onclick=closeQuestion;question.querySelector('[data-answer]').onclick=()=>{if(realmGuidance(getState(),realm.id,run.hero)?.phase==='talk'){talk();return;}closeQuestion();taskAction();};
 function interact(action){if(action.kind==='friend'){showQuestion();return;}if(action.kind==='exit'){returnToIsland();return;}let decision=null;if(action.kind==='seal'){decision=sealChoice(normalizeRealmProgress(getState().realmProgress).runs[realm.id],action.index);if(!decision.accepted){realmNotice(decision.message);return;}}if(realmWork(getState(),realm.id,run.hero)){save();sounds.play('magic');realmNotice(decision?.message||realmGuidance(getState(),realm.id,run.hero).message);}else realmNotice('Walk closer to this spot.');}
 function image(src){if(!images[src]){images[src]={naturalWidth:0,naturalHeight:0};void adventureArtwork.load(src).then(im=>{images[src]=im;}).catch(()=>{});}return images[src];}
 // image() requests realm artwork only when that scene is actually drawn.
 const fogLayer=document.createElement('canvas'),floorLayers=new Map(),floorJobs=new Map();
 function prepare(id){
  const destination=REALMS.find(r=>r.id===id);if(!destination)return Promise.resolve(null);
  const paintingJobs=[];
  for(const src of [destination.scene,REALM_FRIENDS[id].sheet,CAVE_ART.rock,'/assets/room/cloudhaven-preview/village-props-v1.png',...(id==='waterfall-garden'?[REALM_GARDEN_ART]:[]),...destination.enemyKinds.flatMap(kind=>[GROUND_GAIT_ART[kind],`/assets/cultivation/cloudhaven-${kind}-v1.png`].filter(Boolean))]){
   const ready=adventureArtwork.get(src)||(images[src]?.naturalWidth?images[src]:null);if(ready)images[src]=ready;else{images[src]||={naturalWidth:0,naturalHeight:0};paintingJobs.push(adventureArtwork.load(src,1).then(im=>{images[src]=im;}).catch(()=>{}));}
  }
  const ready=adventureArtwork.get(destination.floor),key=id+'|'+(ready?.naturalWidth||0),cached=floorLayers.get(key);
  if(cached)return Promise.all(paintingJobs).then(()=>{enemyHits.prepare(Object.values(images));return{...cached,key};});
  if(floorJobs.has(id)){const pending=floorJobs.get(id);if(!pending.controller.signal.aborted)return pending.promise;floorJobs.delete(id);}
  const controller=new AbortController(),job={controller,promise:null,progress:0};
  job.promise=adventureArtwork.load(destination.floor,10).catch(()=>({naturalWidth:0,naturalHeight:0})).then(async im=>{
   await Promise.all(paintingJobs);job.progress=40;if(controller.signal.aborted)return null;await prepareCreatureFrames(Object.values(images),layers=>enemyHits.prepare(layers));if(controller.signal.aborted)return null;for(const kind of destination.enemyKinds)await prepareEncounterArtwork(images[`/assets/cultivation/cloudhaven-${kind}-v1.png`],kind);images[destination.floor]=im;
   for(const kind of destination.enemyKinds)if(images[GROUND_GAIT_ART[kind]]?.naturalWidth)prepareGroundGait(images[GROUND_GAIT_ART[kind]],kind);
   enemyHits.prepare(Object.values(images));
   // realmLayout is pure; prewarming never creates a run or touches progress.
   const work=createRealmGroundWork(realmLayout(id).tiles,im),result=await prepareRealmGround(work,{signal:controller.signal,onProgress:fraction=>{job.progress=60+Math.round(38*fraction);}});
   if(!result)return null;const completedKey=id+'|'+im.naturalWidth;
   if(im.naturalWidth){floorLayers.set(completedKey,result);while(floorLayers.size>3)floorLayers.delete(floorLayers.keys().next().value);}
   return{...result,key:completedKey,work:work.stats()};
  }).catch(()=>null).finally(()=>{if(floorJobs.get(id)===job)floorJobs.delete(id);});
  floorJobs.set(id,job);return job.promise;
 }
 let pendingInteraction=null,questionOpen=false;const fallbackEnergy=sprintState(),energy=()=>getSprintState?.()||fallbackEnergy;
 const heroHitFeedback=createHeroHitFeedback();
 let run=null,realm=null,flight=false,open=false,paused=false,preparingVisit=false,visitNonce=0,W=900,H=600,scale=1,ox=0,oy=0,last=0,popup=null,nonce='',speaker=null,base=null,baseKey='',baseOrigin={x:1900,y:340},hovered=null,walls=[];
 const point=(x,y,h=0)=>({x:ox+(x-y)*36*scale,y:oy+(x+y)*19*scale-h*scale});
 function resize(){pausePainting.invalidate();if(!open)return;const r=canvas.getBoundingClientRect(),d=renderRatio(devicePixelRatio,matchMedia('(pointer:coarse)').matches,r.width,r.height);W=r.width;H=r.height;const width=Math.round(W*d),height=Math.round(H*d);if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;c.setTransform(d,0,0,d,0,0);scale=getScale();}
 new ResizeObserver(resize).observe(canvas);
 function leave(defeated=false,notice=''){if(!open)return;syncRunHeroHealth(run,getState());visitNonce++;preparingVisit=false;if(realm)floorJobs.get(realm.id)?.controller.abort();popup?.close();popup=null;nonce='';held.clear();open=false;animation.stop();overlay.hidden=true;if(!defeated)getState().hp=Math.max(1,run.hp);onClose(defeated);save();notify(notice||(defeated?'Your friend brought you home. Your treasures are safe.':'Back on your island. Your progress is safe.'));}
 function returnToIsland(){
  if(!open)return;if(flight||preparingVisit){leave();return;}
  const result=realmExitResult(getState(),realm.id,run.hero);
  if(result.kind==='return'){
   const path=realmPath(run,result.target);if(!path.length){realmNotice('The entrance path is blocked. Try walking closer.');return;}
   run.target=null;held.clear();paused=false;overlay.querySelector('[data-pause]').textContent='Pause';run.path=path;pendingInteraction={kind:'exit',...result.target};realmNotice(result.message);canvas.focus();return;
  }
  if(result.kind==='invalid'){realmNotice('The treasure could not be claimed. Your progress is unchanged.');return;}
  leave(false,result.message);
 }
 function enter(id){if(open)return false;const s=getState();flight=id==='cloud-sea';realm=flight?null:REALMS.find(r=>r.id===id);tablet.hidden=flight||id!=='sky-seals';if(!flight&&!realm)return false;jump.reset();heroHitFeedback.reset();run=flight?newFlightRun(s):newRealmRun(s,id);run.damageRoll=id=>rareDamage(s,id);run.guard=()=>!flight&&jump.dodging||preview||rareGuard(s);const wallMap=new Map();for(const t of run.layout.tiles)for(const[dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]])if(!run.layout.floor.has(`${t.x+dx},${t.y+dy}`))wallMap.set(`${t.x+dx},${t.y+dy}`,{x:t.x+dx,y:t.y+dy});walls=[...wallMap.values()];open=true;paused=false;pendingInteraction=null;questionOpen=false;question.hidden=true;overlay.querySelector('.realm-speech').hidden=true;overlay.querySelector('.realm-speech strong').textContent='Your friend is listening.';overlay.querySelector('.realm-speech p').textContent='The adventure is paused while you talk.';base=null;baseKey='';held.clear();overlay.hidden=false;const tourButton=overlay.querySelector('[data-tour-speech]');if(tourButton)tourButton.hidden=flight;canvas.setAttribute('aria-label',flight?'Cloud Sea. Click to fly; click a flying creature to attack.':'Adventure map. Click a path to walk; click a creature to attack.');overlay.setAttribute('aria-label',flight?'Cloud Sea sword flight':realm.name+' adventure');overlay.querySelector('strong').textContent=flight?'Cloud Sea · Sword flight':realm.name;overlay.querySelector('[data-pause]').textContent='Pause';onOpen();resize();canvas.focus();last=performance.now();telemetry?.reset(last);if(telemetry)delete canvas.dataset.realmPerformance;
  if(preview&&!flight&&new URLSearchParams(location.search).get('stress')==='ground-gait')previewGroundApproach(run);
  const visit=++visitNonce,preparationStart=last;preparingVisit=!flight;canvas.dataset.realmPreparing=String(preparingVisit);delete canvas.dataset.realmView;if(telemetry)delete canvas.dataset.realmPreparation;
  if(!flight)void prepare(id).then(result=>{if(!open||visit!==visitNonce)return;if(!result){leave(false,'The trail is still loading. Please try again.');return;}base=result.layer;baseOrigin=result.origin;baseKey=result.key;preparingVisit=false;canvas.dataset.realmPreparing='false';if(telemetry)canvas.dataset.realmPreparation=JSON.stringify({id,milliseconds:+(performance.now()-preparationStart).toFixed(1),work:result.work||null});});
  forestFollower.reset();forestPose();feedback.hidden=true;feedbackUntil=0;overlay.querySelector('footer').hidden=flight;overlay.querySelector('[data-action]').disabled=preparingVisit;overlay.querySelector('[data-action]').textContent=flight?'Land on your island':'Opening the trail…';save();animation.start();return true;
 }
 overlay.querySelector('[data-exit]').onclick=returnToIsland;overlay.querySelector('[data-pause]').onclick=()=>{paused=!paused;held.clear();overlay.querySelector('[data-pause]').textContent=paused?'Resume':'Pause';};
 if(preview){const tour=document.createElement('button');tour.textContent='Tour only · accept answer';tour.dataset.tourSpeech='';tour.onclick=()=>{if(open&&!flight){realmSpeak(getState(),realm.id);if(realm.id!=='sky-seals')realmWork(getState(),realm.id,run.hero);closeQuestion();notify('Unsaved scenery tour. No speech or child progress recorded.');}};question.append(tour);}
 const weapon=()=>{const w=currentWeapon(getState());return flight?{...w,kind:'magic',range:5,speed:7}:w;};
 overlay.querySelector('[data-attack]').onclick=()=>{canvas.focus();if(!preparingVisit&&!paused&&!popup)caveAttack(run,weapon());};

 function talk(){if(!getSpeakingAllowed())return;if(!open||flight||realmGuidance(getState(),realm.id,run.hero)?.phase!=='talk')return;const s=getState(),slot=s.backpack?.slot;if(!preview&&!['1','2','3','test'].includes(slot)){realmNotice('Connect your My Room save first.');return;}speaker=REALM_FRIENDS[realm.id];nonce=crypto.randomUUID();const url=new URL(appURL('/labs/companion-help'));for(const[k,v]of Object.entries({place:realm.id,slot:slot||'test',friend:speaker.id,grade:String(s.caveAdventure?.grade||1),nonce,islandOrigin:location.origin,...(preview?{preview:'1'}:{})}))url.searchParams.set(k,v);popup=window.open(beginnerSpeechURL(url.toString(),s),'realm-speech-'+nonce);if(!popup){nonce='';realmNotice('Allow the conversation window and try again.');return;}held.clear();overlay.querySelector('.realm-speech').hidden=false;closeQuestion();}
 overlay.querySelector('.realm-speech button').onclick=()=>{popup?.close();popup=null;nonce='';overlay.querySelector('.realm-speech').hidden=true;canvas.focus();};
 window.addEventListener('message',async event=>{if(!getSpeakingAllowed()&&!await verifySpeakingAllowed())return;if(!open||flight||!speaker||!helpReceipt(event,{popup,nonce,slot:String(getState().backpack?.slot),place:realm.id,friend:speaker.name,preview}))return;if(realmSpeak(getState(),realm.id)){if(realm.id!=='sky-seals')realmWork(getState(),realm.id,run.hero);nonce='';save();onSpoken();overlay.querySelector('.realm-speech strong').textContent='Good plan!';overlay.querySelector('.realm-speech p').textContent='Return here when you are ready to explore.';}});
 function taskAction(){if(!open||preparingVisit||paused||popup||questionOpen)return;canvas.focus();if(flight){leave();return;}const guidance=realmGuidance(getState(),realm.id,run.hero);if(!guidance)return;pendingInteraction=null;run.target=null;held.clear();if(guidance.actionKind==='navigate'||guidance.actionKind==='navigateToFriend'){run.path=realmPath(run,guidance.target);realmNotice(run.path.length?guidance.message:'The path is blocked. Try walking closer.');return;}if(guidance.actionKind==='talk'){showQuestion();return;}if(guidance.actionKind==='claim'||guidance.actionKind==='exit'){returnToIsland();return;}interact({kind:guidance.actionKind==='seal'?'seal':'goal',index:guidance.index,...guidance.target});}
 overlay.querySelector('[data-action]').onclick=taskAction;
 function pick(mx,my){const a=(mx-ox)/(36*scale),b=(my-oy)/(19*scale);return{x:Math.round((a+b)/2),y:Math.round((b-a)/2)};}
 function enemyVisible(enemy){return enemy.hp>0&&Math.hypot(enemy.x-run.hero.x,enemy.y-run.hero.y)<(flight?8:REALM_PATH_SIGHT_RADIUS)&&caveSight(run.hero,enemy,run.layout);}
 function enemyAt(mx,my){return enemyHits.hit(mx,my,enemyVisible);}
 function visibleInteraction(mx,my){
  if(flight)return null;
  const state=getState(),q=normalizeRealmProgress(state.realmProgress),visible=p=>Math.hypot(p.x-run.hero.x,p.y-run.hero.y)<REALM_PATH_SIGHT_RADIUS&&caveSight(run.hero,p,run.layout),direct=realmClickTarget(mx,my,point,scale,realm,q,visible,run.hero,forestPose()?.position);
  if(direct)return direct;
  const g=realmGuidance(state,realm.id,run.hero);if(!g||g.phase==='done')return null;
  const at=g.phase==='talk'?realmFriendPosition(realm,q,run.hero,forestPose()?.position):g.phase==='work'&&realm.id==='waterfall-garden'&&g.step===1?realmGardenPosition(realm):g.target;
  if(!visible(at)||!hitTaskMarker(mx,my,point(at.x,at.y),scale))return null;
  return{...at,kind:g.phase==='talk'?'friend':g.phase==='ready'?'exit':realm.id==='sky-seals'?'seal':'goal',index:g.step};
 }
 canvas.onpointermove=e=>{const r=canvas.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;hovered=enemyAt(mx,my)||null;canvas.style.cursor=hovered||visibleInteraction(mx,my)?'pointer':'crosshair';};
 canvas.onpointerdown=e=>{if(!open||preparingVisit||paused||popup||questionOpen||e.button!==0)return;canvas.focus();const r=canvas.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,interaction=visibleInteraction(mx,my),enemy=enemyAt(mx,my);pendingInteraction=null;if(enemy&&gardenForegroundEnemy(interaction,enemy,realm)){run.target=enemy.id;caveAttack(run,weapon());return;}if(interaction){run.target=null;if(Math.hypot(run.hero.x-interaction.x,run.hero.y-interaction.y)<=1.6)interact(interaction);else{run.path=realmPath(run,interaction);pendingInteraction=interaction;}return;}if(enemy){run.target=enemy.id;caveAttack(run,weapon());return;}run.target=null;run.path=realmPath(run,pick(mx,my));};
 window.addEventListener('keydown',e=>{if(document.querySelector('.beginner-guide[open]'))return;if(cloud||!open||e.target.closest('input,select,textarea')||e.key===' '&&e.target.closest('button'))return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d',' '].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();if(preparingVisit||paused||popup||questionOpen)return;pendingInteraction=null;held.add(e.key.toLowerCase());if(e.key===' '&&!e.repeat)caveAttack(run,weapon());}},true);window.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{held.clear();});
 function ground(){const im=image(realm.floor),key=realm.id+'|'+im.naturalWidth;if(base&&baseKey===key)return true;const cached=floorLayers.get(key);if(cached){base=cached.layer;baseOrigin=cached.origin;baseKey=key;}return !!base;}
 function scene(src,p,width,alpha=1){const im=image(src);if(!im.naturalWidth)return;const w=width*scale,h=w*im.naturalHeight/im.naturalWidth;drawContactShadow(c,{x:p.x,y:p.y+h*.05},width*.25,scale);c.save();c.globalAlpha=alpha;c.drawImage(im,p.x-w/2,p.y-h*.87,w,h);c.restore();}
 function ring(p,color,r=24){c.save();c.strokeStyle=color;c.fillStyle=color+'22';c.lineWidth=2*scale;c.beginPath();c.ellipse(p.x,p.y,r*scale,r*.43*scale,0,0,Math.PI*2);c.fill();c.stroke();c.restore();}
 function tree(p,seed,fade){
  // River banks use mossy stone, not a second copy of the forest's bonsai wall.
  if(realm.id==='waterfall-garden'&&seed%3!==0){const h=point(run.hero.x,run.hero.y);drawLocalOcclusion(c,h,scale,fade,()=>drawCaveRock(c,image(CAVE_ART.rock),p,scale,seed,seed+3,false));return;}
  const im=image('/assets/room/cloudhaven-preview/village-props-v1.png');if(!im.naturalWidth)return;const cell=im.naturalWidth/3,sh=im.naturalHeight/3,index=seed%3===0?1:0,height=(realm.id==='waterfall-garden'?125:155+seed%3*8)*scale,w=height*cell/sh,h=point(run.hero.x,run.hero.y);drawLocalOcclusion(c,h,scale,fade||p.y>h.y&&p.y-180*scale<h.y-45*scale&&Math.abs(p.x-h.x)<90*scale,()=>c.drawImage(sceneryCell(im,{x:index*cell,y:0,w:cell,h:sh},height),p.x-w/2,p.y-height*.94,w,height));
 }
 function render(){const s=getState(),hitTime=performance.now()/1000;heroHitFeedback.observe(run.hp,hitTime);if(preview)canvas.dataset.realmJump=JSON.stringify({height:jump.height,dodging:jump.dodging,ready:jump.ready});ox=W*.5-(run.hero.x-run.hero.y)*36*scale;oy=H*.6-(run.hero.x+run.hero.y)*19*scale;const bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,flight?'#8aafb5':realm.color);bg.addColorStop(1,flight?'#e2e8d5':'#1e3532');c.fillStyle=bg;c.fillRect(0,0,W,H);
  if(flight){for(const[x,y,size]of [[4,20,470],[24,6,300],[18,24,160]])scene(SKY_ART.skyIsland,point(x,y,-120),size,.75);if(!reduced.matches){c.save();for(let i=0;i<4;i++){const x=(i*370+run.clock*8)%(W+350)-150,y=H*.65+i*28;c.save();c.translate(x,y);c.scale(1,.22);const mist=c.createRadialGradient(0,0,4,0,0,190);mist.addColorStop(0,'#e9f4eb66');mist.addColorStop(.5,'#e9f4eb28');mist.addColorStop(1,'#e9f4eb00');c.fillStyle=mist;c.beginPath();c.arc(0,0,190,0,Math.PI*2);c.fill();c.restore();}c.restore();}}
  else if(ground())c.drawImage(base,ox-baseOrigin.x*scale,oy-baseOrigin.y*scale,base.width*scale,base.height*scale);
  if(!flight){drawFloorEdges(c,run.layout.tiles,run.layout.floor,point,scale,W,H);if(!jump.active)drawContactShadow(c,point(run.hero.x,run.hero.y),24,scale);for(const foe of run.enemies)if(enemyVisible(foe))drawContactShadow(c,point(foe.x,foe.y),22,scale,encounterFor(foe)?.flying?24:0);}
  const fxTime=cloud?performance.now()/1000:run.clock;
  if(!cloud)impactLayer.observe(run.enemies,fxTime,weapon());
  if(!flight&&realm.id==='waterfall-garden'){const source=realm.goals[0];drawLakeSurface(c,point(source.x+1,source.y-.5),scale,92,40,31,run.clock,reduced.matches);}if(!flight)drawRealmTrail(c,run,point,scale);const actors=[];if(!flight){for(const p of walls){if(Math.hypot(p.x-run.hero.x,p.y-run.hero.y)>7)continue;if(['mist-trail','waterfall-garden'].includes(realm.id)&&(p.x+p.y)%2!==0)continue;actors.push({depth:p.x+p.y,draw:()=>{const q=point(p.x,p.y);if(realm.id==='mist-trail'||realm.id==='waterfall-garden'&&(p.x+p.y)%4===0)tree(q,p.x+p.y,Math.hypot(p.x-run.hero.x,p.y-run.hero.y)<2);else drawCaveRock(c,image(CAVE_ART.rock),q,scale,p.x,p.y,Math.hypot(p.x-run.hero.x,p.y-run.hero.y)<1.7);}});}const lastGoal=realm.goals.at(-1),q=normalizeRealmProgress(s.realmProgress),finished=q.done.includes(realm.id)||q.runs[realm.id]?.phase==='ready';actors.push({depth:lastGoal.x+lastGoal.y-1,draw:()=>scene(realm.id==='sky-seals'&&finished?'/assets/cultivation/explore-ruins-open-v1.png':realm.scene,point(lastGoal.x,lastGoal.y),realm.id==='waterfall-garden'?340:280)});ring(point(3,17),'#b5dece');}
  enemyHits.clear();for(const e of [...run.enemies,...impactLayer.fading(fxTime)])if(enemyVisible(e)||e.deathAlpha>0&&enemyVisible({...e,hp:1})){const drawEnemy=c=>{
   const p=point(e.x,e.y),size=82*scale,def=encounterFor(e),im=image('/assets/cultivation/cloudhaven-'+e.kind+'-v1.png');
   // Ground actors share the island's authored poses and world-space feet.
   // A paused simulation holds still; elapsed render time cannot walk legs.
   const actor={...e,windup:e.warn,moving:!paused&&!popup&&!questionOpen&&!!e.moving};
   if(e.hp>0&&(cloud?cloudTarget??run.target:run.target)===e.id)drawTargetRing(c,p,82,scale);else if(e.hp>0&&e===hovered)ring(p,'#aedacc');
   if(e.warn>0)ring(p,'#efa37e',33);
   if(def&&im.naturalWidth){c.save();if(e.hitTime)c.filter='brightness(1.2)';drawEncounterBody(c,im,actor,def,p,size,encounterFrame(actor),run.clock);c.restore();}
   drawEnemyHealth(c,{x:p.x,y:p.y-(def?.flying?22*scale:0)},size,scale,e.hp,e.maxHp);
  };actors.push({depth:e.x+e.y,draw:()=>{if(e.hp>0)enemyHits.record(e,c,drawEnemy);else{c.save();c.globalAlpha=e.deathAlpha;drawEnemy(c);c.restore();}}});}
  let gardenReady=false;if(!flight){const q=normalizeRealmProgress(s.realmProgress),a=q.runs[realm.id];for(const [i,g]of realm.goals.entries()){const p=point(g.x,g.y);if(realm.id==='sky-seals'){actors.push({depth:g.x+g.y-.1,draw:()=>drawPictureSeal(c,p,scale,i,i<(a.step||0)||a.phase==='ready'||q.done.includes(realm.id))});if(i===0)actors.push({depth:g.x+g.y-.15,draw:()=>drawSealTablet(c,point(g.x-1,g.y),scale)});}else if(realm.id==='waterfall-garden'&&i===1){const bed=realmGardenPosition(realm),bloom=realmGardenBloom(q);actors.push({depth:bed.x+bed.y-.05,draw:()=>{gardenReady=drawRealmGarden(c,image(REALM_GARDEN_ART),point(bed.x,bed.y),scale,bloom);}});}}}
  if(!flight){const p=realmCompanionPosition(run,forestPose()?.position);actors.push({depth:p.x+p.y,draw:()=>drawCompanion?.(c,point(p.x,p.y),74*scale,run.moving,run.face,run.clock)});const q=normalizeRealmProgress(s.realmProgress),a=q.runs[realm.id],npc=REALM_FRIENDS[realm.id],following=forestPose(),at=realmFriendPosition(realm,q,run.hero,following?.position);actors.push({depth:at.x+at.y,draw:()=>{if(Math.hypot(at.x-run.hero.x,at.y-run.hero.y)>REALM_PATH_SIGHT_RADIUS||!caveSight(run.hero,at,run.layout))return;const im=image(npc.sheet),p=point(at.x,at.y);if(im.naturalWidth){const sw=im.naturalWidth/2,sh=im.naturalHeight/2,frame=following?.frame||0,h=70*scale,w=h*sw/sh;c.save();c.translate(p.x,p.y);if(following?.facing===1)c.scale(-1,1);c.drawImage(im,(frame%2)*sw,Math.floor(frame/2)*sh,sw,sh,-w/2,-h*.95,w,h);c.restore();}c.fillStyle='#fff0b2';c.font=`600 ${Math.max(18,Math.min(27,18*scale))}px Inter, Noto Sans TC, sans-serif`;c.textAlign='center';c.fillText((a.phase==='talk'&&!q.done.includes(realm.id)?'! ':'')+npc.name,p.x,p.y-80*scale);c.textAlign='start';}});}
  // Match the island renderer: never draw a second blade over the rig's grip.
  actors.push({depth:run.hero.x+run.hero.y,draw:()=>{const ground=point(run.hero.x,run.hero.y),p={x:ground.x,y:ground.y-(flight?0:jump.height*scale)},size=132*scale;if(jump.active&&!flight){c.save();c.fillStyle='rgba(17,35,33,.27)';c.beginPath();c.ellipse(ground.x,ground.y,25*scale,8*scale,0,0,Math.PI*2);c.fill();c.restore();}if(flight)drawFlyingSword(c,ground,size,flightHeading(run.facing));c.save();heroHitFeedback.tint(c,hitTime,{reduced:reduced.matches});const drawn=rig(c,p,size,rareArmorLoadout(s),flight?'flight-empty':s.weapon||'practice',flight?false:run.moving&&!jump.active,run.face,run.clock,flight?0:run.attackTime,run.immune>.8?2:0,run.walk,run.facing==='left'||run.facing==='right',{facing:run.facing,running:flight?false:!!run.running,airborne:flight});if(!flight)drawRareEquipment(c,p,size,s,run.facing,run.clock,run.attackTime,run.moving&&!jump.active,run.walk,run.immune>.8?2:0,run.facing==='left'||run.facing==='right',run.face,null,!!drawn&&c.canvas.dataset.bodyAtlasSprite==='true',!!drawn&&c.canvas.dataset.rigHandAsset===s.weapon);c.restore();}});actors.sort((a,b)=>a.depth-b.depth).forEach(a=>a.draw());for(const shot of run.shots)drawSpell(c,point(shot.x,shot.y,35),Math.atan2((shot.dx+shot.dy)*19,(shot.dx-shot.dy)*36),scale,run.clock,flight?'star':shot.weapon.effectStyle||'jade');
  if(!flight)drawRealmFog(c,fogLayer,run,point,scale,W,H);
  impactLayer.draw(c,point,scale,fxTime,p=>enemyVisible({...p,hp:1}));
  drawPlayerOverhead(c,point(run.hero.x,run.hero.y,143+(flight?0:jump.height)),{name:s.backpack?.heroName,hp:run.hp,maxHp:run.maxHp,viewport:{width:W,height:H}});
  // Interaction text belongs above scenery and fog, never behind the avatar.
  if(!flight&&Math.hypot(run.hero.x-3,run.hero.y-17)<3){const p=point(3,17);c.save();c.font=`700 ${13*scale}px Inter, Noto Sans TC, sans-serif`;c.textAlign='center';const text='← Back to island',w=c.measureText(text).width+24*scale;c.fillStyle='#fff6dc';c.strokeStyle='#bda56b';c.lineWidth=1.5*scale;c.beginPath();c.roundRect(p.x-w/2,p.y+28*scale,w,29*scale,10*scale);c.fill();c.stroke();c.fillStyle='#254e43';c.fillText(text,p.x,p.y+47*scale);c.restore();}
  if(!flight){const g=realmGuidance(s,realm.id,run.hero);if(g&&g.phase!=='done'){
   const at=g.phase==='talk'?realmFriendPosition(realm,normalizeRealmProgress(s.realmProgress),run.hero,forestPose()?.position):g.phase==='work'&&realm.id==='waterfall-garden'&&g.step===1?realmGardenPosition(realm):g.target;
   if(at&&Math.hypot(at.x-run.hero.x,at.y-run.hero.y)<REALM_PATH_SIGHT_RADIUS&&caveSight(run.hero,at,run.layout))drawTaskMarker(c,point(at.x,at.y),scale,{label:g.actionLabel,ready:g.phase==='ready',near:Math.hypot(at.x-run.hero.x,at.y-run.hero.y)<3,time:run.clock,reduced:reduced.matches});
  }}
  overlay.querySelector('[data-health]').textContent=`HP ${run.hp} / ${run.maxHp}`;const action=overlay.querySelector('[data-action]'),hint=overlay.querySelector('.realm-objective'),guidance=flight?null:realmGuidance(s,realm.id,run.hero);if(flight){setHintText(hint,'Ride through the clouds. Watch for small flying creatures.');setHintText(action,'Land on your island');}else{setHintText(hint,guidance.message);setHintText(action,guidance.actionLabel);setHintText(overlay.querySelector('[data-step-status]'),{talk:'1 · Make a plan',work:'2 · Help your friend',ready:'3 · Get your gift',done:'✓ Gift collected'}[guidance.phase]);}action.hidden=false;extra.hidden=cloud||flight||getSpeakingAllowed()||guidance?.phase==='talk'||!besideRealmFriend(realm.id,run);action.disabled=preparingVisit||paused||!!popup||questionOpen;const following=forestPose(),npcPoint=!flight&&realmFriendPosition(realm,normalizeRealmProgress(s.realmProgress),run.hero,following?.position),bed=!flight&&realmGardenPosition(realm);canvas.dataset.realmView=JSON.stringify({id:flight?'cloud-sea':realm.id,phase:guidance?.phase,step:guidance?.step,hero:run.hero,hp:run.hp,maxHp:run.maxHp,running:!!run.running,energy:energy().energy,path:run.path.length,target:run.target,goal:flight?run.layout.start:guidance.target,garden:bed?{bloom:realmGardenBloom(s.realmProgress),ready:gardenReady,tile:bed,...point(bed.x,bed.y)}:null,seals:!flight&&realm.id==='sky-seals'?realm.goals.map((g,index)=>({index,label:['Sun','Moon','Star'][index],tile:g,visible:Math.hypot(g.x-run.hero.x,g.y-run.hero.y)<REALM_PATH_SIGHT_RADIUS&&caveSight(run.hero,g,run.layout),...point(g.x,g.y)})):null,friend:!flight?{name:REALM_FRIENDS[realm.id].name,tile:npcPoint,moving:!!following?.moving,frame:following?.frame||0,facing:following?.facing||-1,...point(npcPoint.x,npcPoint.y)}:null,enemies:run.enemies.map(e=>({id:e.id,hp:e.hp,visible:enemyVisible(e),...point(e.x,e.y)}))});
 }
 function enemyMotionSample(){if(preview)canvas.dataset.realmEnemyMotion=JSON.stringify(run.enemies.map(e=>({id:e.id,kind:e.kind,hp:e.hp,tile:{x:e.x,y:e.y},moving:!paused&&!popup&&!questionOpen&&!!e.moving,walk:e.walk||0,frame:groundGaitFrame({...e,moving:!paused&&!popup&&!questionOpen&&!!e.moving}),facing:e.facing,visible:enemyVisible(e),ready:!GROUND_GAIT_ART[e.kind]||!!adventureArtwork.get(GROUND_GAIT_ART[e.kind]),...point(e.x,e.y)})));}
 const animation=createFrameLoop(frame);
 function paintPreparation(){c.fillStyle=realm.color;c.fillRect(0,0,W,H);c.fillStyle='#f9f4df';c.font='600 20px Inter, Noto Sans TC, sans-serif';c.textAlign='center';c.fillText('Opening the trail… '+(floorJobs.get(realm.id)?.progress??0)+'%',W/2,H/2);c.textAlign='start';}
 function frame(ms){
  if(!open)return;if(document.documentElement.dataset.parentSessionPaused==='true'){last=ms;held.clear();telemetry?.suspend(ms);return;}if(syncRunHeroHealth(run,getState()))pausePainting.invalidate();
  if(!feedback.hidden&&ms>=feedbackUntil)feedback.hidden=true;
  if(preparingVisit){last=ms;held.clear();telemetry?.suspend(ms);if(!document.hidden){paintPreparation();overlay.querySelector('.realm-objective').textContent='Getting the path ready. Your adventure is safe.';}return;}
  if(document.hidden){last=ms;held.clear();telemetry?.suspend(ms);return;}if(!frameReady(ms,last)){return;}if(!pausePainting.shouldPaint(paused)){last=ms;telemetry?.suspend(ms);return;}const rawFrame=ms-last,dt=Math.min(.05,rawFrame/1000)||.016;last=ms;
  if(popup?.closed){popup=null;nonce='';overlay.querySelector('.realm-speech').hidden=true;}const measuring=!!telemetry&&!paused&&!popup&&!questionOpen,cpuStart=measuring?performance.now():0;
  if(!paused&&!popup&&!questionOpen&&!document.hidden){if(!flight)jump.step(dt);const l=held.has('arrowleft')||held.has('a'),r=held.has('arrowright')||held.has('d'),u=held.has('arrowup')||held.has('w'),d=held.has('arrowdown')||held.has('s'),dx=Number(r)-Number(l)+Number(d)-Number(u),dy=Number(l)-Number(r)+Number(d)-Number(u);const input=dx||dy?{x:dx,y:dy}:null;if(flight)caveStep(run,dt,weapon(),input);else{stepRealmMovement(run,energy(),dt,weapon(),input,false);}if(pendingInteraction&&!run.path.length&&Math.hypot(run.hero.x-pendingInteraction.x,run.hero.y-pendingInteraction.y)<=1.6){const action=pendingInteraction;pendingInteraction=null;interact(action);}for(const event of run.events.splice(0)){if(event.name.startsWith("death:"))onDefeat();if(event.weapon)sounds.play(weaponCue(event.weapon,event.name));else if(event.name.includes(':')){const[action,kind]=event.name.split(':');sounds.play(`creature:${kind}:${action}`);}else sounds.play(event.name);}if(run.hp<=0){leave(true);return;}}
  if(!flight&&realm.id==='mist-trail'){const progress=normalizeRealmProgress(getState().realmProgress);forestFollower.step(run,progress.done.includes(realm.id)?'done':progress.runs[realm.id]?.phase||'talk',dt,{paused:paused||!!popup||questionOpen});}
  const renderStart=measuring?performance.now():0;render();enemyMotionSample();if(measuring&&!paused&&!popup&&!questionOpen){const sample=telemetry.add(ms,rawFrame,renderStart-cpuStart,performance.now()-renderStart);if(sample)canvas.dataset.realmPerformance=JSON.stringify({id:flight?'cloud-sea':realm.id,...sample});}else telemetry?.suspend(ms);
 }
 const cloudCasts=combatDisplay({duration:.35});let castClock=null,cloudTarget=null;
 function applyCloudView(view,resetCombat=false){
  if(!view?.realm){if(cloud){cloud=false;open=false;setPocket(false);impactLayer.reset();cloudTarget=null;visitNonce++;overlay.hidden=true;}return;}
  const opening=!cloud||realm?.id!==view.id;
  cloud=true;open=true;flight=false;realm=REALMS.find(r=>r.id===view.id);
  if(opening){cloudCasts.accept([],0,()=>false);castClock=null;}if(castClock!==view.run.clock){castClock=view.run.clock;cloudCasts.accept([],performance.now(),()=>false,null,view.run.enemies);}
  const layout=opening?realmLayout(realm.id):run.layout;
  run={...view.run,layout,discovered:new Set(view.run.discovered)};
  if(opening||resetCombat){heroHitFeedback.observe(run.hp,performance.now()/1000,{reset:true});impactLayer.reset();cloudTarget=null;swingUntil=0;}
  impactLayer.observe(run.enemies,performance.now()/1000,weapon(),(e,w)=>{if(enemyVisible({...e,hp:1}))playCombatContact(sounds,e,w);});
  if(cloudTarget&&!run.enemies.some(e=>e.id===cloudTarget&&e.hp>0))cloudTarget=null;
  if(opening){overlay.hidden=false;paused=false;preparingVisit=true;questionOpen=false;question.hidden=true;held.clear();base=null;baseKey='';tablet.hidden=realm.id!=='sky-seals';overlay.querySelector('strong').textContent=realm.name;overlay.querySelector('footer').hidden=false;overlay.querySelector('.realm-speech').hidden=true;
   const boundary=new Map();for(const p of layout.tiles)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=p.x+dx,y=p.y+dy;if(!layout.floor.has(x+','+y))boundary.set(x+','+y,{x,y});}walls=[...boundary.values()];forestFollower.reset();resize();canvas.focus();
   const token=++visitNonce;void prepare(realm.id).then(result=>{if(!cloud||visitNonce!==token)return;if(result){base=result.layer;baseOrigin=result.origin;baseKey=result.key;}preparingVisit=false;});
  }
 }
 function cloudHit(event){const rect=canvas.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;const foe=enemyAt(x,y);return foe?{kind:'cave_attack',target:foe.id}:{kind:'realm_walk',...pick(x,y)};}
 let swingUntil=0,swingAim=null;
 function previewSwing(actor){if(!cloud||!run)return;cloudTarget=actor?.id??null;swingAim=attackAim(run.hero,actor,run.facing,run.face);swingUntil=performance.now()+480;}
 function paintOnline(){if(!cloud)return;if(preparingVisit){paintPreparation();return;}const now=performance.now(),left=swingUntil-now,previous=run;run={...previous,enemies:previous.enemies.map(e=>{const pose=cloudCasts.actor(e,now);return {...pose,hitTime:Math.max(pose.hitTime||0,impactLayer.hurt(e.id,now/1000))};}),...(swingAim&&left>0?{moving:false,facing:swingAim.facing,face:swingAim.face,attackTime:.7*left/480}:{})};try{render();}finally{run=previous;}}
 return{applyCloudView,cloudHit,previewSwing,paintCloudView:paintOnline,syncHealthToWorld:()=>open&&syncRunHealthToWorld(run,getState()),enter,prepare,isOpen:()=>open,fighting:()=>!!run?.strike?.target||heroHitFeedback.sample(performance.now()/1000)?.kind==='hurt',simulationPaused:()=>preparingVisit||paused||!!popup||questionOpen,flight:()=>flight};
}
