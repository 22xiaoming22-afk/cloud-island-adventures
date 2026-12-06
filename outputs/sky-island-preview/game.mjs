import {createPlaytimeReporter} from './rig/playtimeReporter.mjs';
import {islandHouseView} from './rig/islandHouseView.mjs';
import {createActivityReporter,islandActivityArea} from './rig/activityReporter.mjs';
import {maxHeroHp} from './rig/speakingHealth.mjs';
import {mountLearningHealth,syncActiveSceneHealth} from './rig/heroHealth.mjs';
import {sceneryCell,sceneryVisible} from './rig/scenerySprites.mjs';
import {christmasTreeActor,cloudChristmasTree} from './rig/christmasTree.mjs';
import {prepareCreatureFrames} from './rig/creatureFrameIsolation.mjs';
import {prepareFlyingCreatures} from './rig/flyingAnimation.mjs';
import {recoverEnemy} from './cave/enemyRecovery.mjs';
import {retreatProtected} from './rig/combatBoundary.mjs';
import {claimSkyReward} from './rig/coastalWildlife.mjs';
import {drawSkyThreats} from './rig/skyCombatView.mjs';
import {drawLocalOcclusion,drawLocalOcclusionSprite,prepareLocalOcclusion} from './rig/localOcclusion.mjs';
import {describeBuildSelection,mountBuildingEditor,mountBuildingConfirmation} from './rig/buildingEditor.mjs';
import {parentText} from './rig/parentTranslations.mjs';
const parentPrompt=text=>parentText(text,document.querySelector('#panel-settings')?.lang||'zh-Hant');
import {homeGroup as buildHomeGroup} from './house-layout.mjs';
import {decorateLandmarkButton,updateLandmarkButton} from './rig/landmarkCards.mjs';
import {performanceSession} from './rig/performanceSession.mjs';
import {hintDuration,setHintText} from './rig/hintPresentation.mjs';
import {islandFlowerActor,prepareIslandFlowers} from './rig/islandTaskFlowers.mjs';
import {projectedVisible,roofVisible,actorVisible} from './rig/viewCulling.mjs';
import {createGroundFollower} from './rig/groundFollower.mjs';
import {createProgressiveGround} from './rig/progressiveGround.mjs';
const stepGroundFollower=createGroundFollower();
import {mountBuddyRequests} from './rig/buddyRequestUI.mjs';
import {mountSpeakingInvitation} from './rig/speakingInvitationUI.mjs';
import {mountSpeakingCheckpoint} from './rig/speakingCheckpointUI.mjs';
import {captureBossReward,bossVictoryOutcome,mountBossOutcome} from './rig/bossOutcome.mjs';
import {observeHits} from './rig/hitEvents.mjs';
import {normalizeBuddyRequests,beginBuddyRequest} from './rig/buddyRequests.mjs';
import {renderRatio,firstNightUnlocked,frameReady} from './rig/playability.mjs';
import {canAttackTarget,attackPositions} from './rig/targetApproach.mjs';
import {drawQuestBridge} from './rig/questBridge.mjs';
import {villageDecor,decorNames,drawVillageDecor} from './rig/villageDecor.mjs';
import {taskWorldDone,ISLAND_TASKS,prepareOutdoorSites} from './rig/islandTasks.mjs';
import {bindAttackButton,isGameplaySpace} from './rig/combatInput.mjs';
import {mountTouchPilot} from './rig/touchPilot.mjs';
let equipmentQueue=null;
import {weaponFeel,strikeEvents} from './rig/weaponFeel.mjs';
import {weaponCue,drawWeaponImpact,effectFor} from './rig/weaponEffects.mjs';
import {attackMovement,createAttackBuffer,interruptAttack,advancePath} from './rig/combatControl.mjs';
import {attackAim,chooseAttackTarget,updateStrikeAim} from './cave/combatAim.mjs';
import {HERO_PACE,TILE_STEP_MS} from './rig/steering.mjs';
import {combatParticipants,attackPreparation} from './rig/combatPressure.mjs';
import {stepWildBehavior} from './rig/wildBehavior.mjs';
import {GROUND_GAIT_ART,groundGaitFrame,prepareGroundGait} from './rig/groundCreatureGait.mjs';
import {nearHome,clearHomeVisitors} from './rig/homeSafety.mjs';
import {registerNpcScene} from './rig/islandTaskNpcView.mjs';
import {followerTrail} from './rig/followerTrail.mjs';
import {starterSkyPatrols} from './rig/starterFriends.mjs';
let homeSafetyDue=0;
import {selectedInteraction,drawInteractionSelection} from './rig/objectSelection.mjs';
import {pickInteraction,drawHoverInteraction} from './rig/hoverInteraction.mjs';
import {createSpritePicker} from './rig/spritePicking.mjs';
import {createPreparedEquipment} from './rig/preparedEquipment.mjs';
import {createQuietAutosave} from './rig/quietAutosave.mjs';
import {createBuildingSurfaces} from './rig/buildingSurfaces.mjs';
const buildingSurfaces=createBuildingSurfaces();
import {compactSceneArt} from './rig/compactSceneArt.mjs';
import {createMotionHistory,tileCoordinates} from './rig/frameScratch.mjs';
const motionHistory=createMotionHistory();
import {createSceneReturn} from './rig/sceneReturn.mjs';
import {sprintState} from './rig/sprint.mjs';
import {createJumpMotion} from './rig/jumpMotion.mjs';
import {mountHomeAdventure} from './rig/homeAdventureUI.mjs';
import {stepHomeCare,homeGatheringSpot,stepGatheringGrace,provokeGathering} from './rig/homeAdventure.mjs';
import {createHomeGathering,drawHomeGift,drawGatheringCalm,hitHomeGift,giftArt,giftName} from './rig/homeGathering.mjs';
import {missingMaterials,missingText} from './rig/homeBuilding.mjs';
import {drawSpell,spellStyle,drawMeleeTrace,drawGroundSwingTrace} from './rig/spellArt.mjs';
import {drawRibbonFlight,drawTargetRing,isSelectedEnemy} from './rig/ribbonCombat.mjs';
import {createCombatMusic,mountMusic,sceneMusicPhase} from './rig/music.mjs';
import {heroDrawSize,ISLAND_HERO_BASE_SIZE,ISLAND_HERO_DISPLAY_MULTIPLIER,islandViewportZoom} from './rig/heroSize.mjs';
import {isClearedMeadowTree,isLiveIslandObject} from './rig/meadowTrees.mjs';
import {openHomeEscape,recoverAtHome} from './rig/homeExit.mjs';
import {drawCampfire} from './rig/campfire.mjs';
import {mountBuildingActions} from './rig/buildingActions.mjs';
import {enemyHitReaction,enemyPreparation} from './cave/combatRecovery.mjs';
import {startRecoil,stepRecoil,drawHeroVitals} from './rig/combatFeedback.mjs';
import {createHeroHitFeedback} from './rig/heroHitFeedback.mjs';
import {refillParentResources} from './rig/parentResources.mjs';
import {SAVE_KEY,readSave,encodeSave,decodeSave,decodeSlotBackup} from './persistence.mjs';
import {prepareSlot,setIncomingBackpack} from './rig/slotStorage.mjs';
import {openIslandStore} from './rig/asyncIslandStorage.mjs';
import {prepareLocalOrigin} from './rig/localOrigin.mjs';
import {activeOnlineWorld,displayCheckpoint} from './rig/onlineWorld.mjs';
import {actorFrames} from './rig/groundMotion.mjs';
import {combatDisplay} from './rig/combatDisplay.mjs';
import {createImpactLayer,playCombatContact} from './rig/impactLayer.mjs';
import {mountWorldInput} from './rig/worldInput.mjs';
import {CAVES as onlineCaves} from './cave/caveContent.mjs';
const cloudWorld=activeOnlineWorld();
const cloudAccountId=cloudWorld?.current()?.accountId;
const cloudVocabularyScope=()=>onlineVocabularyScope(cloudAccountId);
if(!cloudWorld&&!await prepareLocalOrigin())await new Promise(()=>{});
import {weapons,weaponMenuEntries,gearCatalog,syncRoomWeapon,currentWeapon,makeProjectile,stepProjectile,inRange,canEquip,canWear,equipGear,normalizeLoadout} from './equipment.mjs';
import {isActiveGear,isReleasedGear} from './rig/archivedGear.mjs';
import {createAdventureRig} from './rig/adventureRig.mjs';
import {prepareRig} from './rig/rigPreparation.mjs';
import {prepareSceneSprites} from './rig/sceneSpriteWarmup.mjs';
import {createRenderHeartbeat} from './rig/renderHeartbeat.mjs';
import {locomotionFacing} from './rig/directionalLocomotion.mjs';
import {adventureArtwork} from './rig/decodedArtwork.mjs';
import {warmIslandEntrances} from './rig/islandEntranceArt.mjs';
import {actionPose} from './rig/adventureMotion.mjs';
import {createEntryGate} from './rig/entryGate.mjs';
import {islandMetrics,slowLoadMs} from './rig/opsMetrics.mjs';
import {gateDirection,gateLayout,houseDoorBase,homeDoorApproach,homeDoorId,pickHomeDoor} from './rig/gates.mjs';
import {wallEndpoints,wallTransform} from './rig/walls.mjs';
import {mountBackpack} from './backpack-ui.mjs';
import {mountAdventureLevel} from './rig/adventureLevel.mjs';
let updateAdventureLevel=()=>{},updateLearningHealth=()=>{};
import {organizeInterface} from './layout.mjs';
import {mountBeginnerSupport} from './rig/beginnerSupport.mjs';
import {mountGuidedAdventure} from './rig/guidedAdventureUI.mjs';
import {starterTools} from './cave/starterJourney.mjs';
import {mountStarterIsland} from './rig/starterIslandUI.mjs';
import {mountSpeakingLevel} from './rig/speakingLevelUI.mjs';
import {mountParentSettings} from './rig/parentSettings.mjs';
import {mountBuildingCatalog} from './rig/buildingCatalog.mjs';
import {createSpiritSkills} from './spirit-abilities.mjs';
import {createCharmRuntime} from './charm-effects.mjs';
import {encounters,encounterFor,shielded,stepEncounters,rematch,clearStormhornThreats as clearBossThreats,encounterShots,restoreEncounterShots} from './rig/encounters.mjs';
import {clearSummons,isSummoner,summonerState} from './rig/summoners.mjs';
import {drawSummonedArrival,drawSummonedTag,summonedRenderSize} from './rig/summonerView.mjs';
function clearOutdoorThreats(state){clearBossThreats(state);clearSummons(state);}
let summoningSuspended=false;
import {mountStormhornHud,stormhornKind} from './rig/stormhornView.mjs';
import {drawEncounter,drawEncounterWarnings,mountFieldGuide} from './rig/encounterView.mjs';
import {updateCreatureFacing,prepareEncounterArtwork} from './rig/encounterPose.mjs';
import {bindDefense,gateOpen,structureMax} from './rig/fortifications.mjs';
import {mountFortifications,drawGateLeaves,drawBuildingCondition} from './rig/fortificationView.mjs';
import {raidPlan} from './rig/raidPlan.mjs';
let updateFieldGuide=()=>{},updateFortifications=()=>{},updateBuildingCatalog=()=>{},updateStormhorn=()=>{};
let topologyCache=null,blueprintPreviewCache=null;
function buildingTopology(){if(topologyCache?.state===s&&topologyCache.tiles===s.tiles&&clock-topologyCache.at<.2)return topologyCache;const levels=new Map(),homes=connectedHomes(s);for(const h of homes)for(const k of h.group)levels.set(k,s.homestead?.homes?.[h.id]?.floors||1);return topologyCache={state:s,tiles:s.tiles,at:clock,levels,homes,roofs:roofGroups(s)};}
function planPreview(){const key=`${blueprint}:${hover.x},${hover.y}:${rotation}:${s.creative}:${JSON.stringify(s.materials)}`;if(blueprintPreviewCache?.state===s&&blueprintPreviewCache.tiles===s.tiles&&blueprintPreviewCache.key===key)return blueprintPreviewCache.result;const result=previewBlueprint(s,blueprint,hover.x,hover.y,rotation);blueprintPreviewCache={state:s,tiles:s.tiles,key,result};return result;}
import {stepCreatureLife,idleBreath} from './creature-life.mjs';
import {createSound} from './sound.mjs';
import {createCreatureAudio} from './rig/audioLibrary.mjs';
import {mountSpirits} from './spirits-ui.mjs';
import {SKY_ART,drawSkyBackdrop,drawSkyDistance,islandContours,traceIslandContour,drawOrganicCliffs} from './rig/skyScenery.mjs';
import {mountCaveAdventure,CAVE_ENTRANCE_SEARCH_RADIUS} from './cave-ui.mjs';
import {mountCompanionHelp} from './companion-help.mjs';
import {mountIslandTasks,prepareLostPup} from './rig/islandTaskUI.mjs';
import {mountQuestBoard} from './rig/questBoardUI.mjs';
import {mountRealms} from './rig/realmUI.mjs';
import {createSpiritEncounter,onlineVocabularyScope} from './rig/spiritVocabulary.mjs';
import {mountConnectedTrail} from './rig/connectedTrailReview.mjs';
import {mountSnowIsland} from './rig/snowIslandUI.mjs';
import {flightSwordFit,drawMountedSword} from './rig/starSwordSide.mjs';
import {drawFlightAttack,warmFlightAttack,groundToolPose} from './rig/flightAttackArt.mjs';
import {flightTurnFrame} from './rig/flightTurn.mjs';
import {mountRareGear,drawRareEquipment,drawFlyingSword,hasWaterwardArmor,rareArmorLoadout} from './rig/rareGearUI.mjs';
import {flightState,startIslandFlight,landIslandFlight,safeFlightSave,stepIslandFlight,flightBounds,positionSkyCreatures,ensureSkyPatrols,isFlightShore,shouldAutoLand,stepSkyCreatures,queueSkyRespawn,nearestSkyTarget,withinSkyReach,predictFlightDisplay,createFlightPresentation} from './rig/islandFlight.mjs';
import {addWildPacks} from './rig/wildPacks.mjs';
import {drawEnemyHealth} from './rig/enemyHealth.mjs';
import {rareDamage} from './rig/realmState.mjs';
import {FLIGHT_REAR_OUTFITS,registerIdleRear} from './rig/flightArtwork.mjs';
const islandFlight=flightState();
const flightPresentation=createFlightPresentation();
let realmUI=null,snowUI=null,connectedTrail=null,updateRareGear=()=>{},pendingRealm=null;
import {drawLakeSurface} from './rig/lakeSurface.mjs';
import {drawContactShadow} from './rig/artPolish.mjs';
let islandTasks=null;
let questBoard=null;
let checkpointDefeats=0;
function checkpointDefeat(){if(!s.creative)checkpointDefeats++;}
let bossOutcomeUI=null,speakingInvitation=null,speakingCheck=null,releaseHitObserver=null,pendingBossOutcome=null,beginnerUI=null,guidedUI=null;
function interactionModalOpen(ignoreSpeakingCheck=false){return !!(saveBusy||questBoard?.isOpen()||bossOutcomeUI?.isOpen()||beginnerUI?.isOpen()||guidedUI?.isOpen()||!ignoreSpeakingCheck&&speakingCheck?.blocking());}
function bindHitFeedback(){pendingBossOutcome=null;releaseHitObserver?.();releaseHitObserver=observeHits(s,{before:(o,state)=>captureBossReward(state,o),after:(before,o,state)=>{const outcome=bossVictoryOutcome(before,state,o);if(outcome&&!bossOutcomeUI?.showVictory(outcome))pendingBossOutcome={state,value:outcome};}});}
function showPendingBossOutcome(){if(pendingBossOutcome&&pendingBossOutcome.state!==s)pendingBossOutcome=null;if(pendingBossOutcome&&bossOutcomeUI?.showVictory(pendingBossOutcome.value))pendingBossOutcome=null;}
let questBoardDue=0;
function taskBoardAllows(kind){const current=questBoard?.current();return !current||current.kind===kind;}
let companionHelp=null;
let buddyRequests=null;
let caveUI=null,caveSaveAt=0;
function nearIslandEdge(p){return isFlightShore(p,land)&&!blocked(s,Math.round(p.x),Math.round(p.y));}
function enterRealm(id){if(!starterTools(s).fight){message("Let’s help our island friends first.");return false;}if(islandFlight.active){message('Land on the island first.');return false;}if(id==='snow-island')return snowUI.enter();setMode('explore');const t=ISLAND_TASKS.find(t=>t.id===id);if(!t)return false;void realmUI.prepare(id);if(Math.hypot(s.hero.x-t.x,s.hero.y-t.y)<4)return realmUI.enter(id);const goals=[];for(let dx=-3;dx<=3;dx++)for(let dy=-3;dy<=3;dy++)if(Math.hypot(dx,dy)<3.8&&!blocked(s,t.x+dx,t.y+dy))goals.push({x:t.x+dx,y:t.y+dy});const result=routeToAny(s,s.hero,goals);target=null;if(!result.found){pendingRealm=null;message('Clear a path near the entrance first.');return false;}path=result.path;pendingRealm=id;message('Follow the path to '+t.name+'.');return true;}
function beginIslandFlight(){if(!starterTools(s).flight){path=[];message('Let’s help a friend first.');return;}if(!startIslandFlight(islandFlight,s.hero))return;flightImpact.reset();clearOutdoorThreats(s);positionSkyCreatures(islandFlight,land,WORLD_WIDTH,WORLD_HEIGHT);path=[];target=null;pendingRealm=null;keys.clear();attackBuffer.clear();strike=null;spells=[];cooldown=0;attackTime=0;flyButton.textContent='Land on the island';landButton.hidden=false;const shortcut=document.querySelector('.stage>.pocket-flight');if(shortcut)shortcut.textContent='Land';$('region-name').textContent='CLOUD SEA · SWORD FLIGHT';trailMenu.open=false;islandTasks?.update();canvas.focus();message('Sword flight! Click to fly. Click a flying creature to attack.');}
function finishIslandFlight(auto=false,defeated=false){const goal=islandFlight.goal;if(!landIslandFlight(islandFlight,s.hero,(x,y)=>!blocked(s,x,y)))return;path=auto===true&&goal&&!blocked(s,goal.x,goal.y)?route(s,s.hero,goal):[];target=null;if(auto!==true)keys.clear();strike=null;attackTime=0;s.fox.x=s.hero.x-1;s.fox.y=s.hero.y;flyButton.textContent='Ride a flying sword';landButton.hidden=true;const shortcut=document.querySelector('.stage>.pocket-flight');if(shortcut)shortcut.textContent='Sword flight';explorationKey='';updateExploration();if(defeated){islandFlight.landing=0;islandFlight.attackers=[];islandFlight.shots=[];recoverLocalHero();saveWorld(true);message('Cloud Fox brought you home. Your bag is safe.');return;}saveWorld(true);message(auto===true?'Back inland. Walking again!':'Landed safely. Your island is unchanged.');}
function attackFlyingCreature(foe){
 if(islandFlight.cooldown||defense.paused)return;
 const o=withinSkyReach(s.hero,foe)?foe:null;
 islandFlight.target=o?.id??null;target=o;
 islandFlight.cooldown=.8;attackTime=.7;
 const weapon=currentWeapon(s),aim=attackAim(s.hero,o,heroLocomotion.facing,face);
 strike={aim,obj:o,weapon,flightFrom:heroLocomotion.facing,flightFace:face};
 heroLocomotion.facing=aim.facing;face=aim.face;sounds.play(weaponCue(weapon,'release'));
 if(!o)return;
 flightImpact.observe(islandFlight.foes,clock,weapon);o.hp=Math.max(0,o.hp-rareDamage(s,weapon.id));o.hitTime=.3;flightImpact.observe(islandFlight.foes,clock,weapon,(e,w)=>playCombatContact(sounds,e,w));if(!o.hp){queueSkyRespawn(o);checkpointDefeat();islandFlight.target=null;target=null;const reward=claimSkyReward(s,o);updateUI();if(reward)message(reward);saveWorld(true);}}
function tickIslandFlight(dt){if(document.hidden||defense.paused){keys.clear();return;}clock+=dt;attackTime=Math.max(0,attackTime-dt);cooldown=Math.max(0,cooldown-dt);equipmentQueue?.flush();hurt=Math.max(0,hurt-dt);const sx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),sy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0),event=stepIslandFlight(islandFlight,s.hero,dt,{x:sx+sy,y:sy-sx},WORLD_WIDTH,WORLD_HEIGHT);if(event.dx||event.dy){face=stableFacing(event.dx,event.dy,face);heroLocomotion.facing=locomotionFacing(event.dx,event.dy,heroLocomotion.facing);flightPresentation.steer(heroLocomotion.facing);}if(shouldAutoLand(islandFlight,s.hero,land)){finishIslandFlight(true);return;}if(event.hurt&&!s.creative){applyIslandHit(charmRuntime.block(s));hurt=1.5;updateUI();if(s.hp<=0){finishIslandFlight(false,true);return;}}
 advanceDefense(s,defense,dt,{heroAway:true});stepHomes(s,dt);camera.x+=(s.hero.x-camera.x)*Math.min(1,dt*6);camera.y+=(s.hero.y-camera.y)*Math.min(1,dt*6);ox=W*.5-(camera.x-camera.y)*35*zoom;oy=H*.57-(camera.x+camera.y)*18*zoom;for(const e of weaponImpacts)e.life-=dt;for(let i=weaponImpacts.length-1;i>=0;i--)if(weaponImpacts[i].life<=0)weaponImpacts.splice(i,1);if(clock>caveSaveAt){autosave?.request();caveSaveAt=clock+5;}if(clock>toastUntil)$('toast').style.opacity='0';}
import {syncParty} from './spirits.mjs';
import {mountHomestead} from './homestead-ui.mjs';
import {mountEarnings} from './economy.mjs';
import {blueprints,blueprintCost,previewBlueprint,buildBlueprint,stepHomes,interactHome} from './building.mjs';
import {buildRestriction} from './world.mjs';
import {hasConstructionUndo,constructionEdit,undoConstruction,placeConstruction,moveConstruction,turnConstruction,removeConstruction} from './construction.mjs';
import {planLakeCleanup,lakeCleanupSlot,lakeSlotLabel} from './rig/lakeCleanup.mjs';
import {wallDirections,roofGroups,connectedHomes} from './house-layout.mjs';
import {combatFrame,atlasRect,creatureKinds,usesEquipmentRig,drawIceFlight,drawIceBurst,drawWindFlight,drawCreatureCombat,prepareCreatureCombatArt,WALK_SPEED,locomotionSpeed,gaitContact,stableFacing,turnPose,occlusionAlpha} from './animation.mjs';
import {walkingFrame} from './rig/adventureMotion.mjs';
import {warmWoodenSwordFrames,woodenSwordArtworkMatches} from './rig/woodenSwordFrames.mjs';
import {drawPaintedGear,warmPaintedGear} from './rig/paintedGearFrames.mjs';
import {usesSharedSwordAction} from './rig/starSwordSide.mjs';
import {sharedWalkFamily} from './rig/sharedWeaponWalk.mjs';
import {createAttackRenderMode,ONLINE_GROUND_SWING_SECONDS} from './rig/attackRenderMode.mjs';
import {fresh,land,blocked,collisionSnapshot,route,routeToAny,hit,terrain,destinations,defenseState,readyForNight,advanceDefense,WORLD_WIDTH,WORLD_HEIGHT,landmarks,regionAt,regionColors,nearestLandmark,inspectLandmark,normalizeExploration,scenery} from './world.mjs';
const canvas=document.querySelector('#world'),$=id=>document.getElementById(id);let ctx=canvas.getContext('2d');
const enemyHits=createSpritePicker();
function setCanvasDiagnostic(name,value){if(canvas.dataset[name]!==value)canvas.dataset[name]=value;}
canvas.addEventListener('pointerdown',e=>{if(!islandFlight.active||e.button!==0)return;e.preventDefault();e.stopImmediatePropagation();canvas.focus();const r=canvas.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;const picked=enemyHits.hit(mx,my,o=>o.hp>0&&islandFlight.foes.includes(o));if(picked){attackFlyingCreature(picked);}else{const p=tileAt(mx,my);if(flightBounds(p,WORLD_WIDTH,WORLD_HEIGHT)){islandFlight.goal=p;islandFlight.target=null;target=null;}}},true);
const entryGate=createEntryGate(performance.now()),sceneLoads=[],backgroundSceneJobs=[];
const insightsEnabled=document.documentElement.dataset.opsInsights==='true';
let islandArrival=false,islandMilestone=false,caveOpenedAt=null,caveSlow=false;
function noteIslandMilestones(){
 if(!insightsEnabled||islandMilestone||tourPoint||!entryGate.ready)return;
 const reporter=islandMetrics();
 if(!islandArrival){islandArrival=true;reporter.capture('journey_island','first');}
 if(!s.creative&&s.gathered>=5){islandMilestone=true;reporter.capture('journey_task','first');}
}
const entryScreen=document.getElementById('island-opening')||document.createElement('div');entryScreen.className='entry-screen';entryScreen.setAttribute('role','status');if(!entryScreen.childElementCount)entryScreen.innerHTML='<strong>Opening island…</strong><progress aria-label="Opening island" max="100" value="35"></progress><b data-entry-percent aria-live="off">35%</b><span></span><button type="button" hidden>Try again</button>';
const entryMeter=entryScreen.querySelector('progress'),entryPercent=entryScreen.querySelector('[data-entry-percent]');
function showEntryPercent(value){
 if(entryMeter.value===value)return;
 entryMeter.value=value;entryPercent.textContent=value+'%';
}
document.body.append(entryScreen);entryScreen.querySelector('button').onclick=()=>location.reload();
let returnPreparation=null,returnWork=null;
function beginSceneReturn(work){showEntryPercent(0);returnPreparation=createSceneReturn(performance.now());returnWork=work;keys.clear();attackBuffer.clear();entryScreen.classList.add('return-preparation');entryScreen.querySelector('strong').textContent='Going home…';entryScreen.querySelector('span').textContent='Getting your island ready.';entryScreen.querySelector('button').hidden=true;document.body.append(entryScreen);}
function recoverLocalHero(){
 recoverAtHome(s);
 camera={...s.hero};path=[];target=null;pendingHome=null;pendingRealm=null;
 keys.clear();attackBuffer.clear();strike=null;attackTime=0;jump.reset();
 homesUI?.applyLocation();updateUI();
}
function closeAdventureScene(defeated,refresh){
 if(defeated){recoverLocalHero();refresh();return;}
 beginSceneReturn(refresh);
}
// A loading overlay blocks pointer input; this capture guard also prevents
// keyboard actions and shortcuts before a restored scene is safe to play.
document.addEventListener('keydown',event=>{if((!entryGate.ready||returnPreparation)&&!event.target.closest('.entry-screen')){event.preventDefault();event.stopImmediatePropagation();}},true);
// Optional scene tour is explicitly save-free, for checking art without
// moving a child's character or overwriting the existing island.
const tourName=new URLSearchParams(location.search).get('tour'),tourPoint=Object.hasOwn(destinations,tourName)?destinations[tourName]:ISLAND_TASKS.find(t=>t.art&&t.id===tourName)||null;
const woodenChopTour=!!tourPoint&&!cloudWorld&&new URLSearchParams(location.search).get('preview')==='knight';
if(tourPoint&&new URLSearchParams(location.search).has('rig-audit'))canvas.dataset.rigAudit='true';
const attackBuffer=createAttackBuffer();
let s=fresh(),mode='explore',tool=null,rotation=0,path=[],target=null,hover=null,keys=new Set(),last=0,clock=0,cooldown=0,hurt=0,attackTime=0,particles=[],hideRoofs=false,toastUntil=10,face=1,W=1100,H=800,zoom=1,ox=0,oy=0,aimPreviewFrozen=false;
const jump=createJumpMotion(),heroHitFeedback=createHeroHitFeedback();
const hitTime=()=>performance.now()/1000;
let heroHitPosition=null,strike=null,onlineBattleScene=null,onlineBattleUntil=0;
const combatMusic=createCombatMusic();
function musicScene(){
 if(snowUI?.isOpen())return snowUI.isIndoor()?'snow-hall':'snow';
 if(caveUI?.isOpen())return 'cave';
 if(realmUI?.isOpen())return 'realm';
 return islandFlight.active?'sky':'island';
}
function musicPhase(){
 const scene=musicScene();
 const background=sceneMusicPhase({snow:scene==='snow'||scene==='snow-hall',indoor:scene==='snow-hall',cave:scene==='cave',phase:defense.phase});
 const inBattle=scene==='cave'?caveUI.fighting():scene==='realm'?realmUI.fighting():scene==='snow'||scene==='snow-hall'?snowUI.fighting():
  (attackTime>0&&(strike?.obj?.type==='slime'||scene==='sky'&&!!islandFlight.target))||heroHitFeedback.sample(hitTime())?.kind==='hurt';
 const onlineAttack=onlineBattleScene===scene&&performance.now()<onlineBattleUntil;
 return combatMusic(scene,background,!defense.paused&&(inBattle||onlineAttack));
}
function applyIslandHit(guarded,dodged=false){
 const before=s.hp;if(!guarded)s.hp--;
 heroHitFeedback.record(before,s.hp,hitTime(),dodged?'dodge':guarded?'shield':undefined);
 sounds.play(guarded?'magic':'hurt');
}

const art={};let heroWalk=0,heroTreading=false,foxWalk=0,foxFace=-1,moveSpeed=0;const textureCache=new Map();
let groundReady=false;
const cloudGroundOwner={};let cloudTerrainKeys='',cloudGroundRevision=0;
const groundCache=createProgressiveGround({createCanvas:()=>document.createElement('canvas'),paint:(layer,view)=>{
 const original={ctx,W,H,ox,oy};
 try{ctx=layer.getContext('2d');W=view.width;H=view.height;ox=view.x;oy=view.y;drawGround();}
 finally{ctx=original.ctx;W=original.W;H=original.H;ox=original.ox;oy=original.oy;}
}});
let uiDue=0,nextChaseAt=0,gathering=null;const giftImages={};function giftImage(kind){if(!giftImages[kind]&&giftArt[kind]){const image=new Image();image.src=giftArt[kind];giftImages[kind]=image;}return giftImages[kind];}
let frostImpacts=[];const turning={face:1,target:1,remaining:0};
let drawEquipment=createAdventureRig();
// Capturing the bare flight head must never change the on-screen rig's active
// gear or throw away its last complete cel while a direction is loading.
let flightReferenceRig;
const swingPresentation=createAttackRenderMode();
function drawCombatEquipment(context,p,size,loadout,weapon,moving,face,time,attack,hurt,walk,idleSide,motion){
 context.canvas.dataset.equipmentAttackFrame='';
 delete context.canvas.dataset.sharedWeaponWalk;
 delete context.canvas.dataset.sharedWeaponWalkPending;
 delete context.canvas.dataset.sharedSwordAction;
 if(context.canvas.dataset.equipmentPaintedSet)delete context.canvas.dataset.equipmentPaintedSet;
 if(context.canvas.dataset.woodenSwordFrame)delete context.canvas.dataset.woodenSwordFrame;
 const walkingSwing=swingPresentation(context.canvas,attack,moving);
 // The supported swords must reach the same ready/windup renderer as the
 // shared walking cels. Do not let baked weapon paintings replace them first.
 const supported=motion&&!motion.airborne&&usesSharedSwordAction(loadout,weapon);
 delete context.canvas.dataset.groundToolCel;
 if(motion&&!motion.airborne&&hurt<=1.6&&!supported){
  const result=groundToolPose(context,p,size,loadout,weapon,motion.facing,attack);
  if(result==='painted')return true;
  if(result==='pending')return drawEquipment(context,p,size,loadout,weapon,moving,face,time,0,hurt,walk,idleSide,{...motion,stableBody:true});
 }
 // These full-body poses include the planted feet and the weapon. A held
 // direction still moves the actor; do not composite walking legs over them.
 if(!supported&&(weapon==='practice'||weapon==='jade-training-axe'||weapon==='bamboo-butterfly-net'||weapon==='jade-flute')&&
  drawPaintedGear(context,p,size,loadout,weapon,attack,hurt,motion,false))return true;
 // A freeze holds the same rig and clock as the current attack, never jumps
 // to unrelated full-body artwork. Keep the approved trident preview intact.
 if(aimPreviewFrozen&&context.canvas===canvas&&weapon==='cloud-trident'&&
  drawPaintedGear(context,p,size,loadout,weapon,attack,hurt,motion,walkingSwing))return true;
 return drawEquipment(context,p,size,loadout,weapon,moving,face,time,attack,hurt,walk,idleSide,motion&&{...motion,walkingSwing,stableBody:true});
}
const heroLocomotion={facing:'front',running:false};
const stepSpiritSkills=createSpiritSkills();
const sounds=createSound(),creatureAudio=createCreatureAudio((name,options)=>sounds.play(name,options));
const charmRuntime=createCharmRuntime();
const charmStatus=document.createElement('p');charmStatus.className='charm-status';document.querySelector('.health').after(charmStatus);
let spells=[];let updateBackpack=()=>{},updateEarnings=()=>{},updateHomeAdventure=()=>{},homesUI=null,spiritsUI=null;
let defense=defenseState(),blueprint=null,painting=false,lastPaint='',pendingHome=null,selectedHome=null,pointerPosition=null;
let pendingBuild=null,localBuildConfirmation=null;
function cancelBuildPreview(){pendingBuild=null;localBuildConfirmation?.close();painting=false;}
let editAction=null,selectedKey=null;
let browserStorage;if(!cloudWorld)try{browserStorage=window.localStorage;}catch{}
let activeSaveKey=SAVE_KEY;
if(!cloudWorld&&!tourPoint){try{const linked=await prepareSlot(browserStorage,location,history,fetch);browserStorage=linked.storage;activeSaveKey=linked.key;setIncomingBackpack(linked.backpack);}catch{document.body.textContent='Your island is unchanged. Return to My Room and connect this slot again.';throw Error('Island connection could not be prepared safely');}}
let islandStore=null;
function blockExternalSave(){saveBlocked=true;defense.paused=true;keys.clear();const status=$('save-status');if(status)status.textContent='This island was saved in another tab. Reload to continue there, or export this copy.';const pause=$('pause-world');if(pause)pause.textContent='▶ Resume';}
let storageError='';
if(!cloudWorld&&!tourPoint)try{islandStore=await openIslandStore({key:activeSaveKey,legacy:browserStorage,onConflict:blockExternalSave});}catch(error){storageError=error.message;}
const saved=cloudWorld?displayCheckpoint(cloudWorld.current()):tourPoint?{status:'empty'}:islandStore?islandStore.read():{...readSave(browserStorage),error:storageError+' Export a backup before leaving.'};let saveBlocked=!!tourPoint||saved.status==='damaged'||!tourPoint&&!islandStore,lastSnapshot='',saveBusy=false;
document.querySelector('.note').textContent='Private preview · Auto-saved on this browser. Export a backup before clearing browser data. Main-game saves are separate.';
const mastheadBrand=document.querySelector('.island-masthead .brand'),mastheadBadge=document.querySelector('.island-preview-badge');
mastheadBrand.setAttribute('aria-label','Reload your saved island');
mastheadBadge.hidden=!!cloudWorld;
if(saved.state){s=saved.state;defense=saved.defense;}
mountMusic(window,document,musicPhase);
prepareOutdoorSites(s);
addWildPacks(s,(x,y)=>blocked(s,x,y));
if(defense.phase==='day')clearHomeVisitors(s,blocked,encounterFor);
refillParentResources(s);
bindDefense(s,defense);
if(tourPoint){s.hero={...tourPoint};s.fox={x:tourPoint.x-1,y:tourPoint.y};s.creative=true;mastheadBrand.setAttribute('aria-label','Reload no-save island preview');mastheadBrand.href=location.pathname+location.search;mastheadBadge.textContent='No-save preview';mastheadBadge.title='Island progress is not saved in this preview.';document.querySelector('.note').textContent='Scenery tour only. Purchases and island progress are not saved.';}
if(woodenChopTour){s.rareGear={owned:['waterfall-jade-armor'],armor:'waterfall-jade-armor',hits:0,guards:0};s.weapon='practice';}
if(tourPoint&&new URLSearchParams(location.search).get('stress')==='rare-armor'){s.rareGear={owned:['waterfall-jade-armor'],armor:'waterfall-jade-armor',hits:0,guards:0};const previewWeapon=new URLSearchParams(location.search).get('weapon');if(Object.hasOwn(weapons,previewWeapon)&&isActiveGear(previewWeapon))s.weapon=previewWeapon;}
if(tourPoint&&new URLSearchParams(location.search).get('stress')==='rare-gear'){const gear=new URLSearchParams(location.search).get('gear');if(['mist-flower-sword','sky-seal-sword'].includes(gear)){s.rareGear={owned:['waterfall-jade-armor',gear],armor:'waterfall-jade-armor',hits:0,guards:0};s.weapon=gear;}}
if(tourPoint&&new URLSearchParams(location.search).get('stress')==='breach'){const{seedInvasionPreview}=await import('./rig/invasionPreview.mjs');seedInvasionPreview(s,defense);}
if(tourPoint&&new URLSearchParams(location.search).get('stress')==='home-recovery'){const{seedHomeRecoveryPreview}=await import('./rig/homeRecoveryPreview.mjs');seedHomeRecoveryPreview(s);}
if(tourPoint&&['night','night-soak'].includes(new URLSearchParams(location.search).get('stress'))){const{seedAcceptanceNight}=await import('./rig/acceptanceScene.mjs');seedAcceptanceNight(s,defense,{soak:new URLSearchParams(location.search).get('stress')==='night-soak'});}
if(tourPoint&&new URLSearchParams(location.search).get('stress')==='boss'){const{seedAcceptanceBoss}=await import('./rig/acceptanceScene.mjs');seedAcceptanceBoss(s);}
if(tourPoint&&new URLSearchParams(location.search).get('stress')==='combat'){const{seedCombatPreview}=await import('./rig/combatPreview.mjs');seedCombatPreview(s);}
if(tourPoint&&new URLSearchParams(location.search).get('stress')==='ground-gait'){const{seedGroundGaitPreview}=await import('./rig/groundGaitPreview.mjs');seedGroundGaitPreview(s);}
if(tourPoint&&new URLSearchParams(location.search).get('stress')==='elite-respawn'){const{seedEliteRespawnPreview}=await import('./rig/eliteRespawnPreview.mjs');seedEliteRespawnPreview(s);}
if(tourPoint&&new URLSearchParams(location.search).get('stress')==='summons'){const{seedSummonerPreview}=await import('./rig/summonerPreview.mjs');seedSummonerPreview(s,new URLSearchParams(location.search).get('summoner'),(x,y)=>blocked(s,x,y));}
if(tourPoint&&['story-build','story-nest'].includes(new URLSearchParams(location.search).get('stress'))){const{seedStoryPreview}=await import('./rig/storyPreview.mjs');seedStoryPreview(s,new URLSearchParams(location.search).get('stress'));}
ensureSkyPatrols(islandFlight,s.hero,land,WORLD_WIDTH,WORLD_HEIGHT);
const trailWorld=fresh(),worldTrails=new Set(landmarks.flatMap(l=>route(trailWorld,destinations.home,l).map(p=>`${p.x},${p.y}`)));
const explorationPanel=document.createElement('section');explorationPanel.className='exploration-panel';explorationPanel.innerHTML='<div class="discovery-heading"><small>LANDMARKS</small><p class="discovery-count"></p></div><h3>Where shall we go?</h3><p class="discovery-clue">Pick a picture to walk there.</p><button class="inspect-landmark" hidden>Look around</button><div class="landmark-list"></div>';document.querySelector('aside').append(explorationPanel);
for(const l of landmarks){const b=document.createElement('button');b.dataset.landmark=l.id;b.onclick=()=>{if(defense.paused){message('Tap Resume to explore.');return;}setMode('explore');target=null;pendingHome=null;path=route(s,s.hero,l);message(path.length?'Follow the path to '+l.name+'.':nearestLandmark(s)?.id===l.id?'You are here. Choose Look around.':'The path is blocked. Try another side.');};decorateLandmarkButton(b,l);explorationPanel.querySelector('.landmark-list').append(b);}
explorationPanel.querySelector('.inspect-landmark').onclick=()=>{if(defense.paused)return;const l=nearestLandmark(s);message(l?inspectLandmark(s,l.id):'Walk closer to a landmark.');updateUI();updateExploration();saveWorld(true);};
let explorationKey='';
function updateExploration(){const visited=normalizeExploration(s.exploration).visited,l=nearestLandmark(s),signature=visited.join(',')+'|'+l?.id+'|'+defense.paused;if(signature===explorationKey)return;explorationKey=signature;explorationPanel.querySelector('.discovery-count').textContent=`${visited.length} / 6 discovered`;explorationPanel.querySelector('.discovery-clue').textContent=l?(visited.includes(l.id)?l.clue:'You are here. Look around to discover it.'):'Pick a picture to walk there.';const inspect=explorationPanel.querySelector('.inspect-landmark');inspect.hidden=!l;inspect.disabled=!l||defense.paused;inspect.textContent=l&&visited.includes(l.id)?'Look again':'Discover this place';for(const b of explorationPanel.querySelectorAll('[data-landmark]')){const landmark=landmarks.find(l=>l.id===b.dataset.landmark);updateLandmarkButton(b,landmark,visited.includes(landmark.id));}}
const savePanel=document.createElement('section');savePanel.className='save-panel';savePanel.innerHTML='<small>ISLAND SAVE</small><p id="save-status" role="status"></p><div><button id="save-now">Save now</button><button id="export-save">Export backup</button><button id="import-save">Import backup</button></div><input id="save-file" type="file" accept=".json,application/json" hidden>';
document.querySelector('aside').prepend(savePanel);
const saveShortcut=document.createElement('button');saveShortcut.textContent='Save & backups';saveShortcut.onclick=()=>savePanel.scrollIntoView({block:'center',behavior:'smooth'});document.querySelector('header').insertBefore(saveShortcut,$('reset'));
let autosave=null;
async function saveWorld(force=false){if(force)autosave?.cancel();if(!entryGate.ready||tourPoint||saveBlocked||saveBusy||!islandStore)return false;try{syncActiveSceneHealth([snowUI,caveUI,realmUI]);refillParentResources(s);const safeState=safeFlightSave(s,islandFlight),snapshot=encodeSave(safeState,defense,new Date(0));if(snapshot===lastSnapshot)return true;$('save-status').textContent='Saving on this device…';const result=await islandStore.write(snapshot);if(result.ok){lastSnapshot=snapshot;$('save-status').textContent='Saved on this browser · '+new Date(result.savedAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});}else $('save-status').textContent=result.error;return result.ok;}catch{$('save-status').textContent='Could not save. Keep this page open and export a backup.';return false;}}
$('save-status').textContent=saved.error||(saved.status==='loaded'?'Welcome back! Your island is restored.':saved.status==='recovered'?'Recovered your previous backup. Save now to keep it.':'Auto-save is on. This island stays in this browser.');
$('save-now').onclick=async()=>{if(saveBlocked){message('Saving is unavailable. Keep this page open and export a backup.');return;}if(await saveWorld(true))message('Your island is saved.');};
$('export-save').onclick=()=>{syncActiveSceneHealth([snowUI,caveUI,realmUI]);const raw=encodeSave(safeFlightSave(s,islandFlight),defense),slot=/\.slot-(1|2|3|test)$/.exec(activeSaveKey)?.[1],text=slot?JSON.stringify({...JSON.parse(raw),slot}):raw;try{decodeSave(text);}catch{message('This island could not be exported. Your old save is still safe.');return;}const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='cloudhaven-slot-'+(slot||'preview')+'-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);message('Backup downloaded. Keep it somewhere safe.');};
$('import-save').onclick=()=>$('save-file').click();
$('save-file').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file||saveBusy)return;if(file.size>2_000_000){message('That backup is too large.');return;}saveBusy=true;try{const text=await file.text(),slot=/\.slot-(1|2|3|test)$/.exec(activeSaveKey)?.[1],next=slot?decodeSlotBackup(text,slot):decodeSave(text);if(!confirm(parentPrompt('Replace this preview island with the backup? Your previous saved island will be kept as a local backup.')))return;if(!islandStore)throw Error('Local saving is unavailable. Your old island is safe.');const result=await islandStore.write(encodeSave(next.state,next.defense));if(!result.ok){message(result.error);return;}s=next.state;defense=next.defense;saveBlocked=false;lastSnapshot='';resetTransient();$('save-status').textContent='Backup imported. Auto-save is on.';message('Welcome back to your island!');}catch(error){message(error.message||'That is not a valid Cloudhaven backup. Your island is unchanged.');}finally{saveBusy=false;}};
const lakeSlot=lakeCleanupSlot(activeSaveKey,!!tourPoint),lakeLabel=lakeSlotLabel(lakeSlot);
const cleanLakeButton=document.createElement('button');cleanLakeButton.id='clean-lake';cleanLakeButton.textContent='Clean lake · '+lakeLabel;cleanLakeButton.disabled=!lakeSlot||saveBlocked;cleanLakeButton.title='Only this save. Keeps bridges, moves homes safely, returns materials you used and keeps a local backup.';savePanel.querySelector('div').append(cleanLakeButton);
const lakeConfirm=document.createElement('section');lakeConfirm.className='lake-cleanup-confirm';lakeConfirm.hidden=true;lakeConfirm.setAttribute('role','group');lakeConfirm.setAttribute('aria-label','Confirm lake cleanup');lakeConfirm.innerHTML='<strong></strong><p></p><button type="button" data-lake-cancel>Cancel</button><button type="button" data-lake-confirm>Clean lake and keep backup</button>';lakeConfirm.querySelector('strong').textContent='Clean the lake in '+lakeLabel+'?';savePanel.append(lakeConfirm);
lakeConfirm.querySelector('[data-lake-cancel]').onclick=()=>{lakeConfirm.hidden=true;message('Cancelled. Your island is unchanged.');};
const lakeBackupKey=activeSaveKey+'.lake-cleanup-backup';
const migrationOriginal=islandStore?.migrationBackup();
if(migrationOriginal){const originalButton=document.createElement('button');originalButton.id='download-storage-backup';originalButton.textContent='Download before storage update';originalButton.onclick=()=>{const slot=/\.slot-(1|2|3|test)$/.exec(activeSaveKey)?.[1],text=slot?JSON.stringify({...JSON.parse(migrationOriginal),slot}):migrationOriginal;const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='cloudhaven-slot-'+(slot||'preview')+'-before-storage-update.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};savePanel.querySelector('div').append(originalButton);}
const lakeBackupButton=document.createElement('button');lakeBackupButton.id='download-lake-backup';lakeBackupButton.textContent='Download before lake cleanup';lakeBackupButton.hidden=true;savePanel.querySelector('div').append(lakeBackupButton);
try{lakeBackupButton.hidden=!lakeSlot||!islandStore?.lakeBackup();}catch{}
lakeBackupButton.onclick=()=>{try{if(!lakeSlot||islandStore?.key+'.lake-cleanup-backup'!==lakeBackupKey)return;const text=islandStore.lakeBackup();decodeSlotBackup(text,lakeSlot);const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='cloudhaven-slot-'+lakeSlot+'-before-lake-cleanup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);message('Your before-cleanup backup was downloaded.');}catch{message('That lake backup is not available. Your island is unchanged.');}};
cleanLakeButton.onclick=()=>{
 if(saveBusy||saveBlocked||!lakeSlot)return;
 try{const plan=planLakeCleanup(s,defense);if(!plan.ok||!plan.changed){message(plan.message);$('save-status').textContent=plan.message;return;}lakeConfirm.querySelector('p').textContent=`Clear ${plan.removedTiles} lake tiles and move ${plan.movedHomes.length} homes to dry grass. Rooms, furniture, bridges and other progress stay. Materials you used will be returned. A separate before-cleanup backup will be kept.`;lakeConfirm.hidden=false;lakeConfirm.scrollIntoView({block:'nearest'});}catch{message('The lake was not changed. Your previous island is safe.');}
};
lakeConfirm.querySelector('[data-lake-confirm]').onclick=async()=>{
 if(saveBusy||saveBlocked||!lakeSlot)return;
 try{
  const plan=planLakeCleanup(s,defense);if(!plan.ok||!plan.changed){message(plan.message);$('save-status').textContent=plan.message;return;}
  saveBusy=true;
  const lakeBackup=JSON.stringify({...JSON.parse(encodeSave(s,defense)),slot:lakeSlot});decodeSlotBackup(lakeBackup,lakeSlot);
  const result=await islandStore.write(encodeSave(plan.state,plan.defense),{archiveText:lakeBackup,backupText:lakeBackup});if(!result.ok){message(result.error);return;}lakeBackupButton.hidden=false;
  s=plan.state;defense=plan.defense;lastSnapshot='';resetTransient();updateUI();lakeConfirm.hidden=true;$('save-status').textContent=plan.message+' Use Download before lake cleanup to recover the previous island.';message(plan.message);
 }catch{message('The lake was not changed. Your previous island is safe.');}
 finally{saveBusy=false;}
};
autosave=createQuietAutosave({save:()=>saveWorld(),busy:()=>!!(strike||attackTime>0||hurt>1.6||jump.active||s.hero.moving||islandFlight.active)});
setInterval(()=>autosave.request(),3000);
window.addEventListener('pagehide',()=>saveWorld(true));
// An asynchronous transaction cannot be guaranteed to finish after a tab is
// destroyed. Ask the browser to keep an unsaved page open instead of claiming
// that a fire-and-forget pagehide write is durable.
window.addEventListener('beforeunload',e=>{if(tourPoint||saveBlocked)return;void saveWorld();if(saveBusy||islandStore?.pending){e.preventDefault();e.returnValue='';}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();saveWorld(true);}});
window.addEventListener('storage',e=>{if(tourPoint||e.key!==activeSaveKey)return;blockExternalSave();});
const defensePanel=document.createElement('section');defensePanel.className='defense-panel';defensePanel.innerHTML='<small>🛡 Protect the village</small><h3 id="day-status">Day 1 · Build and explore</h3><p id="village-status">Village 100 / 100 · Three waves tonight</p><progress id="village-health" max="100" value="100"></progress><p id="night-help">Build floors, then walls and towers. The night waits for you.</p><button id="ready-night">🌙 Start the night</button> <button id="pause-world" aria-pressed="false">⏸ Pause</button>';
document.querySelector('aside').prepend(defensePanel);
$('pause-world').hidden=!!cloudWorld;
const routeHint=document.createElement('p');routeHint.className='quiet';routeHint.textContent='Leave a path to guide creatures past your towers. Block every path, and they will break a wall. Close gates to block creatures. Open gates let everyone through.';defensePanel.append(routeHint);
const builderPanel=document.createElement('section');builderPanel.className='builder-panel';builderPanel.innerHTML='<small>LET US BUILD</small><h3>🏠 Build your village</h3><button id="creative" aria-pressed="false">🧱 Free Build: off</button><p id="builder-help">Gather wood and stone, or turn on Free Build.</p><button id="builder-meadow">🌿 Build in the meadow</button><div class="blueprints"></div><p id="build-selection">Tap Build to make your own home.</p>';
document.querySelector('aside').prepend(builderPanel);
$('creative').style.display=cloudWorld?'none':'';
const buildingEditor=mountBuildingEditor();
if(!cloudWorld)localBuildConfirmation=mountBuildingConfirmation();
const undoBuildButton=document.createElement('button');undoBuildButton.id='undo-build';undoBuildButton.className='build-undo';undoBuildButton.type='button';undoBuildButton.dataset.edit='undo';undoBuildButton.textContent='↶ Undo';undoBuildButton.hidden=true;builderPanel.append(undoBuildButton);
function clearBuildSelection(){selectedKey=null;editAction=null;buildingEditor.close();}
function localEdit(action){
 if(mode!=='build'||defense.paused)return;
 if(action==='undo'){cancelBuildPreview();clearBuildSelection();finishEdit(undoConstruction(s,defense));return;}
 if(action==='close'){clearBuildSelection();return;}
 const selection=describeBuildSelection(s,selectedKey);if(!selection){clearBuildSelection();return;}
 if(action==='move'){
  selectedKey=selection.moveKey;editAction=selection.whole?'home':'move';buildingEditor.close();
  message('Tap a clear spot to move it.');canvas.focus();return;
 }
 if(action==='turn'){
  finishEdit(constructionEdit(s,defense,()=>turnConstruction(s,selectedKey)));return;
 }
 const layer=buildingEditor.removalLayer(selection,action==='remove-layer');
 if(layer)localBuildConfirmation.show('Remove this piece?',()=>{
  localBuildConfirmation.close();
  finishEdit(constructionEdit(s,defense,()=>removeConstruction(s,defense,selectedKey,layer)));
  clearBuildSelection();
 });
}
buildingEditor.panel.addEventListener('click',event=>{const action=event.target.closest('[data-edit]')?.dataset.edit;if(action)localEdit(action);});
undoBuildButton.onclick=()=>localEdit('undo');
function finishEdit(result){blueprintPreviewCache=null;message(result.message);if(result.ok){updateUI();saveWorld(true);}}
function clearBlueprint(){blueprint=null;document.querySelectorAll('[data-blueprint]').forEach(button=>button.setAttribute('aria-pressed','false'));}
const planLabels={cottage:'🏠 Cozy cottage',outpost:'🏹 Guard post',camp:'🌱 Garden camp'};
builderPanel.querySelector('.blueprints').addEventListener('click',event=>{if(event.target.closest('[data-blueprint]')){clearBuildSelection();tool=null;}},true);
$('tools').addEventListener('click',event=>{if(event.target.closest('[data-tool]')){cancelBuildPreview();clearBuildSelection();}},true);
const windowTool=document.createElement('button');windowTool.dataset.tool='window';windowTool.textContent='Window · Wood 2';$('tools').append(windowTool);
for(const[id,plan]of Object.entries(blueprints)){const b=document.createElement('button'),cost=blueprintCost(id);b.dataset.blueprint=id;b.setAttribute('aria-pressed','false');b.innerHTML=(planLabels[id]||plan.name)+'<small>🪵 '+cost.wood+' · 🪨 '+cost.stone+'</small>';b.onclick=()=>{setMode('build');blueprint=id;document.querySelectorAll('[data-blueprint]').forEach(x=>x.setAttribute('aria-pressed',x===b));document.querySelectorAll('[data-tool]').forEach(x=>x.setAttribute('aria-pressed','false'));message('Tap a clear spot for your home.');};builderPanel.querySelector('.blueprints').append(b);}
$('creative').onclick=()=>{if(defense.phase!=='day'){message('Finish the night before changing modes.');return;}s.creative=!s.creative;path=[];target=null;pendingHome=null;strike=null;keys.clear();message(s.creative?'Creative: free building, no monster attacks.':'Find wood and stone. Keep your home safe.');updateUI();};
$('builder-meadow').onclick=()=>{if(defense.paused){message('Resume before visiting the meadow.');return;}const p=destinations.meadow;
 if(cloudWorld){
  if(!cloudActions||!entryGate.ready||cloudView?.cave||islandFlight.active){message('Finish your current activity first.');return;}
  setMode('explore');message('Walking to the building meadow.');cloudActions.walkToMeadow(p);canvas.focus();return;
 }
 setMode('explore');if(s.creative){s.hero={...p};s.fox={x:p.x-1,y:p.y+1};camera={...p};message('A wide, clear meadow. Build anything!');setMode('build');}else{path=route(s,s.hero,p);message('Walking to the building meadow.');}canvas.focus();};
for(const [id,label]of [['gate','🚪 Gate · 🪵4'],['tower','🏹 Arrow tower · 🪵6 🪨2'],['frost','❄️ Ice tower · 🪵3 🪨4'],['campfire','🔥 Campfire · 🪵2 🪨4'],['garden','🌱 Garden · 🪵3 🪨1'],...Object.entries(villageDecor).map(([id,d])=>[id,d.name])]){const b=document.createElement('button');b.dataset.tool=id;b.textContent=label;document.querySelector('#tools').append(b);}
$('ready-night').onclick=()=>{if(!tourPoint&&!firstNightUnlocked(s,defense)){const t=ISLAND_TASKS.find(t=>t.id==='bridge');path=routeToAny(s,s.hero,[{x:t.x-1,y:t.y},{x:t.x,y:t.y+1}]).path;target=null;message('Before your first night, help a friend. Follow the path to the bridge and make a plan.');canvas.focus();return;}if(!s.creative&&readyForNight(defense)){setMode('explore');s.hero={x:7,y:9};s.fox={x:6,y:10};camera={...s.hero};path=[];target=null;strike=null;keys.clear();message('Back home! Eight seconds until the first wave.');}};
$('pause-world').onclick=()=>{defense.paused=!defense.paused;if(defense.paused)clearOutdoorThreats(s);keys.clear();$('pause-world').textContent=defense.paused?'▶ Resume':'⏸ Pause';$('pause-world').setAttribute('aria-pressed',String(defense.paused));updateExploration();updateStormhorn();};
function defenseUI(){const d=defense;$('day-status').textContent=d.paused?'Paused':d.phase==='day'?`☀️ Day ${d.day} · Explore`:d.phase==='dusk'?`🌆 Night in ${Math.ceil(d.time)} seconds`:d.phase==='night'?`🌙 Night ${d.day} · Wave ${d.wave} / 3`:'🌤 Morning is here!';$('village-status').textContent=`Village ${d.hp} / 100 · ${s.objects.filter(o=>o.raid&&o.hp>0).length} creatures`;$('village-health').value=d.hp;$('ready-night').disabled=d.phase!=='day'||d.paused||s.creative;$('night-help').textContent=d.phase==='dawn'?(d.won?'You did it! +12 crystals, +10 wood, +6 stone. Check your walls for repairs.':'Cloud Fox kept everyone safe. Check your walls for repairs. Try more towers!'):d.phase==='night'?`${raidPlan(d.day,Math.max(1,d.wave)).name} wave${raidPlan(d.day,Math.max(1,d.wave)).elite?' · Elite incoming!':''}. Protect the village stone!`:`Next: ${raidPlan(d.day,Math.min(3,d.wave+1)).name}${raidPlan(d.day,Math.min(3,d.wave+1)).elite?' · Elite wave':''}. Close gates and check your towers.`;}
let camera={...s.hero},rings=[],labels=[];
function resetTransient(){heroHitFeedback.reset();flightPresentation.reset();clearOutdoorThreats(s);summoningSuspended=false;questBoard?.close();bossOutcomeUI?.close();speakingInvitation?.reset();checkpointDefeats=0;speakingCheck?.reset();bindHitFeedback();questBoard?.clearTracking();caveUI?.cancelNavigation();pendingRealm=null;Object.assign(islandFlight,flightState());ensureSkyPatrols(islandFlight,s.hero,land,WORLD_WIDTH,WORLD_HEIGHT);addWildPacks(s,(x,y)=>blocked(s,x,y));bindDefense(s,defense);path=[];target=null;pendingHome=null;painting=false;keys.clear();strike=null;spells=[];weaponImpacts.length=0;particles=[];rings=[];labels=[];cooldown=0;hurt=0;attackTime=0;camera={...s.hero};$('pause-world').textContent=defense.paused?'▶ Resume':'⏸ Pause';$('pause-world').setAttribute('aria-pressed',String(defense.paused));setMode('explore');updateUI();updateBackpack();}
const travel=document.createElement('div');travel.className='travel';travel.innerHTML='<span id="region-name">HOME MEADOW</span><div><button data-go="home">🏠 Home</button><button data-go="forest">🌳 Forest</button><button data-go="ruins">🏛 Ruins</button><button data-go="lake">💧 Lake</button><button data-go="highlands">⛰ Highlands</button><button data-go="wildwood">🌲 Wildwood</button><button data-go="south">🌼 Fields</button><button data-go="east">☀️ East</button><button data-go="valley">🌿 Valley</button></div><small id="map-position">Click a place to walk there</small>';document.querySelector('.stage').append(travel);
travel.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{setMode('explore');const p=destinations[b.dataset.go];path=route(s,s.hero,p);target=null;message(path.length?'Let’s explore! Click anywhere to change your path.':'You are here.');canvas.focus();});
const trailMenu=document.createElement('details');trailMenu.className='legacy-secret-travel';trailMenu.innerHTML='<summary>Explore a secret</summary>';for(const t of ISLAND_TASKS.filter(t=>t.art)){const b=document.createElement('button');b.textContent=t.name;b.onclick=()=>enterRealm(t.id);trailMenu.append(b);}travel.append(trailMenu);
const artworkRetries=new Map(),nearbyArtwork=new Map();let nextArtScan=0;
function warmNearbyArtwork(ms){
 if(ms<nextArtScan||!nearbyArtwork.size||!optionalArtworkAllowed())return;nextArtScan=ms+200;
 const pos=islandFlight.active&&islandFlight.position||s.hero;
 let best=null,bestD=Infinity;
 for(const o of [...s.objects,...(islandFlight.foes||[])]){if(o.type!=='slime'||o.hp<=0)continue;
  const d=Math.hypot(pos.x-o.x,pos.y-o.y);if(d>=bestD||d>18)continue;
  const key=['enemy-'+o.kind,'ground-motion-'+o.kind].find(k=>nearbyArtwork.has(k));if(key){best=key;bestD=d;}
 }
 if(best){const job=nearbyArtwork.get(best);nearbyArtwork.delete(best);void job();}
}
const caveArrival=!!cloudWorld&&!!saved.cave&&!saved.cave.realm&&!saved.cave.snow;
const deferredGround=[];
const groundArrival=!!cloudWorld&&!saved.flight?.active&&!saved.cave;
if(!saved.flight?.active&&!saved.cave)warmIslandEntrances();
const entryBounds=canvas.getBoundingClientRect();
const inEntryView=o=>{if(!groundArrival)return true;const dx=o.x-s.hero.x,dy=o.y-s.hero.y,z=entryBounds.width<600?.82:1;return Math.abs((dx-dy)*35*z)<entryBounds.width/2+95*z&&(dx+dy)*18*z>-entryBounds.height*.57-24*z&&(dx+dy)*18*z<entryBounds.height*.43+140*z;};
const entryEnemyArt=new Set(s.objects.filter(o=>o.type==='slime'&&o.hp>0&&inEntryView(o)&&Math.hypot(o.x-s.hero.x,o.y-s.hero.y)<14).flatMap(o=>['enemy-'+o.kind,'ground-motion-'+o.kind]));
// Same dimensions and alpha as the original scene atlases; retain PNG fallback.
import {compactEntryArt} from './rig/entryAtlas.mjs';
function load(name,url){
 const critical=!(groundArrival&&(name==='hero'||name==='fox'))&&(['hero','creatureCombat','ground','props','fox','foxWalk','creatures','gate','skyCliff'].includes(name)||entryEnemyArt.has(name));
 const readOriginal=()=>adventureArtwork.load(url,critical?10:0);
 const fetchArt=()=>(cloudWorld&&Object.hasOwn(compactEntryArt,name)?adventureArtwork.load(compactEntryArt[name],10).catch(readOriginal):readOriginal()).then(async image=>{
  await prepareCreatureFrames([image],layers=>enemyHits.prepare(layers));
  if(name.startsWith('enemy-'))await prepareEncounterArtwork(image,name.slice(6));
  if(name==='creatureCombat')await prepareCreatureCombatArt(image);
  art[name]=compactSceneArt(name,image);
  if(name.startsWith('ground-motion-'))prepareGroundGait(art[name],name.slice('ground-motion-'.length));
  artworkRetries.delete(name);
 }).catch(()=>{const attempt=artworkRetries.get(name)||0;if(attempt<2){artworkRetries.set(name,attempt+1);setTimeout(fetchArt,2500*(attempt+1));}else message('Some artwork did not load. Try refreshing.');});
 if(critical&&caveArrival)deferredGround.push(fetchArt);else if(critical)sceneLoads.push(fetchArt());else if(cloudWorld&&/^(enemy-|ground-motion-)/.test(name))nearbyArtwork.set(name,fetchArt);else backgroundSceneJobs.push(fetchArt);
}
// The unified equipment rig supplies all attacks. Legacy standalone weapon
// sheets remain in the art gallery, but must not delay entering the island.
load('hero','/assets/room/avatars/cloud-robes-atlas-v1.png');load('fox','/assets/room/companions/cloud-fox-v2.png');load('foxWalk','/assets/room/companions/cloud-fox-walk-v3.png');
for(const [name,file]of [['creatures','creature-walk-v1'],['props','village-props-v1'],['ground','ground-materials-v1']])load(name,`/assets/room/cloudhaven-preview/${file}.png`);
for(const [id,def] of Object.entries(encounters))load('enemy-'+id,def.portrait||`/assets/cultivation/cloudhaven-${id}-v1.png`);
for(const [id,url]of Object.entries(GROUND_GAIT_ART))load('ground-motion-'+id,url);
for(const [name,url] of Object.entries(SKY_ART))load(name,url);
load('creatureCombat','/assets/room/accessories/creature-combat-v2.png');
load('gate','/assets/room/accessories/cloudhaven-open-gate-v2.png');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const coastContours=islandContours(terrain,land);
const point=(x,y,z=0)=>({x:ox+(x-y)*35*zoom,y:oy+(x+y)*18*zoom-z*zoom});
const tileAt=(x,y)=>{const a=(x-ox)/(35*zoom),b=(y-oy)/(18*zoom);return{x:Math.round((a+b)/2),y:Math.round((b-a)/2)};};
// Assigning canvas.width/height erases every pixel. While the island is paused
// a menu/toolbar resize must keep the last frame, not leave an empty map.
let viewportDirty=true;
function resize(){viewportDirty=true;}
function prepareMapFrame(){
 if(!viewportDirty)return true;
 const r=canvas.getBoundingClientRect();
 if(r.width<1||r.height<1)return false;
 W=r.width;H=r.height;
 const d=renderRatio(devicePixelRatio,matchMedia('(pointer:coarse)').matches,W,H),width=Math.round(W*d),height=Math.round(H*d);
 if(canvas.width!==width)canvas.width=width;
 if(canvas.height!==height)canvas.height=height;
 zoom=islandViewportZoom(window.innerWidth);ox=W*.5-(camera.x-camera.y)*35*zoom;oy=H*.57-(camera.x+camera.y)*18*zoom;
 viewportDirty=false;return true;
}
new ResizeObserver(resize).observe(canvas);
window.addEventListener('resize',resize);
function message(text){const seconds=hintDuration(text);toastUntil=clock+seconds;setHintText($('toast'),text);$('toast').dataset.hintSeconds=String(seconds);$('toast').style.opacity='1';}
setHintText($('toast'),$('toast').textContent);
toastUntil=clock+hintDuration('Welcome home!');
let spiritActors=[],followerHitPosition=null;
const islandSpiritVoice=createSpiritEncounter({
 scope:()=>cloudWorld?cloudVocabularyScope():/\.slot-(1|2|3|test)$/.exec(activeSaveKey)?.[1]??'',
 storage:()=>localStorage,
 allowed:()=>!document.hidden&&entryGate.ready&&mode==='explore'&&!defense.paused&&!islandFlight.active&&!cloudView?.cave
  &&!homesUI?.isOpen()&&!caveUI?.isOpen()&&!realmUI?.isOpen()&&document.documentElement.dataset.parentSessionPaused!=='true'
  &&$('sound-toggle')?.getAttribute('aria-pressed')!=='false',
});
function nearbySpiritVocabulary(){
 if(cloudActions?.entering())return;
 const nearby=spiritActors.filter(actor=>Math.hypot(s.hero.x-actor.x,s.hero.y-actor.y)<=2.5);
 for(const actor of nearby)if(islandSpiritVoice.meet(actor.name))break;
}
window.addEventListener('pagehide',islandSpiritVoice.stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)islandSpiritVoice.stop();});
function stepTaskFriends(dt,active){islandTasks?.stepNpcs?.(dt,active);companionHelp?.stepNpcs?.(dt,active);}
function updateUI(){updateAdventureLevel();updateLearningHealth();refillParentResources(s);updateFieldGuide();updateFortifications();updateStormhorn();$('creative').setAttribute('aria-pressed',String(s.creative));$('creative').disabled=defense.phase!=='day';if(blueprint){const c=blueprintCost(blueprint);$('build-selection').textContent=(planLabels[blueprint]||blueprints[blueprint]?.name)+' · '+(s.creative?'Free build':'🪵 '+c.wood+' / 🪨 '+c.stone)+' · Press R to turn';}else $('build-selection').textContent=mode==='build'?(tool?'Tap a clear spot to place it.':'Choose a home or tap a building.'):'Click to walk. Click trees or rocks to gather.';if(!cloudWorld)undoBuildButton.hidden=!hasConstructionUndo(s);for(const m of ['wood','stone','crystal'])$(m).textContent=s.creative&&m!=='crystal'?'∞':s.materials[m];$('health').textContent='♥ '.repeat(s.hp)+'♡ '.repeat(Math.max(0,maxHeroHp(s)-s.hp));if(!cloudWorld){const data=[['gather',s.gathered,5,'collected'],['build',s.built,4,'built'],['fight',s.defeated,3,'cleared']];for(const[id,value,total,label]of data){$(id+'-progress').textContent=`${Math.min(value,total)} / ${total} ${label}`;$('q-'+id).classList.toggle('done',value>=total);$('q-'+id).querySelector('b').textContent=value>=total?'✓':'○';}if(!s.reward&&s.gathered>=5&&s.built>=4&&s.defeated>=3){s.reward=true;s.materials.crystal+=10;message('Your first adventure is complete! +10 crystals. Keep building!');burst(s.hero.x,s.hero.y,'#ebc969',32);}}updateBuildingCatalog();}
function setMode(next){if(next==='build'&&!starterTools(s).build){message('Let’s fix the little bridge first.');return;}if(islandFlight.active&&next==='build'){message('Land before building.');return;}cancelBuildPreview();attackBuffer.clear();gathering?.cancel();if(next==='explore'){clearBlueprint();clearBuildSelection();tool=null;}mode=next;if(next==='build')jump.reset();selectedHome=null;path=[];target=null;pendingHome=null;painting=false;$('explore').setAttribute('aria-pressed',next==='explore');$('build').setAttribute('aria-pressed',next==='build');$('attack').hidden=next==='build';message(next==='build'?'Choose a home. Tap a spot, then tap ✓.':'Click to walk, gather, or attack a creature.');updateBuildingCatalog();}
$('explore').onclick=()=>setMode('explore');$('build').onclick=()=>setMode('build');
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{if(mode!=='build')setMode('build');if(mode!=='build')return;blueprint=null;document.querySelectorAll('[data-blueprint]').forEach(x=>x.setAttribute('aria-pressed','false'));tool=b.dataset.tool;document.querySelectorAll('[data-tool]').forEach(x=>x.setAttribute('aria-pressed',x===b));message(tool==='remove'?'Click a piece to remove it. It goes back in your bag.':`Place a ${tool}.`);});
$('rotate').onclick=()=>{if(pendingBuild?.move){message('Move your home first. Use More tools to turn a piece.');return;}const at=pendingBuild?.at;cancelBuildPreview();rotation=(rotation+1)%4;if(at)buildAt(at);else message('Build direction: '+rotation*90+'°');};$('roofs').onclick=()=>{hideRoofs=!hideRoofs;$('roofs').textContent=hideRoofs?'Show roofs':'Hide roofs';};
$('reset').onclick=async()=>{if(saveBusy||!islandStore)return;if(!confirm(parentPrompt('Start a new preview island? This replaces your current preview progress. Export a backup first if you want to keep it. The main game is not changed.')))return;saveBusy=true;try{const next=fresh(),night=defenseState(),result=await islandStore.write(encodeSave(next,night));if(!result.ok){message(result.error);return;}s=next;defense=night;saveBlocked=false;lastSnapshot='';rotation=0;resetTransient();}finally{saveBusy=false;}};
function reachableEnemy(obj,range=currentWeapon(s).range){return canAttackTarget(s.hero,obj,range,(x,y)=>blocked(s,x,y));}
function interruptWindup(){attackBuffer.clear();const result=interruptAttack(strike,cooldown);if(result.cancel){strike=null;attackTime=0;cooldown=result.cooldown;}}
function goTo(obj,quiet=false){
 nextChaseAt=clock+.12;if(obj.hp<=0){if(target===obj)target=null;path=[];return;}
 const changed=target!==obj;
 if(changed){interruptWindup();if(!quiet)keys.clear();}
 target=obj;
 if(obj.type==='slime'&&reachableEnemy(obj)){path=[];act('slime',obj);return;}
 const ends=obj.type==='slime'?attackPositions(obj,currentWeapon(s).range,(x,y)=>blocked(s,x,y)):[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:Math.round(obj.x)+dx,y:Math.round(obj.y)+dy}));
 const anchor=!changed&&path.length?path[0]:s.hero,result=routeToAny(s,anchor,ends);
 if(result.found){path=anchor!==s.hero?[anchor,...result.path]:result.path;if(!path.length&&!reachableEnemy(obj)&&obj.type==='slime'){const p={x:Math.round(s.hero.x),y:Math.round(s.hero.y)};if(Math.hypot(p.x-s.hero.x,p.y-s.hero.y)>.01)path=[p];}if(!quiet)message(obj.type==='slime'?'Target selected. Moving into range!':'On my way!');}
 else{path=[];if(!quiet)message('The way is blocked. Try another side.');}
}
function buildAt(t){
 if(defense.paused)return;const k=t.x+','+t.y;painting=false;
 if(blueprint||editAction==='home'||editAction==='move'){
  let result,parts=[];const move=!!editAction;
  if(move){const copy=structuredClone(s),d=structuredClone(defense);result=constructionEdit(copy,d,()=>moveConstruction(copy,d,selectedKey,k,editAction==='home'));const[a,b]=selectedKey.split(',').map(Number);for(const id of editAction==='home'?buildHomeGroup(s,selectedKey):[selectedKey]){const[x,y]=id.split(',').map(Number),tile=s.tiles.get(id);parts.push({x:x+t.x-a,y:y+t.y-b,tile});}}
  else{result=previewBlueprint(s,blueprint,t.x,t.y,rotation);parts=result.parts.map(p=>({x:p.x,y:p.y,tile:{[p.tool]:p.tool==='wall'?p.rotation:true}}));}
  pendingBuild={at:{...t},source:s,slot:s.backpack?.slot,tiles:JSON.stringify([...s.tiles]),move,from:selectedKey,whole:editAction==='home',blueprint,rotation,ok:result.ok,message:result.message,parts};hover={...t};
  if(result.ok)localBuildConfirmation.show(move?'Move here?':'Build here?',confirmLocalBuild,cancelBuildPreview);
  else message(result.message);
  return;
 }
 if(s.tiles.has(k)&&!tool){selectedKey=k;buildingEditor.show(describeBuildSelection(s,k));return;}
 if(!tool){clearBuildSelection();message('Choose a home or tap a building.');return;}

 const result=constructionEdit(s,defense,()=>placeConstruction(s,t.x,t.y,tool,rotation));finishEdit(result);if(result.ok)burst(t.x,t.y,'#e8d293',10);
}
function useNearby(){if(defense.paused)return;const candidates=[...s.tiles].map(([k,t])=>{const[x,y]=tileCoordinates(k);return{x,y,t,d:Math.hypot(s.hero.x-x,s.hero.y-y)};}).filter(p=>(p.t.campfire||p.t.garden)&&p.d<=2).sort((a,b)=>a.d-b.d);if(candidates.length){message(interactHome(s,candidates[0].x,candidates[0].y));updateUI();}else if(nearestLandmark(s))explorationPanel.querySelector('.inspect-landmark').click();else act('resource');}
window.addEventListener('pointerup',()=>painting=false);
// A fresh movement command wins over queued attacks before this frame resolves.
window.addEventListener('keydown',e=>{if(interactionModalOpen()||e.repeat||mode!=='explore'||homesUI?.isOpen()||caveUI?.isOpen()||e.target.closest('button,input,select,textarea'))return;if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase())){interruptWindup();target=null;path=[];}},{capture:true});
canvas.addEventListener('pointerdown',e=>{if(e.button!==0||mode!=='explore'||defense.paused)return;const r=canvas.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,t=tileAt(mx,my),picked=pickInteraction(s,mx,my,t,point,zoom,gathering?.active(),enemyHits);if(picked?.kind!=='object')interruptWindup();},{capture:true});
canvas.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect();pointerPosition=e.pointerType==='touch'?null:{x:e.clientX-r.left,y:e.clientY-r.top};if(pendingBuild)return;hover=tileAt(e.clientX-r.left,e.clientY-r.top);if(painting&&(e.buttons&1)&&mode==='build'&&!blueprint&&['floor','wall'].includes(tool)){const k=hover.x+','+hover.y;if(k!==lastPaint){lastPaint=k;buildAt(hover);}}});canvas.addEventListener('pointerleave',()=>{if(!pendingBuild)hover=null;pointerPosition=null;painting=false;canvas.style.cursor='';});
canvas.addEventListener('pointerdown',e=>{
 if(!homesUI?.onIsland()||e.button!==0)return;
 const view=islandHouseView(s),box=canvas.getBoundingClientRect();
 if(!view)return;
 const a=((e.clientX-box.left)*W/box.width-ox)/(35*zoom);
 const b=((e.clientY-box.top)*H/box.height-oy+view.z*zoom)/(18*zoom);
 e.preventDefault();e.stopImmediatePropagation();canvas.focus({preventScroll:true});
 const tile=view.cellAt((a+b)/2,(b-a)/2);homesUI.chooseIslandTile(tile.x,tile.y);
},{capture:true});
canvas.addEventListener('pointerdown',e=>{canvas.focus();if(defense.paused||e.button!==0)return;const r=canvas.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,t=tileAt(mx,my);hover=t;selectedHome=null;if(mode==='build'){if(!blueprint&&!editAction&&!tool){const hit=pickInteraction(s,mx,my,t,point,zoom,null,enemyHits);if(hit?.kind==='building'){const [x,y]=hit.key.split(',').map(Number);buildAt({x,y});return;}}painting=true;lastPaint=t.x+','+t.y;buildAt(t);return;}const door=!cloudWorld&&pickHomeDoor(s,mx,my,point,zoom);if(door){enterMapHome(door);return;}const picked=pickInteraction(s,mx,my,t,point,zoom,gathering?.active(),enemyHits),buildingKey=picked?.kind==='building'?picked.key:null;if(buildingKey){const home=connectedHomes(s).find(h=>h.id===buildingKey);if(home){buildingActions.select(buildingKey);return;}buildingActions.select(buildingKey);return;}buildingActions.close();const homeTile=s.tiles.get(t.x+','+t.y);if(picked?.kind==='home'&&(homeTile?.garden||homeTile?.campfire)){selectedHome=t;target=null;if(Math.hypot(s.hero.x-t.x,s.hero.y-t.y)>2){pendingHome=t;path=route(s,s.hero,t);message(path.length?'Walking over!':'The way is blocked.');}else{path=[];pendingHome=null;message(interactHome(s,t.x,t.y));updateUI();}return;}pendingHome=null;const obj=picked?.kind==='object'?picked.object:null;if(obj){goTo(obj);return;}if(!blocked(s,t.x,t.y)){path=route(s,s.hero,t);if(!path.length){const escape=openHomeEscape(s,t);if(escape){path=escape;message('Door open. On my way outside!');}}target=null;}else message('Find a clear patch of grass.');});
window.addEventListener('keydown',e=>{if(interactionModalOpen()||localBuildConfirmation?.active()||homesUI?.isOpen()||caveUI?.isOpen()||realmUI?.isOpen())return;if(isGameplaySpace(e)&&(!e.target.closest('button')||e.target.closest('.weapon-list,#attack'))){e.preventDefault();e.stopPropagation();canvas.focus();requestAttack();return;}if(e.target.closest('button,input,select,textarea'))return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();keys.add(e.key.toLowerCase());if(e.repeat)return;if(e.key.toLowerCase()==='e')useNearby();if(e.key.toLowerCase()==='b')setMode(mode==='build'?'explore':'build');if(e.key.toLowerCase()==='r')$('rotate').click();});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();attackBuffer.clear();});
function burst(x,y,color,n=12){for(let i=0;i<n;i++)particles.push({x,y,z:20,vx:(Math.random()-.5)*2,vy:(Math.random()-.5)*2,vz:30+Math.random()*30,life:.7+Math.random()*.5,color});}
bindAttackButton($('attack'),canvas,requestAttack);

function requestAttack(){if(interactionModalOpen())return;if(islandFlight.active){attackFlyingCreature(nearestSkyTarget(islandFlight,s.hero));return;}if(defense.paused||mode!=='explore'||homesUI?.isOpen()||hurt>1.6)return;const obj=target?.type==='slime'&&reachableEnemy(target)?target:null;if(target?.type==='slime'){target=null;path=[];}if(cooldown>0){attackBuffer.request('slime',obj,cooldown,clock);return;}act('slime',obj);}
function act(kind,obj){if(kind==='slime'&&!starterTools(s).fight){target=null;path=[];message('Let’s help a friend first.');return;}if(defense.paused||hurt>1.6||cooldown>0||mode==='build')return;gathering?.cancel();if(kind==='slime')provokeGathering(s);const weapon=kind==='slime'?currentWeapon(s):null,range=weapon?.range||1.85;if(kind==='slime'){
  const foes=s.objects.filter(o=>o.type==='slime'&&isLiveIslandObject(o)&&reachableEnemy(o,range));
  obj=chooseAttackTarget(s.hero,foes.includes(obj)?obj:null,foes,range);
  if(target?.type==='slime'){target=null;path=[];}
 }else obj=chooseAttackTarget(s.hero,obj,s.objects.filter(o=>isLiveIslandObject(o)&&o.type!=='slime'),range);
 const aim=attackAim(s.hero,obj,heroLocomotion.facing,face);cooldown=weapon?.cooldown||.8;attackTime=.7;strike={obj,weapon,aim,elapsed:0,resolved:false,sounded:false};face=aim.face;heroLocomotion.facing=aim.facing;}
function resolveStrike(){const {obj,weapon}=strike;if(obj?.hp>0)strike.aim=updateStrikeAim(s.hero,obj,strike.aim,weapon?.id);face=strike.aim.face;if(weapon&&weapon.kind!=='sword'){const aim=strike.aim;spells.push(makeProjectile(s.hero,{x:s.hero.x+aim.dx,y:s.hero.y+aim.dy},weapon));return;}if(obj&&(obj.type==='slime'?reachableEnemy(obj,weapon?.range||1.85):inRange(s.hero,obj,1.85)))impact(obj,false,weapon);}
function baseImpact(obj,ice=false,weapon=null){if(!obj||obj.hp<=0)return;if(retreatProtected(s,obj,encounterFor(obj))){message('Step into the wild to fight.');return;}if(shielded(obj)){sounds.play('shield');message('Shield up! Wait for it to open.');rings.push({x:obj.x,y:obj.y,life:.5,color:'#e6ddb0'});return;}const feel=weaponFeel(weapon);if(ice&&obj.type!=='slime')sounds.play('iceHit');else if(obj.type!=='slime')sounds.play('gather');message(hit(s,obj,weapon?.id));obj.hitTime=.22;if(!ice){burst(obj.x,obj.y,obj.type==='slime'?(weapon?.color||'#b5ecdd'):'#edd68f',obj.type==='slime'?feel.particles:8);rings.push({x:obj.x,y:obj.y,life:.5,color:'#fff2bd'});}labels.push({x:obj.x,y:obj.y,life:1,text:obj.type==='slime'?'HIT!':'+2'});if(obj.type==='slime'){const reaction=enemyHitReaction(obj,weapon,clock),dx=obj.x-s.hero.x,dy=obj.y-s.hero.y,d=Math.hypot(dx,dy)||1,nx=obj.x+dx/d*reaction.recoil,ny=obj.y+dy/d*reaction.recoil;if(reaction.recoil&&!(obj.isSummoned&&obj.summonedWake>0)&&!blocked(s,Math.round(nx),Math.round(ny))){startRecoil(obj,dx,dy,reaction.recoil);}}if(obj.hp===0){obj.fade=.75;if(target===obj)target=null;burst(obj.x,obj.y,'#f6d889',30);labels.push({x:obj.x,y:obj.y,life:1.5,text:obj.type==='slime'?(obj.isSummoned?'Summon faded!':encounterFor(obj)?'Mist cleared!':'+3 crystals'):'Collected!'});}updateUI();}
const weaponImpacts=[];
function impact(obj,ice=false,weapon=null){const contact=obj?.hp>0&&!shielded(obj);if(contact&&weapon&&obj.type==='slime'){sounds.play(weaponCue(weapon,'hit'),{gain:.8});weaponImpacts.push({x:obj.x,y:obj.y,weapon,life:.3});}baseImpact(obj,ice,weapon);}
function poly(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
function diamond(x,y,z,fill,stroke){poly([point(x-.5,y-.5,z),point(x+.5,y-.5,z),point(x+.5,y+.5,z),point(x-.5,y+.5,z)],fill,stroke);}
function box(x,y,h,top,left,right,size=.5){const a=point(x-size,y-size,h),b=point(x+size,y-size,h),c=point(x+size,y+size,h),d=point(x-size,y+size,h),bb=point(x+size,y-size),cc=point(x+size,y+size),dd=point(x-size,y+size);poly([d,c,cc,dd],left);poly([b,c,cc,bb],right);poly([a,b,c,d],top);}
function ellipse(x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
function shadow(p,w=28){drawContactShadow(ctx,p,w,zoom);}
function sprite(image,index,cols,rows,p,size,flip=false,baseline=.98){if(!image)return;let r=atlasRect(image.width,image.height,cols,rows,index);if(image===art.creatures){const bounds=[0,.324,.636,1],row=Math.floor(index/cols),y=Math.round(bounds[row]*image.height),end=Math.round(bounds[row+1]*image.height);r={...r,y,h:end-y};}ctx.save();ctx.translate(p.x,p.y);if(flip)ctx.scale(-1,1);ctx.drawImage(sceneryCell(image,r,size),-size/2,-size*baseline,size,size);ctx.restore();}
function prop(index,x,y,size,flip=false){const p=point(x,y);shadow(p,size*.17);sprite(art.props,index,3,3,p,size*zoom,flip);}
function gateway(x,y,direction,houseDoor=false){if(!art.gate)return;if(houseDoor){const [a,b]=houseDoorBase(s,x,y,direction,point),ta={x:a.x,y:a.y-51*zoom},tb={x:b.x,y:b.y-51*zoom},open=gateOpen(s,`${x},${y}`),plane=[ta,tb,b,a];poly(plane,open?'#394538':'#987149','#6b5032');if(!open)material(2,plane,.5);ctx.strokeStyle='#745631';ctx.lineWidth=4*zoom;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(ta.x,ta.y);ctx.lineTo(tb.x,tb.y);ctx.lineTo(b.x,b.y);ctx.stroke();if(!open)ellipse(b.x+(a.x-b.x)*.24,b.y+(a.y-b.y)*.24-23*zoom,2*zoom,3*zoom,'#e5ce88');return;}const p=point(x,y),r=gateLayout(zoom);ctx.save();ctx.translate(p.x,p.y);ctx.scale(direction?-1:1,1);drawGateLeaves(ctx,art.gate,r,`${x},${y}`,gateOpen(s,`${x},${y}`)||(defense.damage.get(`${x},${y}`)||0)>=structureMax(s,`${x},${y}`),clock);ctx.drawImage(art.gate,r.x,r.y,r.width,r.height);ctx.restore();}
function biomeTree(o){const biome=regionAt(o.x,o.y),scale=biome==='highlands'?.68:biome==='wildwood'?.88:biome==='south'?.75:.85,p=point(o.x,o.y),heroPoint=point(s.hero.x,s.hero.y),variant=biome==='highlands'||biome==='wildwood'?1:o.variant,occludes=p.y>heroPoint.y&&p.y-155*scale*zoom<heroPoint.y-55*zoom&&Math.abs(p.x-heroPoint.x)<65*scale*zoom;
 if(art.props){const size=(151+(variant||0)*6)*zoom*scale,r=atlasRect(art.props.width,art.props.height,3,3,variant===1?1:0),cell=sceneryCell(art.props,r,size);shadow(p,size/zoom*.17);drawLocalOcclusionSprite(ctx,cell,{x:p.x-size/2+Math.sin(clock*.7+o.x)*.6*zoom*scale,y:p.y-size*.98,w:size,h:size},heroPoint,zoom,occludes);return;}
 drawLocalOcclusion(ctx,heroPoint,zoom,occludes,()=>{ctx.save();ctx.translate(p.x,p.y);ctx.scale(scale,scale);ctx.translate(-p.x,-p.y);tree({...o,variant});ctx.restore();});}
function material(index,points,alpha=1){if(!art.ground)return;let tile=textureCache.get(index);if(!tile){tile=document.createElement('canvas');tile.width=tile.height=192;const c=tile.getContext('2d'),r=atlasRect(art.ground.width,art.ground.height,2,2,index);c.drawImage(art.ground,r.x,r.y,r.w,r.h,0,0,192,192);textureCache.set(index,tile);}const[a,b,c,d]=points;ctx.save();ctx.globalAlpha*=alpha;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.closePath();ctx.clip();ctx.transform((b.x-a.x)/192,(b.y-a.y)/192,(d.x-a.x)/192,(d.y-a.y)/192,a.x,a.y);ctx.drawImage(tile,0,0);ctx.restore();}
function rng(n){return (Math.sin(n*127.1+311.7)*43758.5453)%1;}
function tree(o){if(art.props){ctx.save();ctx.translate(Math.sin(clock*.7+o.x)*.6*zoom,0);prop(o.variant===1?1:0,o.x,o.y,151+(o.variant||0)*6);ctx.restore();return;}const p=point(o.x,o.y),z=zoom,phase=reduced?0:Math.sin(clock*.9+o.x)*1.5;shadow(p,35);ctx.save();ctx.translate(p.x+phase*z,p.y);ctx.scale(z,z);poly([{x:-6,y:0},{x:6,y:0},{x:5,y:-95},{x:-3,y:-110}],'#75674a');poly([{x:-1,y:-55},{x:28,y:-83},{x:24,y:-89},{x:-2,y:-72}],'#827153');const c=o.variant===1?['#5b8571','#80a17b','#aec194']:o.variant===2?['#537c6c','#709977','#94b289']:['#476e5b','#688d67','#a3b781'];for(let i=0;i<18;i++){const a=i*2.399,r=9+Math.sqrt(i)*7,cx=Math.cos(a)*r,cy=-84+Math.sin(a)*r*.65;ellipse(cx+3,cy+8,23,20,c[0]);ellipse(cx-2,cy,23,21,c[1]);ellipse(cx-7,cy-7,14,12,c[2]);}ctx.restore();}
function rock(o){if(art.props){prop(2,o.x,o.y,67);return;}const p=point(o.x,o.y);shadow(p);ctx.save();ctx.translate(p.x,p.y);ctx.scale(zoom,zoom);poly([{x:-23,y:1},{x:-27,y:-16},{x:-10,y:-36},{x:13,y:-32},{x:27,y:-11},{x:21,y:4}],'#879b92');poly([{x:-27,y:-16},{x:-10,y:-36},{x:13,y:-32},{x:4,y:-13}],'#c1c8b4');poly([{x:4,y:-13},{x:13,y:-32},{x:27,y:-11},{x:21,y:4}],'#677d76');ellipse(-14,-5,12,4,'#758e58');ctx.restore();}
function slime(o){const p=point(o.x,o.y),bob=reduced?0:Math.abs(Math.sin(clock*2.5+o.phase))*6;shadow(p,20);ctx.save();ctx.translate(p.x,p.y-bob*zoom);ctx.scale(zoom,zoom);const grad=ctx.createRadialGradient(-8,-26,2,0,-16,31);grad.addColorStop(0,'#e8fcdf');grad.addColorStop(.4,'#a9d8ba');grad.addColorStop(1,'#6eac9c');ellipse(0,-15,24,23,grad);ellipse(-8,-22,2.3,4,'#315e50');ellipse(8,-22,2.3,4,'#315e50');ctx.strokeStyle='#548978';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,-15,4,0,Math.PI);ctx.stroke();ellipse(-14,-16,4,2,'#eacbb0');ellipse(14,-16,4,2,'#eacbb0');ellipse(-8,-30,6,3,'#faffecaa');poly([{x:0,y:-36},{x:3,y:-52},{x:14,y:-44},{x:0,y:-36}],'#85a566');if(o.hp<3){ctx.fillStyle='#ffffffbb';ctx.fillRect(-21,-63,42,4);ctx.fillStyle='#64977a';ctx.fillRect(-21,-63,14*o.hp,4);}ctx.restore();}
function stoneGuardianFallback(p,size){ctx.save();ctx.translate(p.x,p.y);const unit=size/100;ctx.scale(unit,unit);ctx.fillStyle='#35403988';ctx.beginPath();ctx.ellipse(0,0,31,8,0,0,Math.PI*2);ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#39443e';const block=(x,y,w,h,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();ctx.stroke();};block(-29,-29,22,28,5,'#7c8173');block(7,-29,22,28,5,'#777f73');block(-46,-68,18,34,7,'#8b8d7d');block(28,-68,18,34,7,'#858a79');block(-29,-77,58,49,11,'#818a79');block(-23,-106,46,35,9,'#92998a');ctx.fillStyle='#273b36';ctx.fillRect(-14,-93,8,5);ctx.fillRect(6,-93,8,5);ctx.fillStyle='#87e1ce';ctx.beginPath();ctx.moveTo(0,-61);ctx.lineTo(9,-53);ctx.lineTo(0,-43);ctx.lineTo(-9,-53);ctx.closePath();ctx.fill();ctx.restore();}
function cachedBuilding(key,x,y,z,bounds,paint,fallback=paint){
 const rendered=buildingSurfaces.draw(ctx,{key:key+':'+zoom,anchor:point(x,y,z),bounds,sources:[art.props,art.ground],paint:(brush,origin)=>{const previous={ctx,ox,oy};try{ctx=brush;ox=origin.x-(x-y)*35*zoom;oy=origin.y-(x+y)*18*zoom;paint();}finally{ctx=previous.ctx;ox=previous.ox;oy=previous.oy;}}});if(!rendered)fallback();
}
function floor(x,y){cachedBuilding('floor',x,y,0,{x:-35*zoom-3,y:-21*zoom-3,w:70*zoom+6,h:39*zoom+6},()=>{paintFloor(x,y);material(2,[point(x-.49,y-.49,3),point(x+.49,y-.49,3),point(x+.49,y+.49,3),point(x-.49,y+.49,3)],.85);});}
function wall(x,y,dir,z=0,hasWindow=false,housePanel=false){
 const endpoints=wallEndpoints(x,y,dir),anchor=point(x,y),base=endpoints.map(p=>point(p.x,p.y,3)),a=point(endpoints[0].x,endpoints[0].y,3+z),b=point(endpoints[1].x,endpoints[1].y,3+z),center={x:(a.x+b.x)/2,y:(a.y+b.y)/2},left=Math.min(...base.map(p=>p.x))-anchor.x-4,top=Math.min(...base.map(p=>p.y))-anchor.y-66*zoom-4,bounds={x:left,y:top,w:Math.abs(base[1].x-base[0].x)+8,h:Math.abs(base[1].y-base[0].y)+66*zoom+8};
 ctx.save();ctx.globalAlpha*=occlusionAlpha(center,point(s.hero.x,s.hero.y),30*zoom,70*zoom);cachedBuilding('wall:'+dir+':'+hasWindow+':'+housePanel,x,y,z,bounds,()=>paintWall(x,y,dir,0,hasWindow,housePanel),()=>paintWall(x,y,dir,z,hasWindow,housePanel));ctx.restore();
}
function roof(x,y,width=1,height=1,z=0){
 const wx=width/2+.13,hy=height/2+.13,eave=59,ridge=eave+Math.min(55,25+height*5),anchor=point(x,y),corners=[point(x-wx,y-hy,eave),point(x+wx,y-hy,eave),point(x+wx,y+hy,eave),point(x-wx,y+hy,eave),point(x-wx,y,ridge),point(x+wx,y,ridge)],left=Math.min(...corners.map(p=>p.x))-anchor.x-4,top=Math.min(...corners.map(p=>p.y))-anchor.y-4,bounds={x:left,y:top,w:Math.max(...corners.map(p=>p.x))-anchor.x-left+4,h:Math.max(...corners.map(p=>p.y))-anchor.y-top+4};
 cachedBuilding('roof:'+width+':'+height,x,y,z,bounds,()=>paintRoof(x,y,width,height,0),()=>paintRoof(x,y,width,height,z));
}
function paintFloor(x,y){box(x,y,3,'#d7bf8e','#a78d65','#b59a6f');for(let i=-.3;i<.5;i+=.2){const a=point(x-.48,y+i,3),b=point(x+.48,y+i,3);ctx.strokeStyle='#a58f643b';ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}}
function paintWall(x,y,dir,z=0,hasWindow=false,housePanel=false){const [a,b]=wallEndpoints(x,y,dir).map(p=>point(p.x,p.y,3+z));ctx.save();if(housePanel){const topA={x:a.x,y:a.y-62*zoom},topB={x:b.x,y:b.y-62*zoom},plane=[topA,topB,b,a];poly(plane,dir%2?'#b1966d':'#d2b88b','#756042');material(2,plane,.42);ctx.strokeStyle='#806441';ctx.lineWidth=4*zoom;ctx.beginPath();ctx.moveTo(topA.x,topA.y);ctx.lineTo(a.x,a.y);ctx.moveTo(topB.x,topB.y);ctx.lineTo(b.x,b.y);ctx.moveTo(topA.x,topA.y+5*zoom);ctx.lineTo(topB.x,topB.y+5*zoom);ctx.stroke();}else if(art.props){const r=atlasRect(art.props.width,art.props.height,3,3,6);ctx.transform(...wallTransform(a,b,zoom));ctx.drawImage(art.props,r.x,r.y,r.w,r.h,0,0,1,1);}else poly([{x:a.x,y:a.y-56*zoom},{x:b.x,y:b.y-56*zoom},b,a],dir?'#96734d':'#b58d5d','#745536');ctx.restore();if(hasWindow){const l={x:a.x+(b.x-a.x)*.3,y:a.y+(b.y-a.y)*.3-45*zoom},r={x:a.x+(b.x-a.x)*.7,y:a.y+(b.y-a.y)*.7-45*zoom};poly([l,r,{x:r.x,y:r.y+25*zoom},{x:l.x,y:l.y+25*zoom}],'#b8e2d0','#715633');ctx.strokeStyle='#7d5f39';ctx.lineWidth=2*zoom;ctx.beginPath();ctx.moveTo((l.x+r.x)/2,(l.y+r.y)/2);ctx.lineTo((l.x+r.x)/2,(l.y+r.y)/2+25*zoom);ctx.stroke();}}
function roofPoints(x,y,width,height,z){
 const wx=width/2+.13,hy=height/2+.13,eave=59+z,ridge=eave+Math.min(55,25+height*5);
 return {wx,hy,eave,ridge,a:point(x-wx,y-hy,eave),b:point(x+wx,y-hy,eave),c:point(x+wx,y+hy,eave),d:point(x-wx,y+hy,eave),e:point(x-wx,y,ridge),f:point(x+wx,y,ridge)};
}
function paintRoof(x,y,width=1,height=1,z=0){const {wx,hy,eave,ridge,a,b,c,d,e,f}=roofPoints(x,y,width,height,z);poly([a,e,d],'#b69765','#725c3e');poly([b,f,c],'#a28459','#725c3e');ctx.strokeStyle='#715b3e';ctx.lineWidth=3*zoom;ctx.beginPath();ctx.moveTo(f.x,f.y);ctx.lineTo((b.x+c.x)/2,(b.y+c.y)/2);ctx.stroke();poly([a,b,f,e],'#6c9a87','#527b6c');material(3,[a,b,f,e],.35);poly([e,f,c,d],'#477766','#365f55');material(3,[e,f,c,d],.6);ctx.strokeStyle='#c5c493';ctx.lineWidth=3*zoom;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(f.x,f.y);ctx.stroke();for(let v=-wx;v<=wx;v+=.24){const l=point(x+v,y,ridge),r=point(x+v,y+hy,eave);ctx.strokeStyle='#b1d2af66';ctx.lineWidth=1.2*zoom;ctx.beginPath();ctx.moveTo(l.x,l.y);ctx.lineTo(r.x,r.y);ctx.stroke();}}
function lantern(x,y){if(art.props){prop(8,x,y,88);const p=point(x+.1,y,51),g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,40*zoom);g.addColorStop(0,'#ffe3a04a');g.addColorStop(1,'#ffe3a000');ellipse(p.x,p.y,40*zoom,40*zoom,g);return;}const p=point(x,y);ctx.strokeStyle='#786442';ctx.lineWidth=3*zoom;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x,p.y-53*zoom);ctx.lineTo(p.x+15*zoom,p.y-53*zoom);ctx.stroke();const g=ctx.createRadialGradient(p.x+13*zoom,p.y-35*zoom,1,p.x+13*zoom,p.y-35*zoom,35*zoom);g.addColorStop(0,'#ffeab3aa');g.addColorStop(1,'#ffeab300');ellipse(p.x+13*zoom,p.y-35*zoom,35*zoom,35*zoom,g);ellipse(p.x+13*zoom,p.y-36*zoom,9*zoom,13*zoom,'#efcf88');}
function campfire(x,y){const p=point(x,y,5);drawCampfire(ctx,p.x,p.y,zoom,clock,x*7+y*13,reduced);}
function garden(x,y,k){const growth=Math.min(1,(s.gardenTimers.get(k)||0)/25);box(x,y,7,'#6e6042','#947044','#ae8752',.44);material(1,[point(x-.4,y-.4,7.2),point(x+.4,y-.4,7.2),point(x+.4,y+.4,7.2),point(x-.4,y+.4,7.2)],.7);for(const[dx,dy]of [[-.2,-.18],[.2,.16]]){const p=point(x+dx,y+dy,7);sprite(art.props,1,3,3,p,(20+growth*29)*zoom);}if(growth===1){const p=point(x,y,58);ctx.fillStyle='#fff1a8';ctx.font='bold '+12*zoom+'px sans-serif';ctx.textAlign='center';ctx.fillText('READY · +5 wood',p.x,p.y);ctx.textAlign='start';}}
function hero(moving,inside=null){
 if(!inside&&heroTreading)moving=true;
 const actor=inside||s.hero,walkPhase=inside?.stride??heroWalk;
 const heroSize=heroDrawSize(zoom,ISLAND_HERO_BASE_SIZE);setCanvasDiagnostic('heroSize',String(heroSize));
 const flightPose=flightPresentation.sample(islandFlight.active,performance.now(),reduced,heroLocomotion.facing);
 const inAir=flightPose.airborne;if(inAir)moving=false;
 // Ground strikes remain independent from riding cels and their held pose.
 const poseAttack=inAir?0:attackTime;
 const aim=attackTime>0?strike?.aim:null,swing=attackTime>0?1-attackTime/.7:0;
 const wantedFacing=inside?.facing||aim?.facing||heroLocomotion.facing;
 const loadout=rareArmorLoadout(s);
 const armedFlight=islandFlight.active&&flightPose.height>0;
 const weapon=currentWeapon(s),swordFit=armedFlight&&flightSwordFit(loadout,weapon.id);
 const turn=inAir&&aim&&!swordFit?flightTurnFrame(strike?.flightFrom,wantedFacing,strike?.flightFace,swing,reduced):null;
 const facing=turn?.facing??wantedFacing,renderFace=inside?.face??(turn?.turning&&(facing==='left'||facing==='right')?(facing==='left'?-1:1):aim?.face??face);
 const ground=point(actor.x,actor.y,inside?.z||0),p=point(actor.x,actor.y,(inside?.z||0)+flightPose.height+(inAir?0:jump.height)),idleSide=facing==='left'||facing==='right';
 heroHitPosition=p;
 const renderMotion={...heroLocomotion,facing,airborne:inAir,running:inAir?false:heroLocomotion.running};
 setCanvasDiagnostic('attackAim',aim?JSON.stringify({target:strike.obj?.id||null,facing:aim.facing,face:aim.face,dx:aim.dx,dy:aim.dy,angle:aim.screenAngle}):'');
 if(flightPose.swordAlpha>0){ctx.save();ctx.globalAlpha=flightPose.swordAlpha;drawFlyingSword(ctx,p,heroSize,flightPresentation.heading(heroLocomotion.facing));ctx.restore();}if(!inAir){shadow(ground,20);ellipse(ground.x,ground.y+zoom,13*zoom,3*zoom,'#23403255');}
 ctx.save();
 if(!heroHitFeedback.tint(ctx,hitTime(),{reduced})&&hurt>1.6)ctx.filter='brightness(1.15)';
 const custom=s.backpack?.heroGender==='girl'||hasWaterwardArmor(s)||usesEquipmentRig({loadout:s.loadout,weaponArt:weapon.art,attackTime:poseAttack,hurt});
 const rearUrl=inAir&&renderMotion.facing==='back'?FLIGHT_REAR_OUTFITS[s.loadout?.outfit||'cloud-robes']:null,rearImage=rearUrl?adventureArtwork.get(rearUrl):null,rearHand=rearImage?registerIdleRear(rearImage)?.hand:null;
 setCanvasDiagnostic('heroMotion',JSON.stringify({moving,airborne:inAir,jumpHeight:jump.height,jumpDodging:jump.dodging,facing:renderMotion.facing,running:renderMotion.running,renderer:custom?'equipment':'combat',frame:rearHand?0:custom?(moving&&!poseAttack&&hurt<=1.6?walkingFrame(walkPhase):actionPose(clock,moving,poseAttack,hurt,s.weapon||'practice',idleSide||moving).frame):combatFrame({attackTime:poseAttack,hurt,moving,walk:walkPhase})}));
 const rigStarted=perfEnabled?performance.now():0;
 const paintIdleFlight=(brush,foot,size,view)=>{
  const side=view==='left'||view==='right';
  flightReferenceRig??=createAdventureRig();
  return flightReferenceRig(brush,foot,size,loadout,'practice',false,view==='left'?-1:1,0,0,0,0,side,{facing:view,airborne:true,running:false,stableBody:true})&&brush.canvas.dataset.rigReady==='true';
 };
 if(armedFlight&&!swordFit)warmFlightAttack(loadout,weapon.id,facing,!attackTime?paintIdleFlight:null);
 const mountedPose=swordFit?drawMountedSword(ctx,p,heroSize,loadout,weapon.id,swordFit,facing,attackTime):null;
 const mountedDrawn=typeof mountedPose==='number';
 const flightFrame=mountedDrawn&&attackTime>0?mountedPose:armedFlight&&!swordFit&&attackTime>0&&!turn?.turning?drawFlightAttack(ctx,p,heroSize,loadout,weapon.id,facing,turn?.progress??swing,paintIdleFlight):null;
 setCanvasDiagnostic('flightAttackFrame',flightFrame===null?'':`${weapon.id}:${facing}:${flightFrame}`);
 const sheet=art[weapon.art]||art.combat;
 const drawn=mountedDrawn||flightFrame!==null||custom&&drawCombatEquipment(ctx,p,heroSize,loadout,s.weapon||'practice',moving&&!jump.active,renderFace,clock,poseAttack,hurt,walkPhase,idleSide,renderMotion);
 if(perfEnabled)heroFrameCost={rig:+(performance.now()-rigStarted).toFixed(1),attack:attackTime,moving,facing,authored:canvas.dataset.authoredCombat,outfit:canvas.dataset.outfitCombat,ready:canvas.dataset.rigReady};
 if(!drawn){
  if(sheet&&!custom){const frame=combatFrame({attackTime:poseAttack,hurt,moving,walk:walkPhase});sprite(sheet,frame,4,2,p,heroSize,renderFace<0,.94);}
  else if(inAir&&art.hero)sprite(art.hero,0,3,2,p,heroSize,renderFace<0,.94);
  else if(!sheet&&art.hero)sprite(art.hero,0,3,2,p,112*ISLAND_HERO_DISPLAY_MULTIPLIER*zoom);
 }
 if(flightFrame===null)drawRareEquipment(ctx,p,heroSize,s,renderMotion.facing,clock,poseAttack,moving&&!jump.active,walkPhase,hurt,idleSide,renderFace,rearHand,!!drawn&&ctx.canvas.dataset.bodyAtlasSprite==='true',!!drawn&&ctx.canvas.dataset.rigHandAsset===s.weapon);
 if(perfEnabled)heroFrameCost.total=+(performance.now()-rigStarted).toFixed(1);
 if(!inAir)drawGroundSwingTrace(ctx,p,zoom,renderFace,poseAttack,weapon,aim);
 else if(weapon.kind==='sword'&&attackTime>0&&flightFrame===null&&!turn?.turning)drawMeleeTrace(ctx,p,zoom,renderFace,swing,weapon.family,aim?.screenAngle);
 ctx.restore();
}
function drawBaseSpells(){for(const f of frostImpacts)drawIceBurst(ctx,point(f.x,f.y,38),zoom,f.life);for(const shot of spells){if(shot.weapon.effect==='ribbon'){drawRibbonFlight(ctx,point(shot.x,shot.y,44),Math.atan2((shot.dx+shot.dy)*18,(shot.dx-shot.dy)*35),zoom,shot.travel);continue;}if(shot.weapon.kind==='wind'){drawWindFlight(ctx,point(shot.x,shot.y,44),Math.atan2((shot.dx+shot.dy)*18,(shot.dx-shot.dy)*35),zoom,shot.travel);continue;}if(shot.weapon.kind==='ice'){drawIceFlight(ctx,point(shot.x,shot.y,44),Math.atan2((shot.dx+shot.dy)*18,(shot.dx-shot.dy)*35),zoom,shot.travel);continue;}drawSpell(ctx,point(shot.x,shot.y,44),Math.atan2((shot.dx+shot.dy)*18,(shot.dx-shot.dy)*35),zoom,shot.travel,spellStyle(shot.weapon),effectFor(shot.weapon).variant);}}
function drawSpells(){drawBaseSpells();for(const effect of weaponImpacts)drawWeaponImpact(ctx,point(effect.x,effect.y,38),zoom,effect.weapon,effect.life);}
function animatedSlime(o){enemyHits.record(o,ctx,brush=>{const original=ctx;ctx=brush;try{
 const now=performance.now(),pose=cloudWorld?(islandFlight.active&&o.school!==undefined?airSpells:cloudSpells).actor(enemyFrames.pose(o,now),now):o;
 const pulse=cloudWorld?(o.school!==undefined?flightImpact:groundImpact).hurt(o.id,now/1000):0;
 // On foot, the coastal school is scenery; in flight use confirmed combat positions.
 if(cloudWorld&&!islandFlight.active&&o.school!==undefined&&Number.isFinite(o.homeX)&&Number.isFinite(o.homeY)){const a=clock*.59+(o.phase||0)+(o.patrolPhase||0);drawAnimatedSlime({...pose,x:o.homeX+1.3*Math.sin(a),y:o.homeY+1.1*Math.cos(a),moving:true,walk:clock*6,facing:1.3*Math.cos(a)+1.1*Math.sin(a)>0?1:-1});return;}
 drawAnimatedSlime(pulse?{...pose,hitTime:Math.max(pose.hitTime||0,pulse)}:pose);
 }finally{ctx=original;}});}
function selectedEnemy(o){return cloudWorld?o.hp>0&&mode==='explore'&&o.id===(islandFlight.active?onlineSkyTarget:onlineGroundTarget):isSelectedEnemy(o,target)||o.hp>0&&o.id===islandFlight.target;}
function drawFadingEnemy(o){ctx.save();ctx.globalAlpha=o.deathAlpha;drawAnimatedSlime(o);ctx.restore();}
function drawAnimatedSlime(o){const p=point(o.x,o.y),kind=encounterFor(o)||creatureKinds[o.kind]||creatureKinds.moss,size=summonedRenderSize(o,kind.size);if(o.hp>0)drawSummonedArrival(ctx,o,p,zoom);shadow(p,size*.25);if(selectedEnemy(o))drawTargetRing(ctx,p,size,zoom);ctx.save();ctx.translate(p.x,p.y);const hit=o.hitTime||0,windup=o.windup||0;if(!kind.flying&&!o.moving&&!windup&&!hit&&!o.leap&&!reduced)ctx.scale(1,idleBreath(clock,o.phase||0));if(o.isSummoned&&o.summonedWake>0)ctx.globalAlpha=.5+.5*Math.min(1,Math.max(0,o.summonedAge||0)/.8);if(o.fade){ctx.globalAlpha=Math.min(1,o.fade/.75);ctx.translate(0,-(1-o.fade/.75)*18*zoom);}if(hit>0)ctx.filter='brightness(1.12)';ctx.translate(-p.x,-p.y);
 if(!drawEncounter(ctx,o,p,size*zoom,art['enemy-'+o.kind],sprite,zoom,clock,kind.tier!=='Wild'||selectedEnemy(o)||Math.hypot(o.x-s.hero.x,o.y-s.hero.y)<4)&&!drawCreatureCombat(ctx,art.creatureCombat,o,p,size*zoom)){if(art.creatures&&creatureKinds[o.kind]){const frame=o.moving?Math.floor(o.walk||0)%4:0;sprite(art.creatures,creatureKinds[o.kind].row*4+frame,4,3,p,size*zoom,(o.facing||1)<0);}else if(['stone','mountain-warden','ruin-tortoise','rockback-lizard'].includes(o.kind)){if(!drawCreatureCombat(ctx,art.creatureCombat,{...o,kind:'stone',rest:2},p,size*zoom))stoneGuardianFallback(p,size*zoom);}else slime(o);}ctx.restore();
 if(o.hp<=0)return;
 if(!encounterFor(o))drawSummonedTag(ctx,o,p,size*zoom,zoom);
 if(windup&&o.school===undefined&&!encounterFor(o)){const progress=1-Math.min(1,windup/(o.school!==undefined?enemyPreparation(.7):attackPreparation(o.kind)));ctx.fillStyle='#e6a65a22';ctx.strokeStyle='#f4bb70';ctx.lineWidth=2*zoom;ctx.beginPath();ctx.ellipse(p.x,p.y,82*zoom,42*zoom,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#fff0b7';ctx.lineWidth=3*zoom;ctx.beginPath();ctx.ellipse(p.x,p.y,82*zoom,42*zoom,0,-Math.PI/2,-Math.PI/2+Math.PI*2*progress);ctx.stroke();}
 if((pendingEnemyId===o.id||!kind.bossHUD)&&(pendingEnemyId===o.id||Math.hypot(o.x-s.hero.x,o.y-s.hero.y)<4||o.isSummoned||o.hp<(o.maxHp||3)||o.id===islandFlight.target||selectedEnemy(o)))drawEnemyHealth(ctx,p,size*zoom,zoom,o.hp,o.maxHp||3,{...point(s.hero.x,s.hero.y),size:heroDrawSize(zoom,ISLAND_HERO_BASE_SIZE),viewportWidth:W});
 if(o.slow>0){ctx.strokeStyle='#aeefff99';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,25*zoom,10*zoom,0,0,Math.PI*2);ctx.stroke();}}
function fox(){const f=cloudWorld?followerDisplay.view:s.fox,p=point(f.x,f.y);followerHitPosition=p;shadow(p,19);const moving=f.moving,direction=cloudWorld?f.face:foxFace;if(spiritsUI){spiritsUI.drawFollower(ctx,p,76*zoom,moving,direction,cloudWorld&&moving?f.stride:clock);return;}if(art.foxWalk){sprite(art.foxWalk,moving?Math.floor(foxWalk)%4:Math.sin(clock*.7)>.995?7:6,4,2,p,76*zoom,moving&&foxFace>0,.95);}else if(art.fox){sprite(art.fox,0,1,1,p,70*zoom,false,.92);}}
// Organic banks, shallow shelves and broken reflections share the terrain plane.
function naturalWater(x,y,width,height,seed){
 const p=point(x,y);if(p.x+(width*1.17+18)*zoom<0||p.x-(width*1.17+18)*zoom>W||p.y+(height*1.17+18)*zoom<0||p.y-(height*1.17+18)*zoom>H)return;
 drawLakeSurface(ctx,p,zoom,width,height,seed,clock,reduced);
}
// Static minimap pixels are shared across frames; only the hero marker moves.
const pocketMapLayout=matchMedia('(any-pointer:coarse) and (max-width:1400px)');
const minimap=document.createElement('canvas');minimap.width=108;minimap.height=88;
{const m=minimap.getContext('2d'),sx=106/WORLD_WIDTH,sy=86/WORLD_HEIGHT;for(const t of terrain){m.fillStyle=t.x>38?'#8fa88a':t.y>32?'#b6bf83':t.x>24?'#a8aaa0':'#a5bc86';m.fillRect(t.x*sx,t.y*sy,sx+.1,sy+.1);}m.fillStyle='#806a41';for(const p of Object.values(destinations)){m.beginPath();m.ellipse(p.x*sx,p.y*sy,2,2,0,0,Math.PI*2);m.fill();}}
const perfEnabled=new URLSearchParams(location.search).has('perf'),perfFrames=[],perfCPU=[],perfHistory=[],perfNight=[];
let perfAt=0;
const perfSession=performanceSession();let renderCPU=0,groundCPU=0;
let frameActorCost=[],heroFrameCost=null;const heavyFrames=[];
const perfHUD=perfEnabled?document.createElement('output'):null;
if(perfHUD){perfHUD.className='performance-hud';perfHUD.setAttribute('aria-label','Performance monitor');document.querySelector('.stage').append(perfHUD);}
function recordPerformance(ms,frame,cpu){
 if(!perfHUD||document.hidden)return;
 if(cpu>16){heavyFrames.push({at:Math.round(ms),cpu:+cpu.toFixed(1),render:renderCPU,ground:groundCPU,actors:frameActorCost,hero:heroFrameCost});if(heavyFrames.length>30)heavyFrames.shift();perfHUD.dataset.heavyFrames=JSON.stringify(heavyFrames);}
 if(frame>0&&frame<60000){perfFrames.push(frame);perfCPU.push(cpu);perfSession.add(frame,cpu);}
 if(ms-perfAt<1000)return;perfAt=ms;
 if(perfFrames.length){
  const sorted=[...perfFrames].sort((a,b)=>a-b),mean=perfFrames.reduce((a,b)=>a+b,0)/perfFrames.length;
  const sample={seconds:Math.round(ms/1000),phase:defense.phase,creatures:s.objects.filter(o=>o.raid&&o.hp>0).length,fps:+(1000/mean).toFixed(0),p95:+sorted[Math.floor((sorted.length-1)*.95)].toFixed(1),cpu:+(perfCPU.reduce((a,b)=>a+b,0)/perfCPU.length).toFixed(1)};
  perfHistory.push({...sample,render:renderCPU,ground:groundCPU});if(perfHistory.length>1200)perfHistory.shift();perfHUD.dataset.samples=JSON.stringify(perfHistory);perfHUD.dataset.session=JSON.stringify(perfSession.snapshot());
  if(sample.phase==='night'){perfNight.push(sample);if(perfNight.length>60)perfNight.shift();perfHUD.dataset.nightSamples=JSON.stringify(perfNight);}
  perfHUD.textContent=`FPS ${sample.fps} · p95 ${sample.p95}ms · CPU ${sample.cpu}ms`;
 }
 perfFrames.length=perfCPU.length=0;
}
function drawGround(){
 const tiles=terrain.filter(({x,y})=>{const p=point(x,y);return p.x>-110&&p.x<W+110&&p.y>-80&&p.y<H+100;});
 drawOrganicCliffs(ctx,art.skyCliff,coastContours,point,W,H,zoom,ox,oy);
 ctx.save();traceIslandContour(ctx,coastContours,point,zoom);ctx.clip('evenodd');ctx.fillStyle='#aab38a';ctx.fillRect(0,0,W,H);
 // Meadow surface and hand-drawn grass flecks.
 for(const{x,y}of tiles){poly([point(x-.5,y-.5),point(x+.5,y-.5),point(x+.5,y+.5),point(x-.5,y+.5)],regionColors[regionAt(x,y)][Math.floor(Math.abs(rng(x*7+y))*3)]);if(!art.ground)for(let i=0;i<3;i++){const p=point(x+rng(x*29+y+i)*.35,y+rng(y*33+x+i)*.35);ctx.strokeStyle='#7f9b5d45';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-2*zoom,p.y-4*zoom);ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+3*zoom,p.y-3*zoom);ctx.stroke();}}
 // Material-backed meadow planes share the same world projection as actors.
 // One continuous meadow texture also covers the decorative shoreline lip.
 material(0,[{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}],0);
 const meadow=textureCache.get(0);if(meadow){const pattern=ctx.createPattern(meadow,'repeat');pattern.setTransform({a:.38*zoom,b:.19*zoom,c:-.38*zoom,d:.19*zoom,e:ox,f:oy});ctx.save();ctx.globalAlpha=.82;ctx.fillStyle=pattern;ctx.fillRect(0,0,W,H);ctx.restore();}
 for(const{x,y}of tiles){const k=`${x},${y}`;if(s.tiles.has(k))continue;if(worldTrails.has(k)){material(1,[point(x-.28,y-.28,.4),point(x+.28,y-.28,.4),point(x+.28,y+.28,.4),point(x-.28,y+.28,.4)],.6);continue;}const region=regionAt(x,y);if((x*13+y*7)%5===0&&['south','forest','wildwood'].includes(region)){const colors=region==='south'?['#f2d897','#f3c3bc','#fbf0d1']:region==='wildwood'?['#b8d6da','#bdd1be','#e3d2ec']:['#e2e4b6','#d2d7ad','#e8d8c0'];for(let i=0;i<3;i++){const p=point(x+Math.sin(i*4+x)*.25,y+Math.cos(i*3+y)*.25,2);ellipse(p.x,p.y,2.1*zoom,1.3*zoom,colors[i]);}}}
 ctx.restore();traceIslandContour(ctx,coastContours,point,zoom);ctx.strokeStyle='#6c7e51';ctx.lineWidth=3*zoom;ctx.stroke();
}
function cachedGround(){
 const key=`${W},${H},${zoom},${s.tiles.size},${!!art.ground},${!!art.skyCliff}`;
 groundReady=groundCache.draw(ctx,{key:cloudWorld?key+':'+cloudGroundRevision:key,owner:cloudWorld?cloudGroundOwner:s,width:W,height:H,x:ox,y:oy});
 if(perfEnabled)canvas.dataset.groundWork=JSON.stringify(groundCache.stats());
}
const caveArtBounds={left:300,right:300,above:450,below:140};
const caveSearchBounds={left:300+70*CAVE_ENTRANCE_SEARCH_RADIUS,right:300+70*CAVE_ENTRANCE_SEARCH_RADIUS,above:450+36*CAVE_ENTRANCE_SEARCH_RADIUS,below:140+36*CAVE_ENTRANCE_SEARCH_RADIUS};
function render(){if(!prepareMapFrame())return;heroHitPosition=null;followerHitPosition=null;enemyHits.clear();const renderStart=perfEnabled?performance.now():0;ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.filter='none';ctx.clearRect(0,0,canvas.width,canvas.height);ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);drawSkyBackdrop(ctx,W,H);
 if(perfEnabled)frameActorCost=[];
 drawSkyDistance(ctx,art.skyIsland,W,H,clock,reduced,camera);
 const center=point(7.5,7);ellipse(center.x+25*zoom,center.y+128*zoom,330*zoom,121*zoom,'#557d7020');
 const groundStart=perfEnabled?performance.now():0;cachedGround();if(perfEnabled)groundCPU=+(performance.now()-groundStart).toFixed(1);
 const tiles=mode==='build'?terrain.filter(({x,y})=>{const p=point(x,y);return p.x>-110&&p.x<W+110&&p.y>-80&&p.y<H+100;}):[];
 // Winding path, mossy stepping stones, pond, and a falling stream.
 for(let i=0;i<12;i++){const x=7+Math.sin(i*.5)*.7,y=3+i*.65;material(1,[point(x-.46,y-.46,1),point(x+.46,y-.46,1),point(x+.46,y+.46,1),point(x-.46,y+.46,1)],.7);}
 naturalWater(11,8,60,28,1);naturalWater(15,25,162,72,3);naturalWater(48,43,205,88,5);
 for(const[k,v]of s.tiles){if(!v.floor)continue;const[x,y]=tileCoordinates(k);if(!projectedVisible(point(x,y),W,H,zoom))continue;floor(x,y);}
 drawQuestBridge(ctx,point,zoom,taskWorldDone(s,'bridge'));
 for(const[k,v]of s.tiles){const[x,y]=tileCoordinates(k);if(!projectedVisible(point(x,y),W,H,zoom))continue;for(const id of ['stonepath','smallbridge','flowerbed'])if(v[id])drawVillageDecor(ctx,point(x,y),zoom,id);}
 // Distinct landmarks make the enlarged areas more than empty extra grass.
 for(let x=26;x<=30;x++)for(let y=18;y<=22;y++)if(!s.tiles.has(`${x},${y}`)){diamond(x,y,.5,'#b7b7a19a');material(1,[point(x-.48,y-.48,1),point(x+.48,y-.48,1),point(x+.48,y+.48,1),point(x-.48,y+.48,1)],.74);}
 if(mode==='build'){for(const{x,y}of tiles)diamond(x,y,3,'#ffffff06','#ffffff28');if(hover&&land(hover.x,hover.y)){if(blueprint){const p=planPreview();const unique=new Map(p.parts.map(t=>[t.x+','+t.y,t]));for(const t of unique.values())diamond(t.x,t.y,5,p.ok?'#b2f5c480':'#edaaa880',p.ok?'#e2ffe0':'#fff0ec');if(p.ok){ctx.save();ctx.globalAlpha=.42;for(const t of p.parts)if(t.tool==='wall')wall(t.x,t.y,t.rotation,0,false,['cottage','family','lodge','studio','hall'].includes(blueprint));const roofTiles=new Map(p.parts.filter(t=>t.tool==='roof').map(t=>[t.x+','+t.y,{roof:true}]));for(const r of roofGroups({tiles:roofTiles}))roof(r.x,r.y,r.width,r.height);ctx.restore();}$('build-selection').textContent=(planLabels[blueprint]||blueprints[blueprint]?.name)+' · '+(p.ok?'Click to build':p.message);}else{diamond(hover.x,hover.y,5,'#fff5b290','#fffbdb');if(tool==='wall'){ctx.save();ctx.globalAlpha=.55;wall(hover.x,hover.y,rotation);ctx.restore();}}}}
 else if(path.length){const p=path.at(-1);diamond(p.x,p.y,3,'#fff5b250','#fffbdb');}
 if(mode==='build'&&hover&&!blueprint&&!editAction){const reason=buildRestriction(hover.x,hover.y,tool);canvas.dataset.buildRestriction=reason||'';if(reason){diamond(hover.x,hover.y,6,'#d94c4cb0','#fff0ec');const p=point(hover.x,hover.y,18);ctx.save();ctx.font=`bold ${23*zoom}px Inter, Noto Sans TC, sans-serif`;ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText('×',p.x,p.y);ctx.restore();$('build-selection').textContent=reason;}}
 if(mode==='build'){
  if(pendingBuild?.move){ctx.save();ctx.globalAlpha=.48;const roofs=new Map();for(const p of pendingBuild.parts){diamond(p.x,p.y,5,pendingBuild.ok?'#b2f5c4':'#edaaa8','#fff7dc');if(p.tile.wall!==undefined)for(const direction of wallDirections(p.tile.wall))wall(p.x,p.y,direction);if(p.tile.roof)roofs.set(`${p.x},${p.y}`,{roof:true});}for(const r of roofGroups({tiles:roofs}))roof(r.x,r.y,r.width,r.height);ctx.restore();}
 }
 if(mode==='build'&&blueprint&&hover)$('build-selection').textContent=planPreview().ok?(pendingBuild?'Tap ✓ Place here, or Cancel.':'Tap a spot to preview your home.'):planPreview().message;
 drawGatheringCalm(ctx,s,defense,point,zoom);
 const landmarkLabels=[],items=s.objects.filter(o=>!isClearedMeadowTree(o)&&(o.hp>0||o.fade>0&&(!cloudWorld||o.type!=='slime'))).filter(o=>actorVisible(point(o.x,o.y),o.type==='slime'?summonedRenderSize(o,(encounterFor(o)||creatureKinds[o.kind]||creatureKinds.moss).size):200,W,H,zoom)).map(o=>({actor:o.type+':'+(o.kind||o.id),depth:o.x+o.y,draw:()=>o.type==='tree'?biomeTree(o):o.type==='rock'?rock(o):animatedSlime(o)}));
 if(cloudWorld||islandFlight.active){const layer=islandFlight.active?flightImpact:groundImpact;for(const o of layer.fading(cloudWorld?performance.now()/1000:clock)){const p=point(o.x,o.y);if(actorVisible(p,summonedRenderSize(o,(encounterFor(o)||creatureKinds[o.kind]||creatureKinds.moss).size),W,H,zoom))items.push({depth:o.x+o.y,draw:()=>drawFadingEnemy(o)});}}
 for(const l of landmarks){const p=point(l.x,l.y);if(p.x<-180||p.x>W+180||p.y<-60||p.y>H+230)continue;const visited=s.exploration?.visited?.includes(l.id);ctx.strokeStyle=l.color+'88';ctx.lineWidth=1.5*zoom;ctx.beginPath();ctx.ellipse(p.x,p.y,34*zoom,15*zoom,0,0,Math.PI*2);ctx.stroke();
 
  landmarkLabels.push({p,text:(visited?'✓ ':'◇ ')+l.name});}
 for(const o of scenery(s)){const p=point(o.x,o.y),margin=o.size*zoom;if(!sceneryVisible(p,margin,W,H))continue;items.push({depth:o.x+o.y,draw:()=>{ctx.save();ctx.globalAlpha=occlusionAlpha(point(o.x,o.y),point(s.hero.x,s.hero.y),o.size*.4*zoom,o.size*zoom);prop(o.prop,o.x,o.y,o.size);ctx.restore();}});}
 const christmasTree=christmasTreeActor(cloudChristmasTree(s),ctx,point,point(s.hero.x,s.hero.y),zoom,W,H);
 if(christmasTree)items.push(christmasTree);
 const storyGift=gathering?.active();if(storyGift){const at=point(storyGift.x,storyGift.y);if(projectedVisible(at,W,H,zoom))items.push({depth:storyGift.x+storyGift.y+.05,draw:()=>drawHomeGift(ctx,storyGift,point,zoom,giftImage(storyGift.kind),gathering.selected()===storyGift.kind,gathering.progress())});const p=at;canvas.dataset.storyGift=JSON.stringify({kind:storyGift.kind,x:p.x,y:p.y,selected:gathering.selected()===storyGift.kind});}else canvas.dataset.storyGift='';
 const homeLevels=buildingTopology().levels;
 const inside=homesUI?.onIsland()?islandHouseView(s):null;
 if(inside?.level>0)for(const key of inside.tiles){const [x,y]=tileCoordinates(key);items.push({depth:x+y-.5,draw:()=>{ctx.save();ctx.translate(0,-inside.level*62*zoom);floor(x,y);ctx.restore();}});}
 const occupant=inside?homesUI.islandActors(inside,items,ctx,point,zoom):null;
 for(const[k,v]of s.tiles){const[x,y]=tileCoordinates(k),levels=inside?.tiles.has(k)?inside.level+1:homeLevels.get(k)||1;if(!projectedVisible(point(x,y),W,H,zoom,{above:levels*62+190}))continue;if(v.wall!==undefined)items.push({depth:x+y-.45,draw:()=>{ctx.save();if((defense.damage.get(k)||0)>=structureMax(s,k))ctx.globalAlpha=.25;for(let level=0;level<levels;level++)for(const dir of wallDirections(v.wall)){
   if(inside?.tiles.has(k)&&dir>=2&&level===inside.level)continue;
   wall(x,y,dir,level*62,!!v.window||level>0,homeLevels.has(k));
  }ctx.restore();drawBuildingCondition(ctx,s,defense,k,point(x,y),zoom,clock);}});if(v.gate&&!inside?.tiles.has(k)&&levels>1)items.push({depth:x+y-.45,draw:()=>{for(let level=1;level<levels;level++)for(const[dx,dy,dir]of [[0,-1,0],[-1,0,1],[0,1,2],[1,0,3]])if(!s.tiles.get(`${x+dx},${y+dy}`)?.floor)wall(x,y,dir,level*62,true,true);}});if(v.lantern)items.push({depth:x+y,draw:()=>{lantern(x,y);drawBuildingCondition(ctx,s,defense,k,point(x,y),zoom,clock);}});}
 if(!hideRoofs)for(const group of buildingTopology().roofs){if(inside&&group.cells.some(p=>inside.tiles.has(p.x+','+p.y)))continue;const levels=Math.max(...group.cells.map(p=>homeLevels.get(p.x+','+p.y)||1));if(!roofVisible(group,levels,point,zoom,W,H))continue;items.push({depth:Math.max(...group.cells.map(p=>p.x+p.y))+.7,draw:()=>{ctx.save();if(group.cells.some(p=>Math.hypot(s.hero.x-p.x,s.hero.y-p.y)<2||!islandFlight.active&&Math.hypot(s.fox.x-p.x,s.fox.y-p.y)<2||ISLAND_TASKS.some(t=>!t.art&&Math.hypot(t.x-p.x,t.y-p.y)<2)))ctx.globalAlpha=.25;roof(group.x,group.y,group.width,group.height,(levels-1)*62);ctx.restore();}});}
 if(mode==='build'&&selectedKey){const[x,y]=selectedKey.split(',').map(Number);diamond(x,y,5,'#c0eaf260','#e7fdff');}
 for(const[k,v]of s.tiles){const[x,y]=tileCoordinates(k);if(!projectedVisible(point(x,y),W,H,zoom))continue;if(v.gate||v.tower||v.frost||v.campfire||v.garden)items.push({depth:x+y,draw:()=>{ctx.save();if((defense.damage.get(k)||0)>=structureMax(s,k))ctx.globalAlpha=.25;if(v.gate&&inside?.id!==k)gateway(x,y,gateDirection(s,x,y),homeLevels.has(k));if(v.tower)prop(3,x,y,150);if(v.frost)prop(4,x,y,135);if(v.campfire)campfire(x,y);if(v.garden)garden(x,y,k);ctx.restore();drawBuildingCondition(ctx,s,defense,k,point(x,y),zoom,clock);}});}
 for(const[k,v]of s.tiles){const[x,y]=tileCoordinates(k);if(!projectedVisible(point(x,y),W,H,zoom))continue;for(const id of decorNames.filter(id=>!['stonepath','smallbridge','flowerbed'].includes(id)))if(v[id])items.push({depth:x+y,draw:()=>drawVillageDecor(ctx,point(x,y),zoom,id)});}
 items.push({depth:14,draw:()=>{prop(5,7,7,106);const p=point(7,7,42),g=ctx.createRadialGradient(p.x,p.y,1,p.x,p.y,37*zoom);g.addColorStop(0,'#c9ffe827');g.addColorStop(1,'#c9ffe800');ellipse(p.x,p.y,37*zoom,37*zoom,g);}});
 for(const resident of spiritsUI?.residents()||[])if(resident.spirit&&projectedVisible(point(resident.x,resident.y),W,H,zoom))items.push({depth:resident.x+resident.y,draw:()=>{const p=point(resident.x,resident.y);shadow(p,18);spiritsUI.draw(ctx,resident.spirit,p,74*zoom,resident.moving,resident.direction,resident.time);}});
 // Cull using the fixed landmark before searching, padding for the farthest
 // possible valid entrance. Reuse the resolved spot for the cave and its name.
 const visibleCaves=caveUI?.entries(p=>projectedVisible(point(p.x,p.y),W,H,zoom,caveSearchBounds))
  .filter(p=>projectedVisible(point(p.x,p.y),W,H,zoom,caveArtBounds))||[];
 for(const p of visibleCaves)items.push({depth:p.x+p.y,draw:()=>p.cave.drawEntrance(ctx,point,zoom,p)});
 if(islandTasks)items.push(islandTasks.cubActor(ctx,point,zoom),...islandTasks.actors(ctx,point,zoom),islandFlowerActor(ctx,point,zoom,ISLAND_TASKS.find(task=>task.id==='garden'),taskWorldDone(s,'garden')));
 const taskNpcActors=[...(islandTasks?.npcActors?.(ctx,point,zoom)||[]),...(companionHelp?.npcActors?.(ctx,point,zoom)||[])];
 const follower=cloudWorld?followerDisplay.view:s.fox;
 spiritActors=[
  ...taskNpcActors.map(actor=>actor.npc),
  ...(spiritsUI?.residents()||[]).filter(actor=>actor.spirit).map(actor=>({...actor,name:actor.spirit.name})),
 ];
 items.push(...taskNpcActors);
 if(connectedTrail&&!cloudView?.cave&&!cloudView?.flight?.active)items.push(...connectedTrail.actors(ctx,point,zoom));
 for(const o of starterSkyPatrols(islandFlight,s.hero))if(o.hp>0){const p=point(o.x,o.y);if(actorVisible(p,(encounterFor(o)||creatureKinds[o.kind]||creatureKinds.moss).size,W,H,zoom,{flying:true}))items.push({actor:'sky:'+o.kind,depth:o.x+o.y,draw:()=>animatedSlime(o)});}items.push({actor:'hero',depth:occupant?occupant.x+occupant.y+.01:s.hero.x+s.hero.y,draw:()=>hero(occupant?.moving??s.hero.moving,occupant)});if(!inside&&!islandFlight.active){
  const player=point(s.hero.x,s.hero.y),pet=point(follower.x,follower.y);
  const side=heroLocomotion.facing==='left'||heroLocomotion.facing==='right';
  const overlapsHand=Math.abs(pet.x-player.x)<58*zoom&&Math.abs(pet.y-player.y)<42*zoom;
  const depth=side&&overlapsHand&&!attackTime&&sharedWalkFamily(s.weapon||'practice')==='sword'
   ?Math.min(follower.x+follower.y,s.hero.x+s.hero.y-.01):follower.x+follower.y;
  items.push({actor:'follower',depth,draw:fox});
 }items.sort((a,b)=>a.depth-b.depth).forEach(i=>{const at=perfEnabled?performance.now():0;i.draw();if(perfEnabled&&performance.now()-at>4)frameActorCost.push({actor:i.actor||'scenery',depth:i.depth,npc:i.npc||null,cpu:+(performance.now()-at).toFixed(1)});});
 if(islandFlight.seeded)canvas.dataset.islandFlight=JSON.stringify({active:islandFlight.active,heading:flightPresentation.heading(heroLocomotion.facing),facing:heroLocomotion.facing,hero:{x:s.hero.x,y:s.hero.y},anchor:islandFlight.anchor,foes:islandFlight.foes.map(o=>({id:o.id,hp:o.hp,...point(o.x,o.y)}))});
 if(tourPoint){const npcSample=JSON.stringify(taskNpcActors.map(actor=>actor.npc));if(canvas.dataset.taskNpcs!==npcSample)canvas.dataset.taskNpcs=npcSample;}
 if(tourPoint){const o=s.objects.find(o=>o.kind===stormhornKind);canvas.dataset.stormhorn=JSON.stringify({hero:{x:s.hero.x,y:s.hero.y,hp:s.hp},creative:s.creative,phase:defense.phase,paused:defense.paused,boss:o?{id:o.id,hp:o.hp,maxHp:o.maxHp,x:o.x,y:o.y,screen:point(o.x,o.y),windup:o.windup,move:o.intent?.move||o.dash?.move||null,turn:o.turn}:null,shots:encounterShots(s).filter(p=>p.kind===stormhornKind).length});}
 if(tourPoint&&new URLSearchParams(location.search).get('stress')==='summons')canvas.dataset.summoners=JSON.stringify({hero:{...s.hero,hp:s.hp},creative:s.creative,phase:defense.phase,paused:defense.paused,mothers:s.objects.filter(isSummoner).map(o=>({id:o.id,kind:o.kind,hp:o.hp,windup:o.windup,move:o.intent?.move||null,...summonerState(o),screen:point(o.x,o.y)})),allies:s.objects.filter(o=>o.isSummoned).map(o=>({id:o.id,kind:o.kind,hp:o.hp,wake:o.summonedWake,life:o.summonedLife,parent:o.summonedBy,x:o.x,y:o.y,screen:point(o.x,o.y)}))});
 const flyingGift=gathering?.flight();if(flyingGift){const t=1-flyingGift.life/.6,a=point(flyingGift.x,flyingGift.y),b=point(flyingGift.to.x,flyingGift.to.y,60),size=(70-35*t)*zoom,img=giftImage(flyingGift.kind);if(img?.complete&&img.naturalWidth){ctx.save();ctx.globalAlpha=1-t;ctx.drawImage(img,a.x+(b.x-a.x)*t-size/2,a.y+(b.y-a.y)*t-size*.8,size,size);ctx.restore();}}
 const selectedObject=mode==='explore'?selectedInteraction(s,islandFlight.active?islandFlight.foes.find(o=>o.id===islandFlight.target):target,buildingActions.selectedKey(),pendingHome||selectedHome):null;
 canvas.dataset.selectedInteraction=selectedObject?.label||'';
 if(tourPoint&&new URLSearchParams(location.search).get('stress')==='combat')canvas.dataset.combatPreview=JSON.stringify({weapon:s.weapon||'practice',strikeWeapon:strike?.weapon?.id||null,audio:sounds.status(),hero:{x:s.hero.x,y:s.hero.y,hp:s.hp},target:target?.id||null,cooldown,attackTime,path:path.length,creatures:s.objects.filter(o=>o.type==='slime').map(o=>({id:o.id,hp:o.hp,...point(o.x,o.y)}))});
 if(tourPoint&&new URLSearchParams(location.search).get('stress')==='ground-gait')canvas.dataset.groundGait=JSON.stringify({hero:s.hero,paused:defense.paused,creatures:s.objects.filter(o=>GROUND_GAIT_ART[o.kind]).map(o=>({id:o.id,kind:o.kind,tile:{x:o.x,y:o.y},moving:!!o.moving,walk:o.walk||0,frame:groundGaitFrame(o),facing:o.facing,ready:!!adventureArtwork.get(GROUND_GAIT_ART[o.kind]),...point(o.x,o.y)}))});
 // Labels are screen UI, not scenery: branches and roofs must not erase names.
 if(!inside)for(const actor of taskNpcActors)actor.drawName?.();
 drawInteractionSelection(ctx,selectedObject,point,zoom,W,H);
 for(const p of visibleCaves)p.cave.drawSign(ctx,point,zoom,p);
 snowUI?.drawGate(ctx,point,zoom);
 companionHelp?.draw(ctx,point,zoom);
 buddyRequests?.draw(ctx,point,zoom);
 speakingInvitation?.draw(ctx,point,zoom,clock);
 islandTasks?.draw(ctx,point,zoom);
const hoveredObject=!inside&&mode==='explore'&&!islandFlight.active&&pointerPosition&&!defense.paused?(islandTasks?.interaction(pointerPosition.x,pointerPosition.y,point,zoom)||companionHelp?.interaction?.(pointerPosition.x,pointerPosition.y,point,zoom)||caveUI?.interaction(pointerPosition.x,pointerPosition.y,point,zoom)||pickInteraction(s,pointerPosition.x,pointerPosition.y,tileAt(pointerPosition.x,pointerPosition.y),point,zoom,gathering?.active(),enemyHits)):null;
 canvas.dataset.hoveredInteraction=hoveredObject?.label||'';
 const hoverCursor=hoveredObject?'pointer':'';if(canvas.style.cursor!==hoverCursor)canvas.style.cursor=hoverCursor;
 drawHoverInteraction(ctx,hoveredObject,point,zoom);
 // Keep distant landmark names in Places. Nearby labels must not cover the
 // player's silhouette or HP, nor stack over another landmark name.
 const heroLabelPoint=point(s.hero.x,s.hero.y),placedLandmarkLabels=[];
 for(const {p,text}of landmarkLabels){if(Math.hypot(p.x-heroLabelPoint.x,p.y-heroLabelPoint.y)>210*zoom)continue;ctx.font=`600 ${11*zoom}px Inter, Noto Sans TC, sans-serif`;const width=ctx.measureText(text).width+20*zoom,y=p.y+23*zoom,box={x:p.x-width/2,y,w:width,h:22*zoom},heroHalfWidth=ISLAND_HERO_BASE_SIZE/3*zoom;if(box.x<heroLabelPoint.x+heroHalfWidth&&box.x+box.w>heroLabelPoint.x-heroHalfWidth&&box.y<heroLabelPoint.y+15*zoom&&box.y+box.h>heroLabelPoint.y-(ISLAND_HERO_BASE_SIZE+33)*zoom)continue;if(placedLandmarkLabels.some(b=>box.x<b.x+b.w+6&&box.x+box.w+6>b.x&&box.y<b.y+b.h+6&&box.y+box.h+6>b.y))continue;placedLandmarkLabels.push(box);ctx.fillStyle='#fffbeddd';ctx.beginPath();ctx.roundRect(box.x,y,width,box.h,8*zoom);ctx.fill();ctx.textAlign='center';ctx.fillStyle='#254d43';ctx.fillText(text,p.x,y+15*zoom);ctx.textAlign='start';}
 drawSpells();if(cloudWorld||islandFlight.active)(islandFlight.active?flightImpact:groundImpact).draw(ctx,point,zoom,cloudWorld?performance.now()/1000:clock);drawEncounterWarnings(ctx,s,point,zoom,cloudWorld?cloudSpells:null,performance.now());drawSkyThreats(ctx,islandFlight,point,zoom,cloudWorld&&islandFlight.active?airSpells:null,performance.now());drawHeroVitals(ctx,occupant?point(occupant.x,occupant.y,occupant.z):point(s.hero.x,s.hero.y),zoom,s.hp,s.creative,hurt,maxHeroHp(s),s.backpack?.heroName,{width:W,height:H});
 for(const shot of defense.shots){const t=1-shot.life/shot.total,a=point(shot.x,shot.y,75),b=point(shot.target.x,shot.target.y,22),x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;ctx.strokeStyle=shot.frost?'#d2fbff':'#ffde88';ctx.lineWidth=shot.frost?4:3;ctx.beginPath();ctx.moveTo(x-(b.x-a.x)*.09,y-(b.y-a.y)*.09);ctx.lineTo(x,y);ctx.stroke();ellipse(x,y,3,3,shot.frost?'#fff':'#ffebaa');}
 for(const r of rings){const p=point(r.x,r.y);ctx.globalAlpha=r.life*2;ctx.strokeStyle=r.color;ctx.lineWidth=4*zoom;ctx.beginPath();ctx.ellipse(p.x,p.y-22*zoom,(1-r.life)*55*zoom,(1-r.life)*35*zoom,0,0,Math.PI*2);ctx.stroke();}ctx.globalAlpha=1;
 for(const l of labels){const p=point(l.x,l.y,65+(1.5-l.life)*23);ctx.globalAlpha=Math.min(1,l.life*2);ctx.font=`bold ${14*zoom}px sans-serif`;ctx.textAlign='center';ctx.strokeStyle='#44665b';ctx.lineWidth=4;ctx.strokeText(l.text,p.x,p.y);ctx.fillStyle='#fff1c2';ctx.fillText(l.text,p.x,p.y);}ctx.globalAlpha=1;ctx.textAlign='start';
 if(heroHitPosition)heroHitFeedback.draw(ctx,heroHitPosition,heroDrawSize(zoom,ISLAND_HERO_BASE_SIZE),hitTime(),{reduced,width:W,height:H});
 // Map overview keeps the much larger world readable without shrinking it.
 if(!starterTools(s).simple){
  const pocketControls=cloudWorld&&pocketMapLayout.matches&&!document.documentElement.classList.contains('pocket-open');
  // Touch play reserves the top-right rows for Menu and Fly.
  const mx=W-126,my=pocketControls?124:22,mxs=106/WORLD_WIDTH,mys=86/WORLD_HEIGHT;
  ctx.save();ctx.fillStyle='#fffbeddd';ctx.beginPath();ctx.roundRect(mx-8,my-8,122,102,12);ctx.fill();ctx.drawImage(minimap,mx,my);for(const t of islandTasks?.mapMarks()||[]){ellipse(mx+t.x*mxs,my+t.y*mys,3.5,3.5,'#705a2c');ellipse(mx+t.x*mxs,my+t.y*mys,2,2,'#ffdf81');}const bigBoss=s.objects.find(o=>o.kind===stormhornKind&&o.hp>0);if(bigBoss){ellipse(mx+bigBoss.home.x*mxs,my+bigBoss.home.y*mys,5,5,'#ad5b47');ctx.font='750 8px Inter, Noto Sans TC, sans-serif';ctx.fillStyle='#fff4d3';ctx.textAlign='center';ctx.fillText('B',mx+bigBoss.home.x*mxs,my+bigBoss.home.y*mys+3);}ellipse(mx+s.hero.x*mxs,my+s.hero.y*mys,3.5,3.5,'#244e41');ctx.restore();}
 for(const p of particles){const a=point(p.x,p.y,p.z);ctx.globalAlpha=Math.max(0,p.life);ellipse(a.x,a.y,2.5*zoom,2.5*zoom,p.color);}ctx.globalAlpha=1;
 for(let i=0;i<16;i++){const a=point(2+(i*3.73)%11,2+(i*2.77)%10,10+(reduced?0:Math.sin(clock*.7+i)*9));ellipse(a.x,a.y,1.4*zoom,1.4*zoom,'#ffebaf99');}
 const darkness=defense.phase==='night'?.26:defense.phase==='dusk'?.18*(1-defense.time/8):defense.phase==='dawn'?.2*defense.time/7:0;if(darkness){ctx.fillStyle=`rgba(23,35,77,${darkness})`;ctx.fillRect(0,0,W,H);}if(defense.paused){ctx.fillStyle='#17382a88';ctx.fillRect(0,0,W,H);ctx.fillStyle='#fff5d1';ctx.font='bold 32px Georgia';ctx.textAlign='center';ctx.fillText('Paused',W/2,H/2);ctx.textAlign='start';}
 if(perfEnabled)renderCPU=+(performance.now()-renderStart).toFixed(1);
}
// A grounded arrival never waits for airborne enemies or off-screen map art.
async function warmFlightArt(){const flying=await prepareFlyingCreatures();let frames=0;for(const image of new Set(flying)){frames+=(await prepareCreatureFrames([image],layers=>enemyHits.prepare(layers))).frames;await new Promise(done=>setTimeout(done,0));}canvas.dataset.creaturePreparation=JSON.stringify({frames});}
if(saved.flight?.active)sceneLoads.push(warmFlightArt());else if(!cloudWorld)backgroundSceneJobs.unshift(warmFlightArt); // Online wings load on sight, never all seven while fighting inland.
backgroundSceneJobs.push(prepareIslandFlowers,prepareLostPup,async()=>{canvas.dataset.companionPreparation=JSON.stringify(await spiritsUI?.prepare());});
let backgroundStarted=false,optionalArtworkAfter=0;
function optionalArtworkAllowed(){return !document.hidden&&!cloudView?.cave&&!caveUI?.isOpen()&&!realmUI?.isOpen()&&!snowUI?.isOpen();}
async function warmDistantScene(){
 backgroundStarted=true;
 const idle=()=>new Promise(resolve=>{if(typeof requestIdleCallback==='function')requestIdleCallback(resolve,{timeout:180});else setTimeout(resolve,16);});
 while(backgroundSceneJobs.length){await idle();if(!optionalArtworkAllowed()){backgroundStarted=false;return;}const job=backgroundSceneJobs.shift();if(job)try{await job();}catch(error){console.warn('Optional island art:',error?.name);}}
 await idle();if(!optionalArtworkAllowed()){backgroundStarted=false;return;}
 // A bulk mask readback can stall input just after the island opens.
 for(const image of new Set(Object.values(art))){if(!optionalArtworkAllowed()){backgroundStarted=false;return;}enemyHits.prepare([image]);await idle();}
 canvas.dataset.spritePreparation=JSON.stringify(await prepareSceneSprites(art,sprite,idle));
 if(art.props)canvas.dataset.treePreparation=JSON.stringify(prepareLocalOcclusion(ctx,sceneryCell(art.props,atlasRect(art.props.width,art.props.height,3,3,0),151)));
}
// groundArrival is determined before scheduling art downloads.
const entryRig=drawEquipment,entryLoadout=rareArmorLoadout(s),entryWeapon=s.weapon||'practice';
warmPaintedGear(entryLoadout,entryWeapon);
if(woodenSwordArtworkMatches(entryLoadout,entryWeapon)){
 const warm=warmWoodenSwordFrames(undefined,entryLoadout.heroGender);
 if(woodenChopTour)sceneLoads.push(warm);
}
const rigJob=prepareRig(entryRig,entryLoadout,entryWeapon,()=>false,(groundArrival||caveArrival)?'entry':'all');
if(groundArrival||caveArrival)backgroundSceneJobs.unshift(()=>prepareRig(entryRig,entryLoadout,entryWeapon,()=>entryRig!==drawEquipment,'remaining'));
let sceneLoaded=false;let finishedEntryJobs=0;
const entryArtReady=Promise.allSettled(sceneLoads.map(async job=>{
 try{return await job;}finally{finishedEntryJobs++;}
}));
function updateEntryPercent(){
 const assets=sceneLoads.length?finishedEntryJobs/sceneLoads.length:1;
 const pct=40+Math.floor(40*assets)+(sceneLoaded?8:0)+(groundReady?5:0)+(canvas.dataset.rigReady==='true'?5:0);
 showEntryPercent(Math.max(entryMeter.value,pct));
}
if(groundArrival)void entryArtReady.then(()=>{sceneLoaded=true;});Promise.all([entryArtReady,rigJob]).then(([,prepared])=>{canvas.dataset.equipmentPreparation=JSON.stringify(prepared);sceneLoaded=prepared.ready||!!cloudWorld;}).catch(error=>{if(cloudWorld){sceneLoaded=true;console.warn('Cloud scene preparation:',error?.name,error?.message);return;}message('Some artwork could not get ready. Try refreshing.');});
const outdoorHeartbeat=createRenderHeartbeat(render);
let cloudView=null,cloudActions=null,cloudTween=null;
let pendingEnemyId=null;
function pendingStrike(id){
 pendingEnemyId=null;if(!id)return;
 const o=s.objects.find(v=>v.id===id&&v.type==='slime'&&v.hp>0);
 if(o&&s.hp>0&&starterTools(s).fight&&!shielded(o)&&!retreatProtected(s,o,encounterFor(o))&&canAttackTarget(s.hero,o,currentWeapon(s).range,(x,y)=>blocked(s,x,y)))pendingEnemyId=id;
}
const followerDisplay=followerTrail(),enemyFrames=actorFrames(),cloudSpells=combatDisplay(),airSpells=combatDisplay({speed:4,duration:.36,sky:true});let lastCombatRevision=null,lastWindup=-Infinity;
const groundImpact=createImpactLayer(),flightImpact=createImpactLayer();
let onlineGroundTarget=null,onlineSkyTarget=null,presentationScene=null,presentationEpoch=null;
function onlineWindup(actor,kind){
 if(kind==='cave_attack'&&cloudView?.cave?.snow){
  snowUI?.previewSwing(actor);
  return;
 }
 if(kind==='sky_attack')onlineSkyTarget=actor?.id??null;
 const now=performance.now(),weapon=currentWeapon(s);
 if(now-lastWindup<Math.max(220,(weapon.cooldown||.5)*1000))return;
 lastWindup=now;sounds.play(weaponCue(weapon,'release'));
 if(actor){onlineBattleScene=musicScene();onlineBattleUntil=now+500;}
 if(kind==='cave_attack'){(cloudView?.cave?.realm?realmUI:caveUI)?.previewSwing(actor);return;}
 const aim=attackAim(s.hero,actor,heroLocomotion.facing,face);attackTime=ONLINE_GROUND_SWING_SECONDS;
 strike={aim,obj:actor,weapon,...(kind==='sky_attack'?{flightFrom:heroLocomotion.facing,flightFace:face}:{})};
 // Keep the last attack facing after release, as in local act(). A fresh
 // movement input is still free to turn the actor on the following tick.
 heroLocomotion.facing=aim.facing;
 face=aim.face;
}
function animateGroundStep(end,duration=TILE_STEP_MS){const before={...s.hero};s.hero.moving=true;cloudTween={start:performance.now(),before,end,duration};heroLocomotion.facing=locomotionFacing(end.x-before.x,end.y-before.y,heroLocomotion.facing);face=stableFacing(end.x-before.x,end.y-before.y,face);}
function acceptOnlineWorld(envelope,keepMotion=false){
 const frameKey=envelope.epoch?envelope.epoch+':'+envelope.sequence:envelope.revision;
 const snow=envelope.snapshot.cave?.snow?envelope.snapshot.cave:null;
 const snowScene=snow&&(snow.hall?'snow-hall':'snow-island');
 if(snowScene&&snowScene===presentationScene&&(envelope.epoch??null)===presentationEpoch){
  // Neither the hidden outdoor terrain nor its panels changed. The snow
  // state still carries its own position, health, attacks and trail actors.
  if(frameKey!==lastCombatRevision){
   lastCombatRevision=frameKey;cloudView={...cloudView,cave:snow,trailFinds:envelope.snapshot.trailFinds};
   s.hp=snow.run.hp;canvas.dataset.cloudRevision=String(envelope.revision);snowUI?.applyCloudView(snow);
  }
  return;
 }
 const previousFlight=cloudView?.flight?.active?cloudView.flight.position:null;
 const next=displayCheckpoint(envelope),before={...s.hero};cloudView=next;s=next.state;registerNpcScene(s,cloudWorld);enemyFrames.accept([...s.objects.filter(o=>o.type==='slime'&&o.hp>0),...(next.flight?.active?next.flight.foes:[])],performance.now());defense=next.defense;bindDefense(s,defense);
 const scene=next.cave?.snow?(next.cave.hall?'snow-hall':'snow-island'):next.cave?.id??(next.flight?.active?'flight':'ground'),epoch=envelope.epoch??null;
 const resetCombat=scene!==presentationScene||epoch!==presentationEpoch;
 if(epoch!==presentationEpoch||next.cave)flightPresentation.reset();
 if(resetCombat){groundImpact.reset();flightImpact.reset();creatureAudio.reset();onlineGroundTarget=onlineSkyTarget=null;presentationScene=scene;presentationEpoch=epoch;}
 if(frameKey!==lastCombatRevision){const now=performance.now()/1000,weapon=currentWeapon(s);
  if(!next.cave){if(heroHitFeedback.observe(s.hp,now,{reset:resetCombat}))sounds.play('hurt');}else if(resetCombat)heroHitFeedback.reset();
  if(scene==='ground'){groundImpact.observe(s.objects.filter(o=>o.type==='slime'),now,weapon,(o,w)=>{if(Math.hypot(o.x-s.hero.x,o.y-s.hero.y)<9)playCombatContact(sounds,o,w,{creature:false});});creatureAudio(s);}
  else if(scene==='flight')flightImpact.observe(next.flight.foes,now,weapon,(o,w)=>playCombatContact(sounds,o,w));
  if(onlineGroundTarget&&!s.objects.some(o=>o.id===onlineGroundTarget&&o.hp>0))onlineGroundTarget=null;
  if(onlineSkyTarget&&!next.flight?.foes.some(o=>o.id===onlineSkyTarget&&o.hp>0))onlineSkyTarget=null;
 }
 const terrainKey=[...s.tiles.keys()].sort().join(';');if(terrainKey!==cloudTerrainKeys){cloudTerrainKeys=terrainKey;cloudGroundRevision++;}
 restoreEncounterShots(s,cloudView.combat?.shots||[]);if(cloudView.flight)Object.assign(islandFlight,cloudView.flight,{landing:0});else Object.assign(islandFlight,{active:false,landing:0});
 if(frameKey!==lastCombatRevision){lastCombatRevision=frameKey;const now=performance.now(),f=cloudView.flight;
  cloudSpells.accept(encounterShots(s),now,(x,y)=>blocked(s,x,y),s.hero,s.objects);
  airSpells.accept(f?.active?f.shots||[]:[],now,()=>false,f?.position,f?.active?f.foes:[]);
 }
 canvas.dataset.cloudRevision=String(envelope.revision);
 for(const m of ['wood','stone','crystal'])$(m).textContent=String(s.materials[m]);
 $('health').textContent='HP '+s.hp+' / '+maxHeroHp(s);
 const diff=Math.hypot(before.x-s.hero.x,before.y-s.hero.y);
 if(scene==='flight'){
  cloudTween=null;
  // Reconcile receipts in the display step, even when incoming data is older
  // than several frames of prediction. Only scene/connection changes snap.
  if(!resetCombat)Object.assign(s.hero,before);
  const direction=cloudActions?.flightDirection(),f=next.flight;
  if(!resetCombat&&!(direction?.x||direction?.y)&&f.target&&previousFlight&&f.position){
   const dx=f.position.x-previousFlight.x,dy=f.position.y-previousFlight.y;
   heroLocomotion.facing=locomotionFacing(dx,dy,heroLocomotion.facing);face=stableFacing(dx,dy,face);
   if(Math.hypot(dx,dy)>.01)flightPresentation.steer(heroLocomotion.facing);
  }
 }
 else if(keepMotion&&!resetCombat){Object.assign(s.hero,{x:before.x,y:before.y,moving:before.moving});}
 else if(!resetCombat&&diff>.01&&diff<=1.5){const end={...s.hero};cloudTween={start:performance.now(),before,end};heroLocomotion.facing=locomotionFacing(end.x-before.x,end.y-before.y,heroLocomotion.facing);face=stableFacing(end.x-before.x,end.y-before.y,face);}else cloudTween=null;
 snowUI?.applyCloudView(snow,resetCombat);
 defenseUI();homesUI?.update();homesUI?.applyLocation();updateHomeAdventure();
 caveUI?.applyCloudView(next.cave?.realm||snow?null:next.cave,resetCombat);realmUI?.applyCloudView(snow?null:next.cave,resetCombat);updateRareGear();
}
function tickOnlineDisplay(dt,ms,frameMs){
 heroTreading=false;
 if(!cloudView?.cave?.snow&&ms>=questBoardDue){questBoardDue=ms+250;questBoard?.update();}
 if(insightsEnabled){
  noteIslandMilestones();
  if(cloudView?.cave&&!cloudView.cave.realm){
   if(caveUI?.cloudPrepared()){
    if(!caveSlow&&caveOpenedAt!==null&&ms-caveOpenedAt>=slowLoadMs)islandMetrics().issue('load_slow','cave');
    caveOpenedAt=null;
   }else if(caveOpenedAt===null)caveOpenedAt=ms;
   else if(!caveSlow&&ms-caveOpenedAt>=slowLoadMs){caveSlow=true;islandMetrics().issue('load_slow','cave');}
  }else{caveOpenedAt=null;caveSlow=false;}
 }
 if(clock>toastUntil&&$('toast').style.opacity!=='0')$('toast').style.opacity='0';
 if(entryGate.ready&&!cloudView?.cave&&!islandFlight.active&&!defense.paused){
  stepTaskFriends(dt,true);spiritsUI?.update(dt);
 }
 for(let i=weaponImpacts.length-1;i>=0;i--){weaponImpacts[i].life-=dt;if(weaponImpacts[i].life<=0)weaponImpacts.splice(i,1);}
 clock+=dt;attackTime=Math.max(0,attackTime-dt);if(!attackTime)strike=null;if(cloudTween){const f=Math.max(0,Math.min(1,(ms-cloudTween.start)/(cloudTween.duration||180)));s.hero.x=cloudTween.before.x+(cloudTween.end.x-cloudTween.before.x)*f;s.hero.y=cloudTween.before.y+(cloudTween.end.y-cloudTween.before.y)*f;s.hero.moving=f<1;heroWalk+=dt*7*HERO_PACE;if(f===1)cloudTween=null;}
 if(!cloudView?.cave&&!islandFlight.active)followerDisplay.step(s.hero,s.fox,dt);else followerDisplay.reset();
 // Sample input before drawing so a held direction never flashes an idle frame between steps.
 if(entryGate.ready){nearbySpiritVocabulary();cloudActions?.pump(ms);connectedTrail?.update(dt);warmNearbyArtwork(ms);if(!cloudView?.cave&&!cloudView?.flight?.active)caveUI?.warmApproach(s.hero);
  const held=cloudActions?.groundWalkInput();
  if(held&&!cloudTween&&!defense.paused){heroTreading=true;heroWalk+=dt*7*HERO_PACE;
   if(!attackTime){heroLocomotion.facing=locomotionFacing(held.x,held.y,heroLocomotion.facing);face=stableFacing(held.x,held.y,face);}
  }
  const f=cloudView?.flight,dir=cloudActions?.flightDirection();
  if(f?.active&&f.position&&dir){const p=predictFlightDisplay(s.hero,f.position,dir,dt,WORLD_WIDTH,WORLD_HEIGHT,f.input,next=>{
   const x=Math.round(next.x),y=Math.round(next.y);
   return !land(x,y)||!f.reachedOpenSky&&x===Math.round(f.anchor?.x)&&y===Math.round(f.anchor?.y);
  });
   s.hero.x=p.x;s.hero.y=p.y;
   if(dir.x||dir.y){heroLocomotion.facing=locomotionFacing(dir.x,dir.y,heroLocomotion.facing);face=stableFacing(dir.x,dir.y,face);flightPresentation.steer(heroLocomotion.facing);}
  }
 }
 camera.x+=(s.hero.x-camera.x)*Math.min(1,dt*12);camera.y+=(s.hero.y-camera.y)*Math.min(1,dt*12);ox=W*.5-(camera.x-camera.y)*35*zoom;oy=H*.57-(camera.x+camera.y)*18*zoom;
 if(cloudView?.cave?.snow){if(!entryGate.ready)render();}
 else if(caveArrival&&cloudView?.cave&&!cloudView.cave.realm&&!entryGate.ready){caveUI?.paintCloudView();}else if(cloudView?.cave?.realm&&entryGate.ready)realmUI?.paintCloudView();else if(cloudView?.cave&&entryGate.ready)caveUI?.paintCloudView();else {render();for(const p of cloudActions?.placements||[]){poly([point(p.x-.48,p.y-.48),point(p.x+.48,p.y-.48),point(p.x+.48,p.y+.48),point(p.x-.48,p.y+.48)],'#ead8a566','#fff5c9');}}
 if(!entryGate.ready){updateEntryPercent();canvas.dataset.cloudWarmup=JSON.stringify({sceneLoaded,groundReady,frameMs:Math.round(frameMs)});const check=entryGate.step({time:ms,frame:frameMs,ready:sceneLoaded&&(caveArrival&&cloudView?.cave&&!cloudView.cave.realm?caveUI?.cloudPrepared():groundReady&&canvas.dataset.rigReady==='true'),hidden:document.hidden});canvas.dataset.entryState=check;if(check==='ready'){showEntryPercent(100);entryScreen.remove();canvas.focus();}else if(check==='slow')entryScreen.querySelector('button').hidden=false;}

}
function guideOnlineQuest(id,kind){
 if(!starterTools(s).fight){message('Help your island friends first.');return false;}
 if(islandFlight.active){message('Land on the island first.');return false;}
 const site=kind==='cave_enter'?onlineCaves.find(c=>c.id===id):ISLAND_TASKS.find(t=>t.id===id&&t.art);
 if(!site||!cloudActions||!entryGate.ready){message('Wait for the island, then try again.');return false;}
 if(!cloudActions.visitQuest(site,kind))return false;
 message('Heading to '+site.name+'.');
 return true;
}
function houseAtPointer(x,y){
 const topology=buildingTopology();
 const door=pickHomeDoor(s,x,y,point,zoom);
 if(door)return door;
 const hit=pickInteraction(s,x,y,tileAt(x,y),point,zoom,null,enemyHits);
 if(hit?.kind==='building'){
  const home=topology.homes.find(h=>h.group.includes(hit.key));
  if(home)return home;
 }
 if(!hideRoofs){
  let selected=null,depth=-Infinity;
  for(const group of topology.roofs){
   const levels=Math.max(...group.cells.map(p=>topology.levels.get(p.x+','+p.y)||1));
   if(!roofVisible(group,levels,point,zoom,W,H))continue;
   const {a,b,c,d,e,f}=roofPoints(group.x,group.y,group.width,group.height,(levels-1)*62);
   if(![[a,b,f,e],[e,f,c,d],[a,e,d],[b,f,c]].some(panel=>{
    const sides=panel.map((p,i)=>{const q=panel[(i+1)%panel.length];return (q.x-p.x)*(y-p.y)-(q.y-p.y)*(x-p.x);});
    return sides.every(n=>n>=0)||sides.every(n=>n<=0);
   }))continue;
   const level=Math.max(...group.cells.map(p=>p.x+p.y))+.7;
   if(level<=depth||hit?.kind==='object'&&hit.x+hit.y>level)continue;
   const home=topology.homes.find(h=>group.cells.some(p=>h.group.includes(p.x+','+p.y)));
   if(home){selected=home;depth=level;}
  }
  if(selected)return selected;
 }
 return null;
}
function mapEntranceAt(x,y){
 const home=houseAtPointer(x,y);
 if(home)return {...home,kind:'home_enter'};
 if(snowUI?.gateAt(x,y,point,zoom))return {id:'snow-island',x:27,y:11,kind:'cave_enter'};
 const site=islandTasks?.entranceInteraction(x,y,point,zoom);
 if(site)return {...site,kind:'realm_enter'};
 const found=caveUI?.interaction(x,y,point,zoom);
 const cave=found&&onlineCaves.find(c=>c.name===found.label);
 return cave?{...cave,kind:'cave_enter'}:null;
}
function attachCloudScene(){
 const coord=e=>{const box=canvas.getBoundingClientRect();return [e.clientX-box.left,e.clientY-box.top];};
 const plan=(goal,action,start=s.hero)=>{let ends;
  if(action?.kind==='home_enter'){
   const approach=homeDoorApproach(s,goal);
   const result=routeToAny(s,start,[approach]);
   return result.found?result.path:null;
  }
  if(action?.kind==='attack'&&canAttackTarget(start,goal,currentWeapon(s).range,(x,y)=>blocked(s,x,y))||action?.kind==='gather'&&Math.hypot(start.x-goal.x,start.y-goal.y)<=1.85||action?.kind==='cave_enter'&&Math.hypot(start.x-goal.x,start.y-goal.y)<=2.5||action?.kind==='home_story_gift'&&Math.hypot(start.x-goal.x,start.y-goal.y)<=2)return [];
  if(action?.kind==='realm_enter'&&Math.hypot(start.x-goal.x,start.y-goal.y)<4)return [];
  const clear=collisionSnapshot(s);
  if(action?.kind==='attack')ends=attackPositions(goal,currentWeapon(s).range,clear);
  else if(action?.kind==='realm_enter'){
   ends=[];
   for(let dx=-3;dx<=3;dx++)for(let dy=-3;dy<=3;dy++)if(Math.hypot(dx,dy)<4)ends.push({x:goal.x+dx,y:goal.y+dy});
  }
  else if(action)ends=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>({x:Math.round(goal.x)+x,y:Math.round(goal.y)+y}));
  else ends=[goal];const result=routeToAny(s,start,ends,clear);return result.found?result.path:null;};
 cloudActions=mountWorldInput({client:cloudWorld,canvas,reviewBlocking:()=>connectedTrail?.blocking()===true,ready:()=>entryGate.ready&&!document.hidden&&document.documentElement.dataset.parentSessionPaused!=='true',world:()=>s,air:()=>cloudView?.flight,edge:(p=s.hero)=>nearIslandEdge(p),canFly:()=>starterTools(s).flight,cave:()=>cloudView?.cave,defense:()=>defense,nearCave:()=>onlineCaves.find(c=>Math.hypot(s.hero.x-c.x,s.hero.y-c.y)<=2.5),nearRealm:()=>ISLAND_TASKS.find(t=>['mist-trail','sky-seals','waterfall-garden'].includes(t.id)&&Math.hypot(t.x-s.hero.x,t.y-s.hero.y)<4),planCave:e=>cloudView?.cave?.realm?realmUI?.cloudHit(e):caveUI?.cloudHit(e),windup:onlineWindup,pendingStrike,selectGroundTarget:id=>{onlineGroundTarget=id;},animateStep:animateGroundStep,apply:acceptOnlineWorld,message,routeTo:plan,
 canEnterAdventure:()=>starterTools(s).fight,groundMoving:()=>!!cloudTween,
 tile:e=>tileAt(...coord(e)),pick:e=>{const [x,y]=coord(e);return islandFlight.active?enemyHits.hit(x,y,o=>o.hp>0&&islandFlight.foes.includes(o)):pickInteraction(s,x,y,tileAt(x,y),point,zoom,null,enemyHits)?.object;},
 pickBuilding:e=>{const [x,y]=coord(e),hit=pickInteraction(s,x,y,tileAt(x,y),point,zoom,null,enemyHits);return hit?.kind==='building'?hit.key:null;},buildingEditor,onBuildingChange:updateBuildingCatalog,
 arrival:e=>mapEntranceAt(...coord(e)),
 phase:(next,selection)=>{mode=next;blueprint=selection?.plan??null;tool=selection?.piece??null;if(selection)rotation=selection.turn;if(next==='build')onlineGroundTarget=null;$('explore').setAttribute('aria-pressed',String(mode==='explore'));$('build').setAttribute('aria-pressed',String(mode==='build'));updateBuildingCatalog();}});
 connectedTrail=mountConnectedTrail({canvas,scope:cloudVocabularyScope,view:()=>cloudView,ready:()=>entryGate.ready&&document.documentElement.dataset.parentSessionPaused!=='true',moving:()=>cloudView?.cave?.snow?!!cloudView.cave.run.moving:!!cloudTween,notify:message,locate:()=>{const p=point(s.hero.x,s.hero.y),r=canvas.getBoundingClientRect();return{x:p.x+r.left,y:p.y+r.top};},pause:()=>cloudActions.stopForReview(),resume:()=>canvas.focus(),send:(command,current)=>cloudActions.sendReview(command,current),go:(scene,pile)=>{if(scene==='snow'){void cloudActions.sceneAction({kind:'snow_walk',x:pile.x,y:pile.y});return true;}cloudActions.goTo(pile);return true;}});
 document.documentElement.dataset.worldAuthority='server';acceptOnlineWorld(cloudWorld.current());
}
function tick(ms){if(document.hidden||document.documentElement.dataset.parentSessionPaused==='true'||document.documentElement.dataset.cloudSyncPaused==='true'){last=ms;keys.clear();attackBuffer.clear();requestAnimationFrame(tick);return;}if(!frameReady(ms,last)){requestAnimationFrame(tick);return;}const cpuStart=performance.now(),frameMs=ms-last,dt=Math.min(frameMs/1000,.04)||.016;last=ms;
 if(!cloudView?.cave&&deferredGround.length)for(const start of deferredGround.splice(0))void start();
 if(entryGate.ready){optionalArtworkAfter||=ms+700;if(ms>=optionalArtworkAfter&&!backgroundStarted&&optionalArtworkAllowed())void warmDistantScene().catch(error=>console.warn('Optional island warm-up:',error?.name));}
 if(!cloudWorld)nearbySpiritVocabulary();
 if(cloudWorld){tickOnlineDisplay(Math.min(frameMs/1000,.1)||dt,ms,frameMs);requestAnimationFrame(tick);return;}
 if(aimPreviewFrozen&&entryGate.ready){render();requestAnimationFrame(tick);return;}
 heroTreading=false;
 if(insightsEnabled)noteIslandMilestones();
 if(returnPreparation){
  // Let the browser paint the loading message before any cold GPU work.
  if(returnPreparation.first){requestAnimationFrame(tick);return;}
  if(returnWork){const work=returnWork;returnWork=null;work();}
  render();const status=returnPreparation.step(ms,frameMs,performance.now()-cpuStart);showEntryPercent(status==='ready'?100:75);
  canvas.dataset.returnPreparation=JSON.stringify(returnPreparation.report(performance.now()));
  if(status==='ready'){returnPreparation=null;showEntryPercent(100);entryScreen.remove();canvas.focus();last=performance.now();perfAt=ms;perfFrames.length=perfCPU.length=0;}
  else if(status==='slow'){entryScreen.querySelector('span').textContent='Still getting ready. Your save is safe.';entryScreen.querySelector('button').hidden=false;}
  requestAnimationFrame(tick);return;
 }
 bossOutcomeUI?.update();showPendingBossOutcome();speakingCheck?.update(dt);speakingInvitation?.update(dt);
 const summonAway=document.hidden||defense.paused||mode!=='explore'||interactionModalOpen()||islandFlight.active||realmUI?.isOpen()||caveUI?.isOpen()||homesUI?.isOpen()||companionHelp?.busy()||islandTasks?.busy()||buddyRequests?.busy();
 if(summonAway&&!summoningSuspended)clearOutdoorThreats(s);
 summoningSuspended=!!summonAway;
 if(summonAway||!entryGate.ready)stepTaskFriends(0,false);
 if(ms>=questBoardDue){questBoardDue=ms+250;questBoard?.update();}
 if(entryGate.ready){const away=realmUI?.isOpen()||caveUI?.isOpen();outdoorHeartbeat.step(ms,!!away);if(perfEnabled)canvas.dataset.outdoorWarmth=JSON.stringify(outdoorHeartbeat.stats());}
 if(interactionModalOpen()){keys.clear();attackBuffer.clear();requestAnimationFrame(tick);return;}
 if(islandFlight.active){jump.reset();tickIslandFlight(dt);render();recordPerformance(ms,frameMs,performance.now()-cpuStart);requestAnimationFrame(tick);return;}
 if(realmUI?.isOpen()){jump.reset();keys.clear();if(!realmUI.simulationPaused()){advanceDefense(s,defense,dt,{heroAway:true});stepHomes(s,dt);clock+=dt;if(clock>caveSaveAt){autosave?.request();caveSaveAt=clock+5;}}requestAnimationFrame(tick);return;}
 if(!entryGate.ready){render();updateEntryPercent();const status=entryGate.step({time:ms,frame:frameMs,ready:sceneLoaded&&(caveArrival&&cloudView?.cave&&!cloudView.cave.realm?caveUI?.cloudPrepared():groundReady&&canvas.dataset.rigReady==='true'),hidden:document.hidden});canvas.dataset.entryState=status;
  if(status==='ready'){showEntryPercent(100);entryScreen.remove();keys.clear();perfAt=ms;perfFrames.length=perfCPU.length=0;if(tourPoint&&new URLSearchParams(location.search).get('realm')){const id=new URLSearchParams(location.search).get('realm');if(id==='cloud-sea')beginIslandFlight();else realmUI.enter(id);}}
  else if(status==='slow'){entryScreen.querySelector('span').textContent='Still loading artwork. You can wait or try again. Your save is safe.';entryScreen.querySelector('button').hidden=false;}
  requestAnimationFrame(tick);return;
 }
 if(document.hidden){attackBuffer.clear();keys.clear();requestAnimationFrame(tick);return;}
 // An expedition is a separate local instance. Never move or save island
 // actors using cave coordinates; a reload always returns safely outside.
 // Text and button state do not need 60 DOM rewrites per second. Simulation
 // and speaking timers below still receive every frame's real timestep.
 if(ms>=uiDue)islandTasks?.update();companionHelp?.update(dt);buddyRequests?.update(dt);if(companionHelp?.busy()||islandTasks?.busy()||buddyRequests?.busy()){keys.clear();render();requestAnimationFrame(tick);return;}
 caveUI?.update();if(caveUI?.isOpen()){jump.reset();keys.clear();if(!caveUI.simulationPaused()){advanceDefense(s,defense,dt,{heroAway:true});stepHomes(s,dt);clock+=dt;cooldown=Math.max(0,cooldown-dt);hurt=Math.max(0,hurt-dt);if(clock>caveSaveAt){autosave?.request();caveSaveAt=clock+5;}}caveUI.outsideStatus(defense.phase==='night'?`Your village is under attack · ${Math.ceil(defense.hp)} / 100`:'');requestAnimationFrame(tick);return;}
 islandFlight.landing=Math.max(0,islandFlight.landing-dt);
 const refreshUI=ms>=uiDue;if(refreshUI){uiDue=ms+100;homesUI?.update();updateEarnings();updateHomeAdventure();}const indoors=!!homesUI?.isOpen();islandTasks?.stepNpcs?.(dt,!indoors&&!defense.paused);companionHelp?.stepNpcs?.(dt,!indoors&&!defense.paused);if(indoors){attackBuffer.clear();keys.clear();path=[];target=null;strike=null;pendingHome=null;}const beforeHero={...s.hero},beforeFox={...s.fox},beforeObjects=motionHistory;beforeObjects.capture(s.objects);if(refreshUI)defenseUI();if(defense.paused){attackBuffer.clear();render();requestAnimationFrame(tick);return;}if(starterTools(s).fight)advanceDefense(s,defense,dt,{heroAway:indoors});stepHomes(s,dt);stepHomeCare(s,defense,dt);stepGatheringGrace(s,dt);if(refreshUI)updateUI();clock+=dt;cooldown=Math.max(0,cooldown-dt);hurt=Math.max(0,hurt-dt);if(!strike)attackTime=Math.max(0,attackTime-dt);
 for(const enemy of s.objects)if(enemy.type==='slime')recoverEnemy(enemy,dt,indoors||retreatProtected(s,enemy,encounterFor(enemy))||nearHome(s,s.hero.x,s.hero.y)||Math.hypot(enemy.x-s.hero.x,enemy.y-s.hero.y)>9);
 if(!indoors)stepSkyCreatures(islandFlight,s.hero,dt,false);
 if(refreshUI){updateBackpack();updateRareGear();updateExploration();}spiritsUI?.update(dt);if(hurt>1.6){strike=null;attackBuffer.clear();}
 const charmEvent=charmRuntime.step(s,dt);if(refreshUI){const status=charmRuntime.status(s);charmStatus.textContent=status==='No magic charm yet'?'':status;charmStatus.hidden=!charmStatus.textContent;}if(charmEvent){labels.push({x:s.hero.x,y:s.hero.y,life:1.5,text:charmEvent});rings.push({x:s.hero.x,y:s.hero.y,life:.5,color:'#b6efb7'});}
 const skillActors=[{id:s.spiritParty?.follower||'guide',...s.fox},...(spiritsUI?.residents()||[]).map(a=>({id:a.spirit.id,x:a.x,y:a.y}))];
 for(const effect of stepSpiritSkills(s,defense,dt,skillActors)){burst(effect.x,effect.y,effect.color,14);rings.push({x:effect.x,y:effect.y,life:.5,color:effect.color});rings.push({x:effect.fromX,y:effect.fromY,life:.5,color:effect.color});labels.push({x:effect.x,y:effect.y,life:1.5,text:effect.text});spiritsUI?.announce(effect);}
 if(indoors)creatureAudio(s);if(indoors){jump.reset();if(refreshUI)homesUI.update();render();requestAnimationFrame(tick);return;}
 for(const o of s.objects)if(!o.raid)o.slow=Math.max(0,(o.slow||0)-dt);
 if(strike){const event=strikeEvents(strike,dt);attackTime=event.pose;if(event.sound){const weapon=strike.weapon;sounds.play(weapon?weaponCue(weapon,'release'):'swing');}if(event.contact)resolveStrike();if(event.done)strike=null;}for(let i=weaponImpacts.length-1;i>=0;i--){weaponImpacts[i].life-=dt;if(weaponImpacts[i].life<=0)weaponImpacts.splice(i,1);}
 for(const shot of spells){const obj=stepProjectile(shot,s.objects,dt,(x,y)=>blocked(s,x,y));if(obj){const ice=shot.weapon.kind==='ice';if(ice)frostImpacts.push({x:obj.x,y:obj.y,life:.45});impact(obj,ice,shot.weapon);}}spells=spells.filter(p=>!p.hit);
 equipmentQueue?.flush();jump.step(dt);
 for(const o of s.objects){stepRecoil(o,dt,(x,y)=>blocked(s,x,y));o.hitTime=Math.max(0,(o.hitTime||0)-dt);o.fade=Math.max(0,(o.fade||0)-dt);o.rest=Math.max(0,(o.rest||0)-dt);o.leap=Math.max(0,(o.leap||0)-dt);}
 frostImpacts=frostImpacts.filter(f=>(f.life-=dt)>0);rings=rings.filter(r=>(r.life-=dt)>0);labels=labels.filter(l=>(l.life-=dt)>0);
 camera.x+=(s.hero.x-camera.x)*Math.min(1,dt*6);camera.y+=(s.hero.y-camera.y)*Math.min(1,dt*6);ox=W*.5-(camera.x-camera.y)*35*zoom;oy=H*.57-(camera.x+camera.y)*18*zoom;
 if(refreshUI){$('region-name').textContent=s.hero.x>=64?'EAST REACH':s.hero.y>=58?'WIDE VALLEY':s.hero.y>36?(s.hero.x>38?'WILDWOOD':'SOUTH FIELDS'):s.hero.x>37?'CLOUD HIGHLANDS':Math.hypot(s.hero.x-18,s.hero.y-18)<4?'BUILDING MEADOW':s.hero.x>24?'ANCIENT RUINS':s.hero.y>20?'MOON LAKE':s.hero.x>14?'WHISPERING FOREST':'HOME MEADOW';$('map-position').textContent=`${Math.round(s.hero.x)}, ${Math.round(s.hero.y)} · ${terrain.length} land tiles`;}
 const sx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),sy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);
 if(target?.type==='slime'&&!(sx||sy)){if(target.hp<=0){target=null;path=[];}else if(reachableEnemy(target)){path=[];}else if(clock>=nextChaseAt)goTo(target,true);}
 const nextPoint=path[0],wantedFace=sx||sy?stableFacing(sx+sy,sy-sx,face):nextPoint?stableFacing(nextPoint.x-s.hero.x,nextPoint.y-s.hero.y,face):face;
 turnPose(turning,attackTime>0?face:wantedFace,dt);if(attackTime<=0)face=turning.face;
 const attackPace=attackMovement(attackTime,hurt,strike?.weapon?.family||'sword',!!strike?.resolved),canMove=attackPace>0,wantsMove=canMove&&mode==='explore'&&!!(sx||sy||path.length),running=false;moveSpeed=locomotionSpeed(moveSpeed,wantsMove,dt,running);const travelSpeed=moveSpeed*attackPace;
 // Keep the visible follow-through playing while movement resumes.
 if(canMove&&mode==='explore'&&(sx||sy)){path=[];target=null;pendingHome=null;selectedHome=null;buildingActions.close();const length=Math.hypot(sx+sy,sy-sx),dx=(sx+sy)/length*dt*travelSpeed,dy=(sy-sx)/length*dt*travelSpeed,nx=s.hero.x+dx,ny=s.hero.y+dy;if(!blocked(s,Math.round(nx),Math.round(ny))){s.hero.x=nx;s.hero.y=ny;if(attackTime<=0)face=stableFacing(dx,dy,face);}else moveSpeed=0;}
 if(canMove&&path.length){const moved=advancePath(s.hero,path,dt*travelSpeed,(x,y)=>blocked(s,x,y));if(moved.stopped){moveSpeed=0;message('The path is blocked. Choose another way.');}if(attackTime<=0)face=stableFacing(moved.dx,moved.dy,face);}
 if(pendingRealm&&!path.length){const t=ISLAND_TASKS.find(t=>t.id===pendingRealm),id=pendingRealm;pendingRealm=null;if(t&&Math.hypot(s.hero.x-t.x,s.hero.y-t.y)<4){realmUI.enter(id);requestAnimationFrame(tick);return;}}
 if(pendingHome&&!path.length){if(pendingHome.enter)homesUI.enter(pendingHome.enter);else message(interactHome(s,pendingHome.x,pendingHome.y));pendingHome=null;updateUI();}
 gathering?.step(dt,mode!=='explore'||!!(sx||sy||target||pendingHome)||hurt>1.6);
 if(gathering?.selected()&&gathering.progress()>0)path=[];
 if(target&&target.type==='slime'&&reachableEnemy(target))path=[];
 const queuedAttack=attackBuffer.take(cooldown,clock,mode==='explore'&&hurt<=1.6);if(queuedAttack)act(queuedAttack.kind,queuedAttack.obj);
 if(target&&!path.length&&cooldown===0){if(target.type==='slime'?reachableEnemy(target):inRange(s.hero,target,1.65))act(target.type==='slime'?'slime':'resource',target);else if(clock>=nextChaseAt)goTo(target,true);}
 stepGroundFollower(s,dt,!!buddyRequests?.resting());
 // Home is a safe area: do not trap the child in a repeated respawn attack.
 if(defense.phase==='day'&&clock>=homeSafetyDue){clearHomeVisitors(s,blocked,encounterFor);homeSafetyDue=clock+1;}
 if(nearHome(s,s.hero.x,s.hero.y)||homeGatheringSpot(s,defense))for(const o of s.objects.filter(o=>o.type==='slime'&&!o.raid&&o.hp>0))o.windup=0;
const combatants=starterTools(s).fight?combatParticipants(s,encounterFor):new Set();
if(mode==='explore'&&defense.phase==='day'&&!s.creative&&!homeGatheringSpot(s,defense)&&!nearHome(s,s.hero.x,s.hero.y))for(const o of s.objects.filter(o=>o.type==='slime'&&!o.raid&&o.hp>0&&!encounterFor(o))){if(!combatants.has(o)){o.windup=0;continue;}const d=Math.hypot(s.hero.x-o.x,s.hero.y-o.y);if(o.windup){o.windup-=dt;if(o.windup<=0){o.windup=0;o.leap=.35;o.rest=1.5;rings.push({x:o.x,y:o.y,life:.5,color:'#e6ae7c'});if(d<1.65&&hurt===0){const dodged=jump.dodging,guarded=dodged||charmRuntime.block(s);applyIslandHit(guarded,dodged);hurt=dodged?.25:2;if(dodged)labels.push({x:s.hero.x,y:s.hero.y,life:1,text:'Jump dodge!'});if(guarded)rings.push({x:s.hero.x,y:s.hero.y,life:.5,color:'#bddfff'});message(dodged?'Nice jump!': 'Step away from the orange circle!');if(s.hp<=0){s.hp=maxHeroHp(s);s.hero={x:7,y:9};path=[];target=null;strike=null;message('Cloud Fox brought you home. Your bag is safe.');}updateUI();}}continue;}if(o.rest>0)continue;if(d<1.3)o.windup=attackPreparation(o.kind);}
 // Build collision occupancy lazily once if this tick needs it. A summon cast
 // may query hundreds of local tiles, without hundreds of full object scans.
 let encounterCollision=null;
 const encounterHits=stepEncounters(s,{...defense,paused:defense.paused||mode!=='explore'||!starterTools(s).fight},dt,(x,y)=>(encounterCollision??=collisionSnapshot(s))(x,y));
 if(target?.isSummoned&&!s.objects.includes(target)){target=null;path=[];}
 if((encounterHits.length||defense.heroHit)&&hurt===0){const dodged=jump.dodging,guarded=dodged||charmRuntime.block(s);applyIslandHit(guarded,dodged);hurt=dodged?.25:2;if(dodged)labels.push({x:s.hero.x,y:s.hero.y,life:1,text:'Jump dodge!'});message(dodged?'Nice jump!':encounterHits[0]?.text||'Watch the circle! Step aside.');if(s.hp<=0){s.hp=maxHeroHp(s);s.hero={x:7,y:9};path=[];target=null;strike=null;message('Cloud Fox brought you home. Your bag is safe.');}updateUI();}
 stepWildBehavior(s,defense,dt);creatureAudio(s);stepCreatureLife(s,defense,dt,clock);
 const hd=Math.hypot(s.hero.x-beforeHero.x,s.hero.y-beforeHero.y),previousWalk=heroWalk;const sprinting=false;heroWalk+=hd*3;s.hero.moving=hd>.0001;if(s.hero.moving){if(gaitContact(previousWalk,heroWalk))sounds.play('step');}
 heroTreading=!!(sx||sy)&&canMove&&mode==='explore'&&!s.hero.moving;
 if(heroTreading)heroWalk+=dt*WALK_SPEED*attackPace*3;
 heroLocomotion.facing=heroTreading?locomotionFacing(sx+sy,sy-sx,heroLocomotion.facing):locomotionFacing(s.hero.x-beforeHero.x,s.hero.y-beforeHero.y,heroLocomotion.facing);heroLocomotion.running=sprinting;
 const fx=s.fox.x-beforeFox.x,fy=s.fox.y-beforeFox.y;foxWalk+=Math.hypot(fx,fy)*4;s.fox.moving=Math.hypot(fx,fy)>.0001;if(Math.abs(fx-fy)>.00001)foxFace=fx-fy>0?1:-1;
 for(const o of s.objects){const before=beforeObjects.get(o);if(!before)continue;const dx=o.x-before.x,dy=o.y-before.y,distance=Math.hypot(dx,dy);o.moving=distance>.0001;o.walk=(o.walk||0)+distance*(o.kind==='stone'?6:9);updateCreatureFacing(o,dx,dy,dt);}
 for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vz-=100*dt;p.life-=dt;}particles=particles.filter(p=>p.life>0);$('toast').style.opacity=clock>toastUntil?'0':'1';render();recordPerformance(ms,frameMs,performance.now()-cpuStart);requestAnimationFrame(tick);}
if(saved.state){$('pause-world').textContent=defense.paused?'▶ Resume':'⏸ Pause';$('pause-world').setAttribute('aria-pressed',String(defense.paused));message(defense.paused?'Your island is restored. Tap Resume when you are ready.':'Welcome back! Your island is restored.');}
equipmentQueue=createPreparedEquipment({getState:()=>s,busy:()=>cooldown>0||attackTime>0||hurt>1.6||jump.active||islandFlight.active||caveUI?.isOpen()||realmUI?.isOpen()||snowUI?.isOpen()||homesUI?.isOpen(),makeDraft(state,id){
 const draft={...state,loadout:{...state.loadout},rareGear:{...state.rareGear}};
 if(id==='waterfall-jade-armor'){if(!state.rareGear?.owned?.includes(id))return null;draft.rareGear.armor=state.rareGear.armor===id?null:id;}
 else if(canWear(state,id))equipGear(draft,id);else if(canEquip(state,id))draft.weapon=id;else return null;
 return draft;
},async prepare(draft,cancelled){const rig=createAdventureRig(),loadout=rareArmorLoadout(draft),weapon=draft.weapon||'practice';if(woodenSwordArtworkMatches(loadout,weapon))void warmWoodenSwordFrames();warmPaintedGear(loadout,weapon);const result=await prepareRig(rig,loadout,weapon,cancelled);return{...result,rig};},commit(state,draft,prepared){drawEquipment=prepared.rig;state.loadout=draft.loadout;state.weapon=draft.weapon;if(state.rareGear)state.rareGear.armor=draft.rareGear.armor;strike=null;spells=[];saveWorld(true);updateBackpack();updateRareGear();},notice(status){message(status==='loading'?'Getting your gear ready…':status==='failed'?'Your gear could not load. Try again.':'Ready to use! No coins spent.');}});
if(!cloudWorld)updateBackpack=mountBackpack(()=>s,id=>{canvas.focus();if(!canEquip(s,id)&&!canWear(s,id))return;if(!equipmentQueue.request(id))message('Your gear will change after this move.');},backpack=>{const oldSlot=s.backpack?.slot,oldWeapon=s.weapon,oldLoadout=JSON.stringify(s.loadout);if(oldSlot!==backpack.slot){s.loadout={};questBoard?.clearTracking();speakingInvitation?.reset();}syncRoomWeapon(s,s.backpack,backpack);s.backpack=backpack;normalizeLoadout(s);syncParty(s);spiritsUI?.update(0);if(!canEquip(s,s.weapon))s.weapon='practice';if(oldSlot!==backpack.slot||oldWeapon!==s.weapon||oldLoadout!==JSON.stringify(s.loadout)){strike=null;spells=[];}updateUI();saveWorld(true);},message,()=>saveWorld(true));
caveUI=mountCaveAdventure({getSpeakingAllowed:speakingAllowed,online:!!cloudWorld,guideOnline:cloudWorld?cave=>guideOnlineQuest(cave.id,'cave_enter'):null,readDirection:()=>cloudActions?.caveDirection()||{x:0,y:0},sharedHero:drawCombatEquipment,verifySpeakingAllowed:verifySpeakingAccess,onDefeat:checkpointDefeat,getState:()=>s,onSpoken:()=>speakingInvitation?.completed(),getWorldScale:()=>zoom,blocked,route,notify:message,save:()=>saveWorld(true),sounds,preview:!!tourPoint,onOpen:approach=>{clearOutdoorThreats(s);setMode('explore');path=Array.isArray(approach)?approach:[];target=null;keys.clear();strike=null;attackTime=0;},onClose:defeated=>closeAdventureScene(defeated,()=>{updateBackpack();spiritsUI?.update(0);})});
realmUI=mountRealms({getSpeakingAllowed:speakingAllowed,verifySpeakingAllowed:verifySpeakingAccess,onDefeat:checkpointDefeat,getSprintState:()=>walkingEnergy,drawCompanion:(c,p,size,moving,direction,time)=>spiritsUI?.drawFollower(c,p,size,moving,direction,time),getState:()=>s,onSpoken:()=>speakingInvitation?.completed(),getScale:()=>zoom,save:()=>saveWorld(true),notify:message,sounds,preview:!!tourPoint,onOpen:()=>{clearOutdoorThreats(s);setMode('explore');path=[];target=null;keys.clear();strike=null;attackTime=0;pendingRealm=null;},onClose:defeated=>closeAdventureScene(defeated,()=>{updateBackpack();updateRareGear();})});
snowUI=mountSnowIsland({cloudSend:cloudWorld?command=>cloudActions?.sceneAction(command):null,cloudAttack:id=>cloudActions?.attackInScene(id),readDirection:()=>cloudActions?.caveDirection()||{x:0,y:0},drawTrail:(ctx,project,scale,element)=>connectedTrail?.actors(ctx,project,scale,'snow',element)??[],sharedHero:drawCombatEquipment,onDefeat:checkpointDefeat,getState:()=>s,save:()=>saveWorld(true),notify:message,sounds,getWorldScale:()=>zoom,preview:!!tourPoint,canEnter:()=>starterTools(s).fight&&entryGate.ready&&!defense.paused&&!islandFlight.active&&!caveUI?.isOpen()&&!realmUI?.isOpen()&&!homesUI?.isOpen()&&!buddyRequests?.busy()&&!islandTasks?.busy()&&!companionHelp?.busy(),onOpen:()=>{clearOutdoorThreats(s);setMode('explore');path=[];target=null;keys.clear();strike=null;attackTime=0;pendingRealm=null;},onClose:defeated=>closeAdventureScene(defeated,()=>{updateBackpack();updateRareGear();})});
// All existing outside/voice/night/build guards observe Snow Island as an
// indoor realm too, so the home world cannot keep attacking behind this map.
const originalRealms=realmUI;
realmUI={...originalRealms,isOpen:()=>originalRealms.isOpen()||snowUI.isOpen(),simulationPaused:()=>snowUI.isOpen()?snowUI.simulationPaused():originalRealms.simulationPaused(),enter:id=>id==='snow-island'?snowUI.enter():originalRealms.enter(id),prepare:id=>id==='snow-island'?snowUI.prepare():originalRealms.prepare(id)};
canvas.addEventListener('pointerdown',e=>{if(mode!=='explore'||defense.paused||islandFlight.active||e.button!==0||!entryGate.ready||realmUI.isOpen()||caveUI?.isOpen())return;const r=canvas.getBoundingClientRect();if(snowUI.hit(e.clientX-r.left,e.clientY-r.top,point,zoom)){e.stopImmediatePropagation();e.preventDefault();}},true);
updateRareGear=mountRareGear({getState:()=>s,online:!!cloudWorld,onEquip:id=>{if(!equipmentQueue.request(id))message('Your gear will change after this move.');}});updateRareGear();
const flyButton=document.createElement('button');flyButton.dataset.swordTravel='1';flyButton.textContent='Ride a flying sword';flyButton.onclick=()=>{if(islandFlight.active){finishIslandFlight();return;}if(!nearIslandEdge(s.hero)){message('Walk to the island edge first.');return;}setMode('explore');beginIslandFlight();};trailMenu.append(flyButton);
const landButton=document.createElement('button');landButton.dataset.swordTravel='1';landButton.textContent='Land on island';landButton.hidden=true;landButton.onclick=()=>finishIslandFlight();document.querySelector('.bottom').append(landButton);
if(!cloudWorld){
 const shortcut=document.createElement('button');
 shortcut.type='button';
 shortcut.className='pocket-flight';
 shortcut.dataset.swordTravel='1';
 shortcut.textContent='Sword flight';
 shortcut.onclick=()=>flyButton.click();
 document.querySelector('.stage').append(shortcut);
}
islandTasks=mountIslandTasks({getSpeakingAllowed:speakingAllowed,verifySpeakingAllowed:verifySpeakingAccess,onEnter:enterRealm,getState:()=>s,onSpoken:()=>speakingInvitation?.completed(),blocked,route,save:()=>saveWorld(true),notify:message,preview:!!tourPoint,available:()=>speakingAllowed()&&taskBoardAllows('task')&&!s.buddyRequests?.active&&!islandFlight.active&&mode==='explore'&&!defense.paused&&defense.phase==='day'&&!realmUI?.isOpen()&&!caveUI?.isOpen()&&!homesUI?.isOpen(),navigate:approach=>{path=approach;target=null;keys.clear();strike=null;attackTime=0;canvas.focus();}});
canvas.addEventListener('pointerdown',e=>{if(mode!=='explore'||defense.paused||islandFlight.active||e.button!==0||!entryGate.ready)return;const r=canvas.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,islandNpc=islandTasks?.interaction(mx,my,point,zoom),helpNpc=companionHelp?.interaction?.(mx,my,point,zoom),npc=islandNpc?.kind==='task-npc'?islandNpc:helpNpc;
 if(npc?.kind!=='task-npc')return;e.stopImmediatePropagation();e.preventDefault();const handled=islandNpc?.kind==='task-npc'?islandTasks.hitNpc(mx,my,point,zoom):companionHelp.hitNpc(mx,my,point,zoom);if(!handled)message(defense.phase!=='day'?'Meet this friend during the day.':'Finish your current task first.');},true);
canvas.addEventListener('pointerdown',e=>{if(mode!=='explore'||defense.paused||e.button!==0||!entryGate.ready)return;const r=canvas.getBoundingClientRect();if(!islandFlight.active&&islandTasks.hit(e.clientX-r.left,e.clientY-r.top,point,zoom)){e.stopImmediatePropagation();e.preventDefault();}},true);
companionHelp=mountCompanionHelp({getSpeakingAllowed:speakingAllowed,verifySpeakingAllowed:verifySpeakingAccess,getState:()=>s,onSpoken:()=>speakingInvitation?.completed(),blocked,route,save:()=>saveWorld(true),notify:message,preview:!!tourPoint,available:()=>speakingAllowed()&&taskBoardAllows('help')&&!s.buddyRequests?.active&&!islandFlight.active&&!islandTasks?.visible()&&mode==='explore'&&!defense.paused&&defense.phase==='day'&&!caveUI?.isOpen()&&!homesUI?.isOpen(),navigate:approach=>{path=approach;target=null;keys.clear();strike=null;attackTime=0;canvas.focus();}});
canvas.addEventListener('pointerdown',e=>{if(islandFlight.active||mode!=='explore'||defense.paused||e.button!==0||!entryGate.ready)return;const r=canvas.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,t=caveUI.interaction(mx,my,point,zoom)||tileAt(mx,my);if(caveUI.hit(t)){e.stopImmediatePropagation();e.preventDefault();}},true);
if(tourPoint&&new URLSearchParams(location.search).get('cave'))caveUI.open(new URLSearchParams(location.search).get('cave'));
spiritsUI=mountSpirits(()=>s,()=>saveWorld(true),message,(name)=>islandSpiritVoice.meet(name,{replay:true}),{online:!!cloudWorld});
function tapSpiritVocabulary(event){
 if(event.target!==canvas||event.button!==0)return;
 const rect=canvas.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;
 const feet=heroHitPosition;
 if(feet&&Math.abs(x-feet.x)<=24*zoom&&y>=feet.y-20*zoom&&y<=feet.y+10*zoom)return;
 // A buddy standing in front of another spirit must not trigger its voice.
 const buddy=followerHitPosition;
 if(buddy&&Math.abs(x-buddy.x)<=38*zoom&&y>=buddy.y-76*zoom-15&&y<=buddy.y+12*zoom)return;
 const actor=spiritActors.find(row=>{
  const screen=point(row.x,row.y);
  return Math.abs(x-screen.x)<36*zoom&&y>screen.y-86*zoom&&y<screen.y+12*zoom;
 });
 if(!actor)return;
 if(mapEntranceAt(x,y)){islandSpiritVoice.stop();return;}
 islandSpiritVoice.meet(actor.name,{replay:true});
}
window.addEventListener('pointerdown',tapSpiritVocabulary,true);
if(!cloudWorld)updateEarnings=mountEarnings(()=>s,()=>saveWorld(true),message);
homesUI=mountHomestead(()=>s,()=>defense,()=>{updateUI();return saveWorld(true);},p=>{if(cloudWorld){enterMapHome(p);return;}setMode('explore');if(s.creative){const arrival=[p,...[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:p.x+dx,y:p.y+dy}))].find(q=>!blocked(s,q.x,q.y));if(!arrival){message('Clear a path to the entrance first.');return;}s.hero={...arrival};s.fox={...arrival};camera={...s.hero};}else path=routeToAny(s,s.hero,[p,...[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:p.x+dx,y:p.y+dy}))]).path;target=null;keys.clear();message('Go to the entrance, then choose Enter.');},message,spiritsUI,name=>sounds.play(name),cloudWorld?command=>cloudActions.sceneAction(command):null,cloudWorld?cloudVocabularyScope:null);
updateFieldGuide=mountFieldGuide(()=>s,o=>{if((defense.phase!=='day'&&o.kind!==stormhornKind)||defense.paused){message('Come back during the day.');return;}setMode('explore');target=null;const dest={x:Math.round(o.home.x),y:Math.round(o.home.y)};if(s.creative){s.hero={x:dest.x-2,y:dest.y};if(blocked(s,Math.round(s.hero.x),Math.round(s.hero.y)))s.hero={...dest};s.fox={...s.hero};camera={...s.hero};}else path=route(s,s.hero,dest);message(encounterFor(o).clue);},()=>defense,(id,difficulty)=>{message(rematch(s,defense,id,difficulty,(x,y)=>blocked(s,x,y)));updateUI();saveWorld(true);},{online:!!cloudWorld});
updateFortifications=mountFortifications(()=>s,()=>defense,()=>saveWorld(true),message,p=>{setMode('explore');target=null;path=routeToAny(s,s.hero,[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:p.x+dx,y:p.y+dy}))).path;});
const buildingActions=mountBuildingActions(()=>s,()=>defense,()=>saveWorld(true),message,p=>{setMode('explore');target=null;path=routeToAny(s,s.hero,[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:p.x+dx,y:p.y+dy}))).path;},enterMapHome,()=>{target=null;path=[];pendingHome=null;});
function enterMapHome(home){
 buildingActions.close();target=null;pendingHome=null;keys.clear();
 const door=homeDoorId(home);
 if(cloudWorld){setMode('explore');void cloudActions.goTo(home,{kind:'home_enter',id:door});return;}
 if(defense.paused){message('Unpause to continue.');return;}
 const approach=homeDoorApproach(s,home);
 const routeResult=routeToAny(s,s.hero,[approach]);if(!routeResult.found){message('Clear a path to the door first.');return;}
 if(!routeResult.path.length){path=[];homesUI.enter(door);return;}
 path=routeResult.path;pendingHome={...approach,enter:door};message('Walking to your door!');
}
updateHomeAdventure=mountHomeAdventure(()=>s,()=>defense,()=>saveWorld(true),message,p=>{if(homesUI.isOpen()){message('Go outside first.');return;}setMode('explore');if(cloudWorld&&p.gift){void cloudActions.goTo(p,{kind:'home_story_gift',gift:p.gift});return;}if(cloudWorld&&p.id){enterMapHome(p);return;}if(p.gift){gathering.select(p.gift);return;}setMode('explore');const result=routeToAny(s,s.hero,[p,...[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>({x:Math.round(p.x)+x,y:Math.round(p.y)+y}))]);path=result.path;message(result.found?'Follow Cloud Fox!':'The way is blocked. Clear a path first.');},kind=>{if(kind==='wood'){setMode('explore');message('Tap a tree to gather wood for the nest.');return;}$('build').click();document.querySelector('[data-blueprint="family"]').click();message(missingText(missingMaterials(s,blueprintCost('family')))+' Choose a clear patch of grass.');},()=>{
 if(defense.phase!=='day'||s.creative){message('Try this trail during the day in Adventure.');return;}
 const o=s.objects.find(o=>o.id==='encounter-bramble-boar');if(!o){message('The trail is not ready. Try reloading your island.');return;}
 // A creature cleared in Free Build must not leave the story impossible.
 if(o.hp<=0){let spot=null;for(let r=0;r<6&&!spot;r++)for(let dx=-r;dx<=r&&!spot;dx++)for(let dy=-r;dy<=r;dy++){const x=Math.round(o.home.x)+dx,y=Math.round(o.home.y)+dy;if(blocked(s,x,y)||s.tiles.has(`${x},${y}`)||Math.hypot(s.hero.x-x,s.hero.y-y)<3||s.objects.some(a=>a!==o&&a.hp>0&&Math.hypot(a.x-x,a.y-y)<1.5))continue;spot={x,y};break;}if(!spot){message('Make some space near the Wild Pig trail.');return;}Object.assign(o,spot,{home:{...spot},hp:4,maxHp:4,fade:0,windup:0,rest:1,intent:null,dash:null,rewardClaimed:false,practiceOnly:false,rematch:false,hitTime:0,slow:0,spiritStun:0});saveWorld(true);}
 setMode('explore');if(cloudWorld){void cloudActions.goTo(o,{kind:'attack',target:o.id});return;}goTo(o);message('Watch its charge. Step aside, then strike!');
},home=>{setMode('explore');enterMapHome(home);},cloudWorld?command=>cloudActions.sceneAction(command):null,cloudWorld?cloudVocabularyScope:null);
gathering=createHomeGathering(()=>s,()=>defense,p=>{setMode('explore');buildingActions.close();keys.clear();const result=routeToAny(s,s.hero,[p,...[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>({x:p.x+x,y:p.y+y}))]);path=result.path;message(result.found?'Picking up '+giftName(p.kind).toLowerCase()+'.':'Clear a path to the item first.');return result.found;},p=>{path=[];sounds.play('gather');labels.push({x:p.x,y:p.y,life:1.5,text:'Found '+giftName(p.kind).toLowerCase()+'!'});message('Found it! Cloud Fox keeps it safe.');saveWorld(true);updateHomeAdventure();});
canvas.addEventListener('pointerdown',e=>{if(e.button!==0||defense.paused||mode!=='explore')return;const r=canvas.getBoundingClientRect(),p=gathering.active();if(hitHomeGift(p,e.clientX-r.left,e.clientY-r.top,point,zoom)){e.stopImmediatePropagation();canvas.focus();gathering.select(p.kind);}else gathering.cancel();},true);
if(tourPoint&&new URLSearchParams(location.search).has('buddy')){s.buddyRequests=normalizeBuddyRequests();beginBuddyRequest(s,new URLSearchParams(location.search).get('buddy'),'spirit-cloud-fox');}
buddyRequests=mountBuddyRequests({getSpeakingAllowed:speakingAllowed,verifySpeakingAllowed:verifySpeakingAccess,getState:()=>s,autoOffer:false,onSpoken:()=>{speakingCheck?.complete();speakingInvitation?.completed();},onDefer:()=>speakingInvitation?.defer(),getContext:()=>{const active=taskBoardAllows('buddy')&&mode==='explore'&&!defense.paused&&defense.phase==='day'&&!islandFlight.active&&!realmUI?.isOpen()&&!caveUI?.isOpen()&&!homesUI?.isOpen();return{active,safe:active&&!hurt&&!target&&!strike&&!path.length&&!s.islandTasks?.active&&!companionHelp?.visible()&&!companionHelp?.busy()&&s.objects.every(o=>o.type!=='slime'||o.hp<=0||Math.hypot(s.hero.x-o.x,s.hero.y-o.y)>6)};},navigate:approach=>{path=approach;target=null;keys.clear();canvas.focus();},route,save:()=>saveWorld(true),notify:message,preview:!!tourPoint});
canvas.addEventListener('pointerdown',e=>{if(e.button!==0||!entryGate.ready||islandFlight.active)return;const r=canvas.getBoundingClientRect();if(buddyRequests.hit(e.clientX-r.left,e.clientY-r.top,point,zoom)){e.stopImmediatePropagation();e.preventDefault();path=[];target=null;}},true);
updateAdventureLevel=mountAdventureLevel(()=>s,message);updateLearningHealth=mountLearningHealth(()=>s);updateLearningHealth();const walkingEnergy=sprintState();const interfaceUI=organizeInterface({online:!!cloudWorld});
mountPracticeModes(document.querySelector('#panel-adventure'));
if(tourPoint&&new URLSearchParams(location.search).get('beginner')==='1')s.beginnerSupport=true;
beginnerUI=mountBeginnerSupport({getState:()=>s,save:()=>tourPoint?true:saveWorld(true),onOpen:()=>{keys.clear();attackBuffer.clear();painting=false;pointerPosition=null;},onClose:()=>{keys.clear();attackBuffer.clear();last=performance.now();}});
guidedUI=mountGuidedAdventure({getSpeakingAllowed:speakingAllowed,verifySpeakingAllowed:verifySpeakingAccess,getState:()=>s,onSpoken:()=>speakingInvitation?.completed(),save:()=>tourPoint?true:saveWorld(true),preview:!!tourPoint,autoPreview:!!tourPoint&&new URLSearchParams(location.search).get('guided')==='1',canOpen:()=>entryGate.ready&&!islandFlight.active&&!homesUI?.isOpen()&&!caveUI?.isOpen()&&!realmUI?.isOpen()&&!snowUI?.isOpen()&&!beginnerUI?.isOpen()&&!questBoard?.isOpen()&&!bossOutcomeUI?.isOpen()&&!buddyRequests?.busy()&&!islandTasks?.busy()&&!companionHelp?.busy(),onOpen:()=>{keys.clear();attackBuffer.clear();path=[];target=null;strike=null;painting=false;pointerPosition=null;},onClose:()=>{keys.clear();attackBuffer.clear();last=performance.now();}});
if(!cloudWorld)mountSpeakingLevel({getSpeakingAllowed:speakingAllowed,getState:()=>s,save:()=>saveWorld(true),preview:!!tourPoint});
questBoard=mountQuestBoard({getSpeakingAllowed:speakingAllowed,online:!!cloudWorld,getState:()=>s,canOpen:()=>!caveUI?.isOpen()&&!realmUI?.isOpen()&&!homesUI?.isOpen()&&!islandTasks?.busy()&&!companionHelp?.busy()&&!buddyRequests?.busy(),blockedReason:()=>defense.paused?'Tap Resume to keep playing.':islandFlight.active?'Land on your island first.':defense.phase!=='day'?'Help friends in the daytime.':'',onOpen:()=>{keys.clear();attackBuffer.clear();painting=false;pointerPosition=null;clearOutdoorThreats(s);},onClose:()=>{last=performance.now();keys.clear();attackBuffer.clear();},choose:entry=>{
 interfaceUI.open('adventure');setMode('explore');pendingRealm=null;caveUI.cancelNavigation();
 if(cloudWorld&&entry.kind==='cave')return guideOnlineQuest(entry.id,'cave_enter');
 if(cloudWorld&&entry.kind==='realm'&&entry.id!=='snow-island')return guideOnlineQuest(entry.id,'realm_enter');
 if(entry.kind==='task')return islandTasks.navigateTask(entry.id);
 if(entry.kind==='cave')return caveUI.navigate(entry.id);
 if(entry.id==='snow-island'&&cloudWorld){
  if(!cloudActions){message('Please wait for the island to connect.');return false;}
  if(!starterTools(s).fight){message('Help your island friends first.');return false;}
  if(islandFlight.active){message('Land on the island first.');return false;}
  if(!cloudActions.visitSnowGate(entry.target)){message('Wait for the island, then try again.');return false;}
  message('Heading to the Snow Island gate.');
  canvas.focus();
  return true;
 }
 if(entry.kind==='realm')return enterRealm(entry.id);
 if(entry.kind==='buddy'){const card=document.querySelector('.buddy-request');card?.scrollIntoView({block:'nearest'});card?.querySelector('button:not([hidden])')?.focus();return true;}
 return false;
}});
const stormhornUI=mountStormhornHud({showLocator:!cloudWorld,getState:()=>s,challenge:()=>bossOutcomeUI?.openChallenge(),getContext:()=>({outside:!islandFlight.active&&!homesUI?.isOpen()&&!caveUI?.isOpen()&&!realmUI?.isOpen(),paused:defense.paused||mode!=='explore',creative:s.creative}),travel:o=>{
 if(defense.paused){message('Tap Resume first.');return;}if(islandFlight.active){message('Land on the island first.');return;}
 setMode('explore');pendingRealm=null;caveUI?.cancelNavigation();target=null;keys.clear();
 const ends=[[4,0],[-4,0],[0,4],[0,-4]].map(([x,y])=>({x:Math.round(o.home.x+x),y:Math.round(o.home.y+y)})).filter(p=>!blocked(s,p.x,p.y));
 if(!ends.length){message('Clear a path near the Boss trail first.');return;}
 if(s.creative){const p=ends.sort((a,b)=>Math.hypot(a.x-s.hero.x,a.y-s.hero.y)-Math.hypot(b.x-s.hero.x,b.y-s.hero.y))[0];s.hero={...p};s.fox={x:p.x-1,y:p.y};camera={...p};path=[];}
 else{const result=routeToAny(s,s.hero,ends);if(!result.found){message('The Boss trail is blocked. Try another side.');return;}path=result.path;}
 message('Storm Bull: watch the glow. Dodge, then strike!');canvas.focus();
}});updateStormhorn=()=>{stormhornUI.update();bossOutcomeUI?.update();};updateStormhorn();
bossOutcomeUI=mountBossOutcome({getState:()=>s,getContext:()=>({day:defense.day,phase:defense.phase,paused:defense.paused,outside:!islandFlight.active&&!homesUI?.isOpen()&&!caveUI?.isOpen()&&!realmUI?.isOpen()}),isBlocked:(x,y)=>blocked(s,x,y),canOpen:()=>!questBoard?.isOpen()&&!homesUI?.isOpen()&&!caveUI?.isOpen()&&!realmUI?.isOpen()&&!islandFlight.active&&!buddyRequests?.busy()&&!islandTasks?.busy()&&!companionHelp?.busy(),requestPause:()=>{keys.clear();attackBuffer.clear();path=[];strike=null;painting=false;pointerPosition=null;clearOutdoorThreats(s);return true;},releasePause:()=>{last=performance.now();keys.clear();attackBuffer.clear();canvas.focus();},performRematch:(kind,difficulty)=>{const text=rematch(s,defense,kind,difficulty,(x,y)=>blocked(s,x,y));updateUI();saveWorld(true);return text;},travel:()=>stormhornUI.locator.onclick(),notify:message});
bindHitFeedback();
let speakingThreat={state:null,at:-Infinity,enemyNearby:true,bossActive:false};
function speakingSessionContext(){
 const outside=!islandFlight.active&&!homesUI?.isOpen()&&!caveUI?.isOpen()&&!realmUI?.isOpen(),active=entryGate.ready&&outside&&mode==='explore'&&!defense.paused&&!s.creative&&!document.hidden&&!interactionModalOpen(true)&&!buddyRequests?.busy()&&!islandTasks?.busy()&&!companionHelp?.busy();
 if(speakingThreat.state!==s||clock-speakingThreat.at>=.15){speakingThreat={state:s,at:clock,enemyNearby:s.objects.some(o=>o.type==='slime'&&o.hp>0&&Math.hypot(s.hero.x-o.x,s.hero.y-o.y)<=6),bossActive:s.objects.some(o=>o.kind===stormhornKind&&o.hp>0&&Math.hypot(s.hero.x-o.x,s.hero.y-o.y)<=9.5)};}
 return {sessionKey:String(s.backpack?.slot||'island'),active,sceneExploring:entryGate.ready&&!s.creative&&!document.hidden&&(islandFlight.active||realmUI?.isOpen()&&!realmUI.simulationPaused()||caveUI?.isOpen()&&!caveUI.simulationPaused()),safe:active&&defense.phase==='day'&&!hurt&&!target&&!strike&&!path.length,combat:!!(attackTime>0||strike?.weapon||target?.type==='slime'||s.underAttack),enemyNearby:speakingThreat.enemyNearby,bossActive:speakingThreat.bossActive,caveOpen:!!caveUI?.isOpen(),realmOpen:!!realmUI?.isOpen(),flying:islandFlight.active,modalOpen:interactionModalOpen(),building:mode!=='explore',creative:s.creative,paused:defense.paused,speakingBusy:!!(buddyRequests?.busy()||islandTasks?.busy()||companionHelp?.busy()),taskActive:!!(questBoard?.current()||s.islandTasks?.active||s.buddyRequests?.active||companionHelp?.visible()),homeOpen:!!homesUI?.isOpen(),hidden:document.hidden};
}
speakingInvitation=mountSpeakingInvitation({getSpeakingAllowed:speakingAllowed,getState:()=>s,getContext:speakingSessionContext,preview:!!tourPoint,onInvite:()=>{interfaceUI.open('adventure');message('! Your friend has a new little task.');},choose:({id,friend})=>{if(!speakingSessionContext().safe||s.buddyRequests?.active||questBoard?.current())return false;beginBuddyRequest(s,id,friend);return s.buddyRequests?.active?.id===id;},onChoose:()=>{saveWorld(true);buddyRequests.update(0);interfaceUI.open('adventure');questBoard.update();}});
speakingCheck=mountSpeakingCheckpoint({getSpeakingAllowed:speakingAllowed,getTotal:()=>s.defeated+checkpointDefeats,getState:()=>s,getContext:speakingSessionContext,preview:!!tourPoint,prepare:()=>{keys.clear();attackBuffer.clear();path=[];target=null;strike=null;attackTime=0;painting=false;clearOutdoorThreats(s);},start:({id,friend})=>{const active=s.buddyRequests?.active;if(active&&(active.id!==id||active.friend!==friend||active.phase!=='talk'))return false;if(!active&&!beginBuddyRequest(s,id,friend))return false;saveWorld(true);return buddyRequests.startSpeaking();}});
if(tourPoint&&new URLSearchParams(location.search).get('stress')==='speaking-moments'){s.creative=false;s.objects=s.objects.filter(o=>o.type!=='slime');const test=document.createElement('button');test.style.pointerEvents='auto';test.textContent='Preview 8 minutes · no save';test.onclick=()=>speakingInvitation.previewDue();document.querySelector('.scene-top').append(test);}
if(tourPoint&&new URLSearchParams(location.search).get('stress')==='speaking-checkpoint'){const test=document.createElement('button');test.style.cssText='position:fixed;bottom:16px;left:16px;z-index:9999;pointer-events:auto';test.textContent='Preview speaking check · no save';test.onclick=()=>speakingCheck.previewDue();document.body.append(test);}
canvas.addEventListener('pointerdown',e=>{if(!speakingInvitation.visible()||e.button!==0)return;const r=canvas.getBoundingClientRect();if(speakingInvitation.hit(e.clientX-r.left,e.clientY-r.top,point,zoom)){e.preventDefault();e.stopImmediatePropagation();}},true);
if(tourPoint&&new URLSearchParams(location.search).get('starter')==='1'){s.starterJourney={...s.starterJourney,simple:true,phase:'complete'};s.guidedAdventure.chosen=true;}
mountStarterIsland({getSpeakingAllowed:speakingAllowed,getState:()=>s,getDefense:()=>defense,save:()=>tourPoint?true:saveWorld(true),notify:message,openTools:id=>interfaceUI.open(id)});
updateBuildingCatalog=mountBuildingCatalog(()=>s,()=>({blueprint,tool,rotation,mode}));
function confirmLocalBuild(){
 const p=pendingBuild;if(!p||mode!=='build')return;
 if(p.source!==s||p.slot!==s.backpack?.slot||p.tiles!==JSON.stringify([...s.tiles])){cancelBuildPreview();message('Your island changed. Pick the spot again.');return;}
 const result=constructionEdit(s,defense,()=>p.move?moveConstruction(s,defense,p.from,`${p.at.x},${p.at.y}`,p.whole):buildBlueprint(s,p.blueprint,p.at.x,p.at.y,p.rotation));
 cancelBuildPreview();
 if(result.ok){clearBlueprint();clearBuildSelection();tool=null;burst(p.at.x,p.at.y,'#e8d293',10);}
 finishEdit(result);
}
if(tourPoint&&new URLSearchParams(location.search).get('stress')==='attack-aim'){
 const {mountAttackAimPreview}=await import('./rig/attackAimPreview.mjs');
 function equipPreview({heroGender,outfit,weapon,accessories}){
  s.creative=true;s.weapon=weapon;s.loadout={outfit:outfit==='waterfall-jade-armor'?'cloud-robes':outfit,...accessories};
  s.backpack={format:'cloudhaven-room-link',version:1,slot:'test',coins:0,avatars:[],accessories:[],heroGender:heroGender==='girl'?'girl':'boy'};
  const owned=['waterfall-jade-armor'];
  if(weapon==='mist-flower-sword'||weapon==='sky-seal-sword')owned.push(weapon);
  s.rareGear={...s.rareGear,owned,armor:outfit==='waterfall-jade-armor'?outfit:null};
  const loadout=rareArmorLoadout(s);warmPaintedGear(loadout,weapon);
  if(woodenSwordArtworkMatches(loadout,weapon))void warmWoodenSwordFrames(undefined,loadout.heroGender);
 }
 const previewWeapons=weaponMenuEntries().map(([id,item])=>[id,item.name]);
 const initialOutfit=woodenChopTour?'waterfall-jade-armor':'cloud-robes',initialWeapon=previewWeapons[0]?.[0];
 if(initialWeapon)equipPreview({heroGender:'boy',outfit:initialOutfit,weapon:initialWeapon,accessories:{}});
 mountAttackAimPreview(document,({direction,freeze,...gear})=>{
  if(!entryGate.ready)return;
  equipPreview(gear);s.hero={x:18,y:18};s.fox={x:17,y:18};camera={...s.hero};
  const offsets={right:[1,-1],left:[-1,1],back:[-1,-1],front:[1,1]};
  const step=Math.min(1.3,(weapons[s.weapon]?.range??1.85)*.58);
  s.objects=Object.entries(offsets).filter(([id])=>id===direction).map(([id,[dx,dy]])=>({id:'aim-'+id,type:'slime',kind:'stone',x:18+dx*step,y:18+dy*step,home:{x:18+dx*step,y:18+dy*step},hp:30,maxHp:30,rest:100,phase:0,facing:-1}));
  defense.paused=false;mode='explore';path=[];keys.clear();cooldown=0;strike=null;attackTime=0;heroLocomotion.facing='back';face=1;
  target=s.objects.find(o=>o.id==='aim-'+direction);act('slime',target);
  aimPreviewFrozen=freeze;if(freeze)attackTime=.36;
  toastUntil=0;$('toast').style.opacity='0';resize();
 },gear=>{if(!entryGate.ready||caveUI.isOpen())return false;aimPreviewFrozen=false;equipPreview(gear);caveUI.open();},{
  initialOutfit,initialWeapon,
  outfits:Array.from(gearCatalog.values()).filter(item=>item.slot==='outfit'&&item.ready&&isReleasedGear(item.id,item.slot)).map(item=>[item.id,item.name]),
  weapons:previewWeapons,
  accessories:Object.fromEntries(['head','aura'].map(slot=>[slot,Array.from(gearCatalog.values()).filter(item=>item.slot===slot&&item.ready&&isReleasedGear(item.id,item.slot)).map(item=>[item.id,item.name])])),
  onEquip(gear){if(entryGate.ready&&!caveUI.isOpen()){aimPreviewFrozen=false;strike=null;attackTime=0;equipPreview(gear);}},
 });
}
if(tourPoint&&new URLSearchParams(location.search).get('stress')==='coastal-wildlife'){
 const controls=document.createElement('nav');controls.setAttribute('aria-label','Unsaved sky wildlife review');
 controls.style.cssText='position:fixed;left:12px;bottom:88px;z-index:120;display:flex;gap:8px;flex-wrap:wrap;max-width:90vw;padding:8px;background:#fffbeaee;border-radius:16px';
 for(const kind of ['cloud-owl','leaf-ray','sun-moth','sky-ray']){
  const button=document.createElement('button');button.textContent='Fly to '+encounters[kind].name;
  button.style.cssText='padding:10px 14px;border-radius:14px;border:1px solid #668478;background:#f4f5e9;color:#244b43';
  button.onclick=()=>{
   if(!entryGate.ready)return;
   if(!islandFlight.active)beginIslandFlight();
   const o=islandFlight.foes.find(o=>o.kind===kind&&o.hp>0);if(!o)return;
   s.hero.x=o.homeX-3;s.hero.y=o.homeY+1;s.hero.moving=false;s.hp=5;
   camera={x:s.hero.x,y:s.hero.y};islandFlight.target=null;islandFlight.goal=null;
   path=[];target=null;keys.clear();defense.paused=false;message('Unsaved preview · '+encounters[kind].name);
  };controls.append(button);
 }
 document.body.append(controls);
}
mountParentSettings({online:!!cloudWorld,slot:/\.slot-(1|2|3|test)$/.exec(activeSaveKey)?.[1]||null,preview:!!tourPoint});
if(cloudWorld){
 // Register before the online controls consume gestures at window capture.
 const wakeSound=e=>{if(e.isTrusted&&!document.hidden)void sounds.unlock(true);};
 for(const type of ['pointerdown','pointerup','touchend','keydown'])window.addEventListener(type,wakeSound,{capture:true,passive:true});
 attachCloudScene();
}
{
 const pressed=new Map();
 const scene=()=>{
  if(!entryGate.ready||mode!=='explore'||interactionModalOpen()||homesUI?.isOpen()||document.hidden||document.documentElement.dataset.parentSessionPaused==='true'||document.documentElement.dataset.cloudSyncPaused==='true'||document.querySelector('dialog[open],.cave-wait:not([hidden]):not(.cave-overlay[hidden] *),.realm-question:not([hidden]):not(.realm-overlay[hidden] *)'))return null;
  if(snowUI?.isOpen()){
   if(snowUI.simulationPaused())return null;
   const overlay=document.querySelector('.snow-island:not([hidden])');
   return {canvas:overlay.querySelector('canvas'),id:overlay,coversPocketMenu:true};
  }
  const overlay=document.querySelector('.cave-overlay:not([hidden]),.realm-overlay:not([hidden])');
  if(overlay){if(overlay.matches('.cave-menu-open,.realm-menu-open')||caveUI?.simulationPaused()||realmUI?.simulationPaused())return null;return {canvas:overlay.querySelector('canvas'),id:overlay,tools:null};}
  return defense.paused?null:{canvas,id:islandFlight.active||cloudView?.flight?.active?'flight':'island',tools:document.querySelector('.bottom')};
 };
 const keyEvent=(target,type,key)=>target.dispatchEvent(new KeyboardEvent(type,{key,bubbles:true,cancelable:true}));
 mountTouchPilot({scene,move(x,y){
  if(cloudActions){cloudActions.touchMove(x,y);return;}
  const next=[x<0?'ArrowLeft':x>0?'ArrowRight':'',y<0?'ArrowUp':y>0?'ArrowDown':''].filter(Boolean);
  for(const [key,element] of pressed)if(!next.includes(key)){keyEvent(element,'keyup',key);pressed.delete(key);}
  const active=scene();if(active)for(const key of next)if(!pressed.has(key)){pressed.set(key,active.canvas);keyEvent(active.canvas,'keydown',key);}
 },attack(){if(cloudActions){cloudActions.touchAttack();return;}const active=scene();if(active){keyEvent(active.canvas,'keydown',' ');keyEvent(active.canvas,'keyup',' ');}},cancel:()=>cloudActions?.cancelTouch()});
}
if(document.documentElement.dataset.playtime==='true'){
 createPlaytimeReporter(window,()=>{
  if(!entryGate.ready||tourPoint||returnPreparation||defense.paused||(snowUI?.isOpen()&&snowUI.simulationPaused())||(caveUI?.isOpen()&&caveUI.simulationPaused())||(realmUI?.isOpen()&&realmUI.simulationPaused()))return null;
  return cloudView?.cave||snowUI?.isOpen()||caveUI?.isOpen()||realmUI?.isOpen()?'other':'island';
 });
}
if(document.documentElement.dataset.opsActivity==='true'){
 createActivityReporter(window,()=>{
  const cave=cloudWorld?!!cloudView?.cave&&!cloudView.cave.snow&&!cloudView.cave.realm:!!caveUI?.isOpen();
  return islandActivityArea({ready:entryGate.ready,preview:!!tourPoint,returning:!!returnPreparation,cave,
   caveReady:caveUI?.readyForActivity()});
 });
}
sounds.mount();creatureAudio(s);updateUI();updateExploration();if(tourPoint&&!cloudWorld){for(const id of ['save-now','export-save','import-save','save-file','reset'])$(id).disabled=true;$('save-status').textContent='Scenery tour · saving and importing are disabled.';}resize();requestAnimationFrame(tick);
import {mountPracticeModes,speakingAllowed,verifySpeakingAccess} from './rig/speakingAccessUI.mjs';
