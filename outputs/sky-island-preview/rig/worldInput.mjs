import {homeAtApproach,homeDoorAhead,homeDoorId} from './gates.mjs';
import {nearHome} from './homeSafety.mjs';
import {mountConnectionNotice} from './connectionNotice.mjs';
import {islandConnectionLost,islandMetrics,slowLoadMs} from './opsMetrics.mjs';
import {mountRealmCards} from './realmCards.mjs';
import {gridAxes} from './touchPilot.mjs';
import {heldDirections} from './steering.mjs';
import {createGroundMotion} from './groundMotion.mjs';
import {blocked as groundBlocked} from '../world.mjs';
import {canAttackTarget} from './targetApproach.mjs';
import {currentWeapon} from '../equipment.mjs';
import {realmGuidance} from './realmGuidance.mjs';
import {REALMS,realmLayout} from './realmState.mjs';
import {besideRealmFriend} from './realmPhrases.mjs';
import {nearbyRescue} from '../cave/phraseRescue.mjs';
import {listeningQuestion} from '../cave/caveListening.mjs';
import {caveHints} from '../cave/caveHints.mjs';
import {setHintText} from './hintPresentation.mjs';
import {stopHintNarration} from './hintNarration.mjs';
import {isLiveIslandObject} from './meadowTrees.mjs';
import {describeBuildSelection,mountBuildingConfirmation} from './buildingEditor.mjs';
import {previewBlueprint} from '../building.mjs';
import {hasPendingSkyRespawn,nearestSkyTarget,withinSkyReach} from './islandFlight.mjs';
// Drive the original canvas via server-acknowledged commands. The legacy
// simulation/input handlers must not also award a hit under the same pointer.
export function mountWorldInput({client,canvas,reviewBlocking=()=>false,ready,world,air,edge,canFly,cave,nearCave,nearRealm,defense,planCave,pick,tile,arrival,canEnterAdventure=()=>true,groundMoving=()=>false,apply,message,phase,routeTo,animateStep,windup=()=>{},pendingStrike=()=>{},selectGroundTarget=()=>{},pickBuilding=()=>null,buildingEditor,onBuildingChange=()=>{}}){
 let caveDir={x:0,y:0},pulseDue=0,lastCaveId=null;
 let lastSceneDirection=null,directionSentAt=-Infinity,groundWalkInput=null;
 let thumb={x:0,y:0},alt=false,queuedSwing=null;
 const entersScene=kind=>kind==='home_enter'||kind==='realm_enter'||kind==='cave_enter';
 const sceneKey=()=>cave()?.id??(air()?.active?'flight':'island');
 function touchMove(x,y){if(needsCheck||stopped)return;thumb=gridAxes(x,y);if(x||y){route=[];after=null;snowTrip=null;alt=false;}}
 function touchAttack(){if(client.waitingForSave?.()||!ready()||needsCheck||stopped||build)return;if(air()?.active)skySwing();else if(cave())caveSwing();else key({key:' ',target:canvas,preventDefault(){},stopImmediatePropagation(){}});}
 let plan=null,edit=null,selected=null,pendingBuild=null;
 let busy=false,needsCheck=false,checkSessionOnly=false,backgroundTab=document.hidden,stopped=false,build=false,piece=null,turn=0,sequence=0;
 const back=document.createElement('a'),bar=document.createElement('div');
 bar.className='world-command-bar';back.href='/play';back.textContent='Main menu';back.setAttribute('aria-label','Main menu');bar.append(back);
 const connection=mountConnectionNotice({retry:retryConnection});
 document.querySelector('header').append(bar);
 let lastError='',dayCombatUntil=0;
 const motion=createGroundMotion({start:client.current().snapshot.island.world.hero,blocked:(x,y)=>groundBlocked(world(),x,y),animate:animateStep});
 let route=[],after=null,nearAction=null,activeKind='',swingScene=null,swingTarget=null,snowTrip=null;
 const held=heldDirections(),placements=[];
 function stopRoute(){route=[];after=null;snowTrip=null;held.clear();}
 function retrySnowTrip(){
  if(!snowTrip||snowTrip.retries>=2)return false;
  snowTrip.retries++;
  snowTrip.replan=true;
  route=[];after=null;
  return true;
 }
 function visitSnowGate(point){
  if(stopped||needsCheck||!ready()||cave()||air()?.active)return false;
  stopRoute();
  build=false;plan=null;piece=null;clearSelection();preview(null);phase('explore');
  nearAction=null;swingTarget=null;queuedSwing=null;thumb={x:0,y:0};pendingStrike(null);
  snowTrip={point,retries:0,replan:true};
  return true;
 }
 function place(cmd){if(!ready()||needsCheck||stopped||placements.some(v=>v.x===cmd.x&&v.y===cmd.y))return;
  if(placements.length>=6){message('Let these pieces finish first.');return;}placements.push(cmd);}
 function queueSwing(kind,id){if(!ready()||needsCheck||stopped)return;
  const source=kind==='attack'?world().objects:kind==='cave_attack'?cave()?.run?.enemies:air()?.foes;
  const actor=source?.find(o=>o.id===id&&o.hp>0);if(!actor)return;
  if(kind==='attack'){void walk(actor,{kind,target:id});}else{swingScene=sceneKey();swingTarget={kind,target:id};windup(actor,kind);}}
 const buildConfirmation=mountBuildingConfirmation(),undoButton=document.querySelector('#undo-build');
 if(undoButton)undoButton.hidden=!client.current()?.snapshot?.canUndoBuild;
 const choosePlan=()=>phase('build',{plan,piece,turn});
 const buildingVersion=()=>client.live?JSON.stringify([...world().tiles]):client.current()?.revision;
 function clearSelection(){edit=null;selected=null;buildingEditor?.close();}
 function preview(cmd,label){
  pendingBuild=cmd?{cmd,revision:buildingVersion()}:null;
  if(!cmd){buildConfirmation.close();return;}
  buildConfirmation.show(label,()=>{
   if(!pendingBuild||busy||!ready())return;
   const {cmd,revision}=pendingBuild;preview(null);
   if(revision!==buildingVersion()||needsCheck){message('Your island changed. Choose a spot again.');return;}
   void send(cmd).then(ok=>{if(!ok)return;clearSelection();if(cmd.kind==='blueprint'){plan=null;phase('build');}});
  },()=>preview(null));
 }
 const buildingCommands=new Set(['build','blueprint','move_building','rotate_building','remove','undo_build']);
 const friendly={wrong_answer:'Try another phrase.',not_alive:'Return to your friend and try again.',protected:'Walk into the wild to fight.',out_of_range:'Move closer first.',blocked:'That path is blocked.',unknown_target:'That target is gone.',cooldown:'Almost ready. Try again.',invalid_construction:'That piece cannot go here.',conflict:'Your cloud progress changed. Check your connection to reload it.'};
 function show(envelope,keep=false){if(undoButton)undoButton.hidden=!envelope.snapshot?.canUndoBuild;if(selected&&!envelope.snapshot.island.world.tiles.some(([key])=>key===selected.x+','+selected.y))clearSelection();if(pendingBuild&&!client.live&&envelope.revision!==pendingBuild.revision)preview(null);if(!keep)motion.clear(envelope.snapshot.island.world.hero);apply(envelope,keep);if(pendingBuild&&client.live&&buildingVersion()!==pendingBuild.revision)preview(null);if(!client.waitingForSave?.())connection.clear();needsCheck=false;checkSessionOnly=false;}
 const unsubscribe=client.subscribe?.(envelope=>{if(stopped||needsCheck)return;
  if(busy){
   // A movement receipt can wait while state frames keep arriving. Paint
   // those poses without acknowledging, clearing, or reordering input.
   const current=cave(),next=envelope.snapshot.cave;
   if((activeKind==='cave_input'||activeKind==='cave_attack')&&current&&!current.realm&&next?.id===current.id&&current.hall===next.hall)apply(envelope,true);
   else if((activeKind==='flight_input'||activeKind==='sky_attack'||activeKind==='land')&&air()?.active&&envelope.snapshot.flight)apply(envelope,true);
   return;
  }
  const hero=envelope.snapshot.island.world.hero;
  const base=motion.base(),samePosition=hero.x===base.x&&hero.y===base.y;
  if(snowTrip&&!samePosition&&!retrySnowTrip()){stopRoute();message("Could not reach the Snow Island gate.");}
  const keep=!!motion.pending()&&samePosition;
  show(envelope,keep);
 });
 function lost(error){
  if(stopped)return;
  if(error?.code==='checkpoint_wait'){
   if(!needsCheck){swingTarget=null;queuedSwing=null;lastSceneDirection=null;connection.saving();}
   return;
  }
  if(document.documentElement?.dataset?.opsInsights==='true'){
   const cause=error?.code||error?.name;
   if(cause==='save_pending')islandMetrics().issue('save_failed',cave()?'cave':'island');
   else if(['session_unavailable','connection','unavailable','timeout','TimeoutError','TypeError'].includes(cause)){
    islandConnectionLost(cave()?'cave':'island');
   }
  }
  checkSessionOnly=error?.code==='session_unavailable'&&(!needsCheck||checkSessionOnly)&&(!client.live||client.connected?.()===true);
  needsCheck=true;clearDirection();placements.length=0;pendingLand=false;preview(null);clearSelection();connection.show(checkSessionOnly?{code:'session_check'}:error);
 }
 const unwatch=client.onFailure?.(lost);
 const sessionState=event=>{
  const {status,reason}=event.detail||{};
  if(status==='unavailable'){if(!needsCheck)lost({code:'session_unavailable'});return;}
  if(reason==='auth-change'||['signed-out','inactive','replaced','different-user','auth-change','device-blocked'].includes(status)){clearDirection();return;}
  if(status==='allowed'){
   if(needsCheck&&checkSessionOnly&&!busy&&client.connected?.())show(client.current());
   syncPresence();
  }
 };
 document.addEventListener('parent-session-state',sessionState);
 async function send(cmd,orderedStrike=false){
  const movement=cmd.kind==='walk_path'||cmd.kind==='steer_path';
  if(stopped||busy||needsCheck||!ready()||(!movement&&motion.pending()&&!(orderedStrike&&cmd.kind==='attack')))return false;busy=true;activeKind=cmd.kind;lastError='';
  const report=document.documentElement?.dataset?.opsInsights==='true',started=report&&cmd.kind==='cave_enter'&&cmd.id!=='snow-island'?performance.now():0;
  try{if(cmd.kind==='attack')pendingStrike(cmd.target);client.presence?.(true);let e=await client.submit(cmd);
   // Reward/exit success must mean durable progress, not merely an accepted
   // simulation action. Movement and combat keep their immediate live response.
   if(client.confirm&&['cave_phrase_rescue','realm_claim','realm_answer','cave_leave','trail_answer','snow_hall','home_enter','home_leave','home_craft','home_add_floor','home_change_floor','home_place_nest','home_welcome','home_story_start','home_story_gift','home_craft_nest'].includes(cmd.kind))e=await client.confirm(e.sequence);
   if(stopped||needsCheck)return false;
   if(started&&performance.now()-started>=slowLoadMs)islandMetrics().issue('load_slow','cave');
   const p=e.snapshot.island.world.hero,keep=movement?motion.ack(p):motion.pending()&&p.x===motion.base().x&&p.y===motion.base().y;if((movement||motion.pending())&&!keep){if(!retrySnowTrip())stopRoute();nearAction=null;pendingStrike(null);}show(e,keep);if(buildingCommands.has(cmd.kind))onBuildingChange();if(movement||cmd.kind==='attack'){dayCombatUntil=performance.now()+12000;pulseDue=Math.max(pulseDue,performance.now()+520);}return true;}
  catch(e){lastError=e.code;
   if(report&&['connection','unavailable','invalid_response','save_failed','save_pending','timeout','persistence_unavailable','TimeoutError','TypeError'].includes(e?.code||e?.name)){
    if(started)islandMetrics().issue('load_failed','cave');
    else if(!movement&&cmd.kind!=='outdoor_tick')islandMetrics().issue('save_failed',cave()?'cave':'island');
   }
   if(stopped||needsCheck||e.code==='checkpoint_wait'||e.code==='world_paused'&&cave()?.snow)return false;
   const known=client.current();
   if(cmd.kind==='cave_attack'&&e.code==='wrong_scene'&&known&&!known.snapshot.cave){show(known);return false;}
   if(['land','flight_input','sky_attack'].includes(cmd.kind)&&e.code==='wrong_scene'&&known?.snapshot?.flight?.active===false){show(known);return true;}
   const hero=known?.snapshot?.island?.world?.hero,coord=v=>cmd.kind==='walk_path'?Math.round(v):v;
   if(cmd.kind==='outdoor_tick'&&e.code==='cooldown')return false;
   if(movement&&e.code==='cooldown'&&hero&&coord(hero.x)===cmd.fromX&&coord(hero.y)===cmd.fromY){motion.cooldown(performance.now());return false;}
   if(cmd.kind==='attack'&&['cooldown','out_of_range','unknown_target','protected'].includes(e.code)&&hero&&hero.x===motion.base().x&&hero.y===motion.base().y){
    show(known,!!motion.pending());if(e.code!=='cooldown')message(friendly[e.code]);return false;
   }
   if(hero&&e.code==='unknown_target'&&(cmd.kind==='attack'||movement&&cmd.strike)){
    // Reconcile rejected movement, but don't release a thumb that is still down.
    show(known);message(friendly[e.code]);return false;
   }
   if(known&&((movement&&e.code==='blocked')||(cmd.kind==='cave_enter'&&cmd.id==='snow-island'&&['cooldown','out_of_range'].includes(e.code)))&&retrySnowTrip()){
    show(known);
    return false;
   }
   stopRoute();placements.length=0;swingTarget=null;nearAction=null;queuedSwing=null;thumb={x:0,y:0};pendingStrike(null);if(known)show(known);
   if(friendly[e.code]&&e.code!=='conflict'&&known){message(friendly[e.code]);}
   else lost(e);return false;
  }finally{if(cmd.kind==='attack')pendingStrike(nearAction?.cmd.target??null);busy=false;activeKind='';}
 }
 async function retryConnection(){if(busy||stopped||(!needsCheck&&motion.pending()))return false;stopRoute();busy=true;try{const envelope=await client.refresh({keepConnected:checkSessionOnly});if(stopped)return false;show(envelope);syncPresence();return true;}finally{busy=false;}}
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 function swingHere(actor){
  selectGroundTarget(actor?.id??null);
  windup(actor,'attack');
  if(!actor)return;
  const cmd={kind:'attack',target:actor.id};
  nearAction={cmd,mark:motion.mark()};pendingStrike(actor.id);
  if(!busy&&!motion.pending()){nearAction=null;void send(cmd,true);}
 }
 function walk(goal,action){
  const planned=routeTo(goal,action,motion.end());
  if(!planned){message('There is no clear path.');return false;}
  selectGroundTarget(action?.kind==='attack'?action.target:null);
  route=planned.slice();after=action||null;
  if(after?.kind==='attack'&&!route.length){after=null;swingHere(goal);}
  return true;
 }
 function visitQuest(point,kind){
  if(stopped||needsCheck||!ready()||defense().paused||reviewBlocking()||cave()||air()?.active||world().homestead?.location)return false;
  clearDirection();build=false;plan=null;piece=null;clearSelection();preview(null);phase('explore');
  if(!walk(point,{kind,id:point.id}))return false;
  canvas.focus();
  return true;
 }
 function key(e){
  if(document.documentElement.classList.contains('pocket-open'))return;
  if(world().homestead?.location?.kind==='house')return;
  if(e.target.closest('.quest-home button,.quest-stage-guide button,[data-cave-guide]'))return;
  if(e.target.closest('dialog:not([hidden]),input,select,textarea,.audio-drawer,.world-connection-notice,.cave-menu-open,.realm-menu-open,.practice-mode-switch,.realm-pocket-toggle,.cave-pocket-toggle,.cave-rescue-action,.cave-hint button,.island-pocket-menu,.parent-category-tabs,.parent-language-switch,#roofs,button[data-edit],.blueprints')||e.target===back)return;
  if(!ready()||stopped||needsCheck||reviewBlocking())return;e.stopImmediatePropagation();
  const k=e.key.toLowerCase();
  if(held.has(k)&&!build){e.preventDefault();if(!e.repeat){held.down(k);caveDir=held.read();route=[];after=null;snowTrip=null;
   if(!air()?.active&&!cave()&&!needsCheck)motion.steer(caveDir.x,caveDir.y,performance.now());}return;}
  if(air()?.active||cave()){if(k===' '){e.preventDefault();if(!e.repeat)(air()?.active?skySwing:caveSwing)();}return;}
  if(k==='r'&&build){e.preventDefault();turn=(turn+1)%4;choosePlan();}
  if(k===' '||k==='e'){
   e.preventDefault();if(e.repeat||build)return;
   const s=world(),from=motion.end();
   if(k===' '){
    if(after?.kind==='attack'){after=null;route=[];}
    const range=currentWeapon(s).range;
    const nearby=s.objects.filter(o=>o.type==='slime'&&isLiveIslandObject(o)&&canAttackTarget(from,o,range,(x,y)=>groundBlocked(s,x,y)));
    swingHere(nearby.sort((a,b)=>Math.hypot(a.x-from.x,a.y-from.y)-Math.hypot(b.x-from.x,b.y-from.y))[0]);
   }else{
    const resource=s.objects.filter(o=>o.type!=='slime'&&isLiveIslandObject(o)).sort((a,b)=>Math.hypot(a.x-s.hero.x,a.y-s.hero.y)-Math.hypot(b.x-s.hero.x,b.y-s.hero.y))[0];
    if(resource)void walk(resource,{kind:'gather',target:resource.id});
   }
  }
 }
 function keyup(e){const k=e.code==='Space'?' ':e.key.toLowerCase();if(held.has(k)){held.up(k);caveDir=held.read();if(cave()||air()?.active)e.stopImmediatePropagation();}}
 function clearDirection(keepWorld=false){lastSceneDirection=null;directionSentAt=-Infinity;selectGroundTarget(null);if(!keepWorld)client.presence?.(false);stopRoute();nearAction=null;pendingStrike(null);dayCombatUntil=0;swingTarget=null;caveDir={x:0,y:0};thumb={x:0,y:0};queuedSwing=null;sequence++;}
 function leaveView(){
  backgroundTab=true;
  const keepWorld=client.live&&!needsCheck&&!cave()&&!air()?.active&&!defense().paused;
  clearDirection(keepWorld);placements.length=0;pendingLand=false;motion.clear(motion.base());
  if(keepWorld)client.background();
 }
 function returnToView(){if(document.hidden)return;backgroundTab=false;syncPresence();}
 function visibility(){if(document.hidden)leaveView();else returnToView();}
 function skySwing(picked){
  const f=air();if(!f?.active)return;
  const foe=picked?(withinSkyReach(f.position,picked)?picked:null):nearestSkyTarget(f,f.position);
  if(foe)queueSwing('sky_attack',foe.id);else windup(null,'sky_attack');
 }
 function caveSwing(id){
  const scene=cave(),r=scene?.run;
  if(!r||client.waitingForSave?.())return;
  if(id){queueSwing('cave_attack',id);return;}
  const distance=a=>Math.hypot(a.x-r.hero.x,a.y-r.hero.y);
  const reach=scene.snow?currentWeapon(world()).range:Infinity;
  const enemy=r.enemies.filter(a=>a.hp>0&&distance(a)<=reach).sort((a,b)=>distance(a)-distance(b))[0];
  if(enemy)queueSwing('cave_attack',enemy.id);
  else windup(null,'cave_attack');
 }
 function walkToEntrance(entrance){
  const {kind,id}=entrance;
  if(defense().paused){message(sessionStorage.getItem('skysprig.phrase.chinese')==='off'?'Unpause to continue.':'Unpause to continue. · 先解除暫停，就能繼續。');return;}
  if(kind!=='home_enter'&&!canEnterAdventure()){message('Help your island friends first.');return;}
  void walk(entrance,{kind,id:kind==='home_enter'?homeDoorId(entrance):id});
 }
 function pointer(e){
  if(world().homestead?.location?.kind==='house')return;
  if(e.target.closest('.cave-menu-open canvas,.realm-menu-open canvas')){e.preventDefault();e.stopImmediatePropagation();return;}
  if(cave()&&e.target.closest('.cave-overlay canvas,.realm-overlay canvas')){e.preventDefault();e.stopImmediatePropagation();const c=planCave(e);if(c?.kind==='cave_attack')queueSwing(c.kind,c.target);else if(c)void send(c);return;}
  if(e.target!==canvas||e.button!==0||stopped)return;e.preventDefault();e.stopImmediatePropagation();
  if(!ready()||needsCheck)return;canvas.focus();const p=tile(e),actor=pick(e);
  if(air()?.active){skySwing(actor);return;}
  if(build){sequence++;
   if(edit==='home'||edit==='move'){if(selected)preview({kind:'move_building',...selected,toX:p.x,toY:p.y,whole:edit==='home'},'Move here?');return;}
   if(plan){
    const result=previewBlueprint(world(),plan,p.x,p.y,turn);
    if(result.ok)preview({kind:'blueprint',plan,x:p.x,y:p.y,turn},'Build here?');else message(result.message);
    return;
   }
   if(piece){place({kind:'build',...p,piece,turn});return;}
   const key=pickBuilding(e)??p.x+','+p.y,selection=describeBuildSelection(world(),key);
   if(selection){const [x,y]=key.split(',').map(Number);selected={x,y};buildingEditor.show(selection);}
   else{clearSelection();message('Choose a home or tap a building.');}
   return;
  }
  // A second finger on the map must not queue auto-walk behind a held joystick.
  if(thumb.x||thumb.y)return;
  snowTrip=null;
  const entrance=arrival(e);if(entrance){walkToEntrance(entrance);return;}
  if(!actor&&world().tiles.get(p.x+','+p.y)?.garden){void walk(p,{kind:'harvest_garden',x:p.x,y:p.y});return;}
  if(actor){void walk(actor,{kind:actor.type==='slime'?'attack':'gather',target:actor.id});return;}
  const home=homeAtApproach(world(),p);
  if(home)void walk(home,{kind:'home_enter',id:homeDoorId(home)});
  else void walk(p);
 }
 function click(e){
  if(e.target.closest('.quest-home button,.quest-stage-guide button,[data-cave-guide]'))return;
  if(e.detail&&e.target.closest('.trail-map-pile')&&ready()&&!stopped&&!needsCheck&&!build&&!cave()&&!air()?.active&&!world().homestead?.location){
   const entrance=arrival(e);
   if(entrance){e.preventDefault();e.stopImmediatePropagation();canvas.focus();walkToEntrance(entrance);return;}
  }
  if(e.target.closest('.house-stair-target,.homestead-scene,.homestead-tools,.home-word-game,.home-story-action,.homestead-panel,[data-piece-group],#builder-meadow,.quest-open,[data-quest-id=snow-island],.snow-island,.snow-travel,.trail-map-pile,.trail-review-dialog,.trail-review-friend,[data-trail-album]'))return;
  if(stopped||e.target.closest('.entry-screen,.cave-pocket-toggle,.cave-rescue-action,.realm-pocket-toggle,.realm-tablet,.practice-mode-switch,.child-symbol-key,.child-readable-hint button,.island-pocket-menu,.touch-pilot,.room-gear-link,.world-command-bar,.world-connection-notice,dialog[open],.workspace-tabs button,summary,.parent-settings-link,.parent-category-tabs,.parent-language-switch,#roofs,.audio-drawer #island-music-toggle,.audio-drawer #sound-toggle,.audio-drawer input[type=range]'))return;
  const b=e.target.closest('button, a, input, summary');if(!b)return;
  e.preventDefault();e.stopImmediatePropagation();if(!ready()||needsCheck)return;
  if(cave()?.realm){
   const v=cave(),g=realmGuidance(world(),v.id,v.run.hero);
   if(b.matches('.touch-realm-attack'))caveSwing();
   else if(b.matches('[data-action]')){if(g.near){if(g.phase==='talk')void openRealmCards();else if(g.phase==='work')void send({kind:'realm_work',step:g.step});else void send({kind:g.phase==='ready'?'realm_claim':'cave_leave'});}else void send({kind:'realm_walk',...g.target});}
   else if(b.matches('[data-leave],[data-exit]'))void sceneAction({kind:g.phase==='ready'&&g.near?'realm_claim':'cave_leave'});return;
  }
  if(cave()){if(b.closest('.cave-leave'))void sceneAction({kind:'cave_leave'});else if(b.closest('.cave-attack'))caveSwing();return;}
  if(air()?.active&&b.id==='attack'){skySwing();return;}
  if(b.dataset.swordTravel){travel();return;}
  if(b.dataset.realmGear){void send({kind:'equip_realm',id:b.dataset.realmGear,wear:b.dataset.wear==='true'});return;}
  if(b.id==='ready-night'){void send({kind:'start_night'});return;}
  if(b.id==='rotate'){if(build){turn=(turn+1)%4;choosePlan();message('Build direction: '+turn*90+'°');}return;}
  if(b.id==='build'||b.id==='explore'){preview(null);clearSelection();plan=null;piece=null;build=b.id==='build';if(!build)placements.splice(activeKind==='build'?1:0);phase(build?'build':'explore');sequence++;return;}
  if(b.dataset.blueprint){preview(null);clearSelection();piece=null;build=true;plan=b.dataset.blueprint;choosePlan();
   if(document.documentElement.classList.contains('pocket-open'))document.querySelector('.island-pocket-menu')?.click();
   message('Tap a clear spot for your home.');return;}
  if(b.dataset.edit){
   const action=b.dataset.edit;
   if(action==='undo'){preview({kind:'undo_build'},'Undo your last building change?');return;}
   if(action==='close'){clearSelection();return;}
   const selection=selected&&describeBuildSelection(world(),selected.x+','+selected.y);
   if(!selection){clearSelection();return;}
   if(action==='move'){
    const [x,y]=selection.moveKey.split(',').map(Number);
    selected={x,y};edit=selection.whole?'home':'move';buildingEditor.close();canvas.focus();message('Tap a clear spot to move it.');return;
   }
   if(action==='turn'){if(selection.canTurn)preview({kind:'rotate_building',...selected},'Turn this piece?');return;}
   const layer=buildingEditor.removalLayer(selection,action==='remove-layer');
   if(layer)preview({kind:'remove',...selected,piece:layer},'Remove this piece?');
   return;
  }
  if(b.dataset.tool){preview(null);clearSelection();stopRoute();plan=null;piece=b.dataset.tool;build=true;choosePlan();canvas.focus();return;}
  if(b.id==='attack'){key({key:' ',target:canvas,preventDefault(){},stopImmediatePropagation(){}});return;}
  message('This action is not connected to cloud play yet.');
 }
 window.addEventListener('keyup',keyup,true);window.addEventListener('blur',leaveView);window.addEventListener('pagehide',leaveView);window.addEventListener('focus',returnToView);window.addEventListener('pageshow',returnToView);document.addEventListener('visibilitychange',visibility);window.addEventListener('keydown',key,true);window.addEventListener('pointerdown',pointer,true);window.addEventListener('click',click,true);
 const help=document.createElement('button'),dialog=document.createElement('dialog');
 help.className='cave-rescue-action';help.type='button';help.hidden=true;
 dialog.className='cloud-rescue-question';dialog.setAttribute('aria-labelledby','cloud-rescue-title');
 dialog.innerHTML='<h2 id="cloud-rescue-title"></h2><p data-cave-voice class="prompt"></p><div class="answers"></div><p data-cave-voice role="status" hidden></p><button type="button" class="close">Back to cave</button>';
 dialog.style.cssText='max-width:min(32rem,92vw);max-height:85dvh;overflow:auto;padding:1.5rem;border:2px solid #b39d67;border-radius:16px;background:#222629;color:#fff;font:600 19px/1.45 inherit';
 document.body.append(dialog);const clue=dialog.querySelector('[role=status]'),answers=dialog.querySelector('.answers');
 const showClue=text=>{clue.hidden=false;setHintText(clue,text);};
 const hear=document.createElement('button');hear.type='button';hear.textContent='Listen';hear.hidden=true;answers.after(hear);let sample=null;
 const stopSample=()=>{const previous=sample;sample=null;previous?.pause();};
 dialog.addEventListener('close',()=>{stopHintNarration();stopSample();hear.hidden=true;});
 dialog.addEventListener('click',e=>{if(e.target.closest('[data-cave-voice] button'))stopSample();},true);
 dialog.querySelector('.close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{if(!stopped)document.querySelector('.cave-overlay:not([hidden]) canvas')?.focus();});
 let rescuePending=false,openingQuestion=false;
 help.onclick=async()=>{const scene=cave(),nearby=nearbyRescue(scene,world().caveAdventure),q=nearby&&listeningQuestion(scene.id);if(!q||!ready()||needsCheck||dialog.open||openingQuestion)return;
  stopHintNarration();clearDirection();openingQuestion=true;try{while(busy&&ready()&&!stopped)await wait(25);if(!ready()||stopped||!await send({kind:'cave_phrase_begin'})||!ready())return;}finally{openingQuestion=false;}dialog.querySelector('h2').textContent='Help '+q.name;setHintText(dialog.querySelector('.prompt'),caveHints.listen);clue.hidden=true;answers.replaceChildren();
  hear.hidden=false;hear.onclick=()=>{
   stopHintNarration();stopSample();
   const recording=new Audio(q.audio);sample=recording;
   void recording.play().catch(()=>{if(dialog.open&&sample===recording)showClue(caveHints.retry);});
  };
  answers.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px';
  for(const {key:id,label,icon} of q.choices){const b=document.createElement('button'),image=document.createElement('img');b.type='button';b.setAttribute('aria-label',label);image.src=icon;image.alt='';image.style.cssText='width:100%;height:90px;object-fit:contain';b.append(image);b.style.minHeight='56px';answers.append(b);
   b.onclick=async()=>{if(rescuePending||!ready())return;if(id!==q.answer){showClue(caveHints.rescueClue[scene.id]);return;}if(busy){showClue(caveHints.retry);return;}
    rescuePending=true;try{const ok=await send({kind:'cave_phrase_rescue',question:q.id,answer:id});
     if(!dialog.open)return;if(ok){answers.replaceChildren();stopSample();hear.hidden=true;showClue(caveHints.safe(q.name));dialog.querySelector('.close').focus();}
     else showClue(lastError==='wrong_answer'?caveHints.rescueClue[scene.id]:caveHints.retry);
    }finally{rescuePending=false;}};
  }dialog.showModal();
 };
 const realmCards=mountRealmCards({state:world,answer:async(id,question,choice)=>{if(cave()?.id!==id)return 'wrong_scene';return await send({kind:'realm_answer',question,choice})?null:lastError||'unavailable';}});
 function syncPresence(){
  if(!client.live||backgroundTab||document.hidden)return;
  if(needsCheck||defense().paused||dialog.open||realmCards.active()||openingQuestion||reviewBlocking())client.presence(false);
  else if(ready())client.presence(true);
 }
 const livePulse=client.live?setInterval(()=>{
  if(stopped){clearInterval(livePulse);unsubscribe?.();unwatch?.();return;}
  syncPresence();
 },200):null;
 const more=document.createElement('button');more.textContent='Practice more phrases';more.type='button';more.hidden=true;bar.append(more);
 async function openRealmCards(){if(openingQuestion||!ready()||needsCheck)return;openingQuestion=true;clearDirection();try{while(busy&&ready()&&!stopped)await wait(25);const v=cave();if(v?.realm&&await send({kind:'realm_begin'}))realmCards.open(v.id);}finally{openingQuestion=false;}}
 more.onclick=openRealmCards;const layouts=new Map(REALMS.map(r=>[r.id,realmLayout(r.id)]));
 const fly=document.createElement('button');fly.type='button';fly.className='flight-menu-button';bar.append(fly);fly.onclick=travel;
 const pocketFly=document.createElement('button');pocketFly.className='pocket-flight';pocketFly.type='button';pocketFly.dataset.swordTravel='1';pocketFly.hidden=true;document.querySelector('.stage').append(pocketFly);
 let pendingLand=false;
 function travel(){if(!ready()||stopped||needsCheck||cave())return;
  if(air()?.active){stopRoute();caveDir={x:0,y:0};thumb={x:0,y:0};swingTarget=null;queuedSwing=null;pendingLand=true;return;}
  clearDirection();thumb={x:0,y:0};
  if(!canFly()){message('Help Leaf Deer and discover a creature first.');return;}
  if(build||!edge(motion.end())){message('Walk to the island edge first.');return;}
  stopRoute();caveDir={x:0,y:0};after={kind:'takeoff'};
 }const enter=document.createElement('button');enter.type='button';bar.append(enter);enter.onclick=()=>{const c=nearCave()||nearRealm();if(c&&!cave())void send({kind:REALMS.some(r=>r.id===c.id)?'realm_enter':'cave_enter',id:c.id});};

 let externalAction=false,pendingSnowExit=false;
 async function sceneAction(command){
  // Tap movement is visible before its receipt. Honor one exit or gate tap
  // made during that interval, in order and only in the originating scene.
  if(externalAction&&cave()?.snow&&['snow_hall','cave_leave'].includes(command.kind)){
   if(pendingSnowExit)return false;
   const hall=cave().hall;
   pendingSnowExit=true;
   try{
    while(externalAction&&!stopped&&!needsCheck&&ready())await wait(25);
    if(!cave()?.snow||cave().hall!==hall)return false;
   }finally{pendingSnowExit=false;}
  }
  if(externalAction||stopped||needsCheck||!ready())return false;
  externalAction=true;
  clearDirection();
  try{
   const expires=performance.now()+2500;
   while(busy&&!stopped&&!needsCheck&&performance.now()<expires)await wait(25);
   if(busy||stopped||needsCheck)return false;
   return await send(command);
  }finally{externalAction=false;}
 }
 // The review dialog pauses the normal movement pump. Finish the steps the
 // child already took before asking the server to check pickup range.
 async function sendReview(command,stillCurrent){
  const current=()=>!stopped&&!needsCheck&&ready()&&reviewBlocking()&&stillCurrent();
  const deadline=performance.now()+12000;
  while(current()&&(busy||motion.pending())){
   if(performance.now()>=deadline)return false;
   if(!busy){
    const batch=motion.next(performance.now(),true);
    if(batch&&!await send(batch)&&lastError!=='cooldown')return false;
   }
   if(busy||motion.pending())await wait(25);
  }
  return current()&&send(command);
 }
 return {send,sendReview,sceneAction,entering:()=>entersScene(after?.kind)||entersScene(activeKind),attackInScene:caveSwing,goTo:(point,action=null)=>{if(action){clearDirection();build=false;phase('explore');}return walk(point,action);},visitQuest,visitSnowGate,walkToMeadow(point){
  clearDirection();build=false;edit=null;plan=null;preview(null);phase('explore');void walk(point,null);
 },stopForReview(){clearDirection();stopRoute();},groundWalkInput:()=>groundWalkInput,pump(ms){
   groundWalkInput=null;
   if(client.waitingForSave?.())return;
   const current=cave(),cid=current?.id??null;
   if(cid!==lastCaveId){
    lastCaveId=cid;lastSceneDirection=null;directionSentAt=-Infinity;
    const overlay=cid?document.querySelector(current.realm?'.realm-overlay:not([hidden])':'.cave-overlay:not([hidden])'):null;
    (overlay?.querySelector('header')||document.querySelector('body>header'))?.append(bar);
    help.remove();if(overlay?.classList.contains('cave-overlay'))overlay.append(help);
    caveDir={x:0,y:0};
   }
   const q=nearbyRescue(current,world().caveAdventure),hideHelp=!q||openingQuestion||dialog.open;
   if(help.hidden!==hideHelp)help.hidden=hideHelp;
   if(q&&help.textContent!=='Help '+q.name)help.textContent='Help '+q.name;
   more.hidden=!current?.realm||world().realmProgress?.runs?.[cid]?.phase==='talk'||!besideRealmFriend(cid,{...current?.run,layout:layouts.get(cid)});if(dialog.open||realmCards.active()||openingQuestion||reviewBlocking()||externalAction)return;const flying=!!air()?.active;fly.hidden=!!current||(!flying&&(build||!canFly()||!edge(motion.end())));const flyLabel=flying?'Land on island':'Ride a flying sword';if(fly.textContent!==flyLabel)fly.textContent=flyLabel;const hideShortcut=!!current||build||!!world().homestead?.location;
   if(pocketFly.hidden!==hideShortcut)pocketFly.hidden=hideShortcut;
   const shortcutLabel=flying?'Land':'Sword flight';
   if(pocketFly.textContent!==shortcutLabel)pocketFly.textContent=shortcutLabel;
   if(pendingLand&&!busy){pendingLand=false;if(flying)void send({kind:'land'});return;}const near=nearCave()||nearRealm();enter.hidden=!near||!!cave()||flying;if(near&&enter.textContent!=='Enter '+near.name)enter.textContent='Enter '+near.name;if(!ready()||needsCheck)return;

   if(nearAction&&!busy){if(build||current||flying){nearAction=null;pendingStrike(null);}else{
    // Confirm only steps taken before this swing. Later steps keep animating.
    const count=motion.through(nearAction.mark);
    if(count){const batch=motion.next(ms,true,count);if(batch){
     if(batch.dirs.length===count){
      const swing=nearAction;nearAction=null;
      void send({...batch,strike:swing.cmd.target}).then(ok=>{
       if(!ok&&lastError==='cooldown'&&!nearAction&&motion.through(swing.mark)&&!stopped&&!needsCheck)nearAction=swing;
       pendingStrike(nearAction?.cmd.target??null);
      });
     }else void send(batch);
    }}
    else{const a=nearAction;nearAction=null;void send(a.cmd,true);}
   }}
   const stream=current&&!current.realm&&(current.snow?client.snowDirection:client.caveDirection);
   if(stream){
    const wanted=thumb.x||thumb.y?thumb:held.read(),previous=lastSceneDirection||current.input||{x:0,y:0};
    const changed=wanted.x!==previous.x||wanted.y!==previous.y;
    if((changed||(wanted.x||wanted.y)&&ms-directionSentAt>=(current.snow?450:300))&&ms-directionSentAt>=55){
     try{
      if(stream(wanted.x,wanted.y)){lastSceneDirection={...wanted};directionSentAt=ms;}
     }catch(e){lost(e);}
    }
   }
   if(!busy&&swingTarget){const action=swingTarget;swingTarget=null;if(swingScene===sceneKey()){void send(action);return;}}
   if(world().homestead?.location?.kind==='house')return;
   if(!current&&!flying&&!build){
    if(after?.kind==='attack'&&!world().objects.some(o=>o.id===after.target&&isLiveIslandObject(o))){
     route=[];after=null;selectGroundTarget(null);
    }
    if(queuedSwing&&!busy){queuedSwing=null;key({key:' ',target:canvas,preventDefault(){},stopImmediatePropagation(){}});}
    if(snowTrip?.replan&&!busy&&!motion.pending()){
     const action={kind:'cave_enter',id:'snow-island'};
     const planned=routeTo(snowTrip.point,action,motion.base());
     if(!planned){stopRoute();message('There is no clear path to Snow Island.');return;}
     route=planned;after=action;snowTrip.replan=false;
    }
    const next=route[0],pos=motion.end(),dir=thumb.x||thumb.y?thumb:held.read(),manual=!after&&(dir.x||dir.y)?dir:null;
    if(next&&groundBlocked(world(),next.x,next.y)){if(!retrySnowTrip()){stopRoute();message('The path is blocked.');}}
    else if(next&&motion.predict(next.x-Math.round(pos.x),next.y-Math.round(pos.y),ms)){
     route.shift();
     if(!route.length&&after?.kind==='attack'){
      windup(world().objects.find(o=>o.id===after.target),'attack');
      nearAction={cmd:after,mark:motion.mark()};pendingStrike(after.target);after=null;
     }
    }
    else if(!next&&manual){
     const home=defense().paused?null:homeDoorAhead(world(),pos,manual);
     if(home){after={kind:'home_enter',id:homeDoorId(home)};held.clear();caveDir={x:0,y:0};thumb={x:0,y:0};}
     else {groundWalkInput=manual;motion.steer(manual.x,manual.y,ms);}
    }
    if(!busy&&!nearAction){const batch=motion.next(ms,!route.length&&!manual||!!next&&motion.microPending()||!!manual&&motion.tilesPending());if(batch){void send(batch);return;}}
    if(!busy&&!motion.pending()&&!route.length&&after&&(after.kind!=='home_enter'||!groundMoving())){const action=after;after=null;if(action.kind==='attack')windup(world().objects.find(o=>o.id===action.target),'attack');void send(action).then(ok=>{if(ok&&action.kind==='cave_enter'&&action.id==='snow-island')snowTrip=null;});return;}
   }else if(build){stopRoute();if(!busy){const batch=motion.next(ms,true);if(batch){void send(batch);return;}
    if(placements.length&&!motion.pending()){const cmd=placements[0];void send(cmd).finally(()=>{if(placements[0]===cmd)placements.shift();});return;}}}
   const wanted=thumb.x||thumb.y?thumb:current?.snow?held.read():caveDir,confirmedDirection=flying?air().input:current&&!current.realm?current.input:null;
   const changed=(flying||current&&!current.realm)&&(wanted.x!==(confirmedDirection?.x||0)||wanted.y!==(confirmedDirection?.y||0));
   if(busy||motion.pending()||ms<pulseDue&&!changed)return;
   if(queuedSwing){const targetScene=queuedSwing;queuedSwing=null;if(targetScene===sceneKey()){key({key:' ',target:canvas,preventDefault(){},stopImmediatePropagation(){}});return;}}
   if(stream)return;
   const dir=wanted;
   const skyReturning=!client.live&&!world().creative&&!defense().paused&&hasPendingSkyRespawn(air());
   if(flying){if(changed||dir.x||dir.y||skyReturning){pulseDue=ms+(changed||dir.x||dir.y?300:450);void send({kind:'flight_input',...dir});}}
   // The live snow simulation already advances enemies and tap routes while idle.
   // An unnecessary idle command occupies the only pending slot when a child starts walking.
   else if(client.live&&current?.snow&&!changed&&!dir.x&&!dir.y)return;
   else if(current&&(dir.x||dir.y||current.input||current.run.path?.length||current.run.strike||current.run.enemies.some(e=>e.hp>0))){pulseDue=ms+410;void send({kind:'cave_input',...dir});}
   else if(client.live)return; // The live worker, not client polling, advances monsters.
   else if(!current&&skyReturning){pulseDue=ms+450;void send({kind:'outdoor_tick'});}
   else if(defense().phase!=='day'){pulseDue=ms+520;void send({kind:'outdoor_tick'});}
   else if(!build&&!current&&!flying){
    pulseDue=ms+600;const s=world();
    if(!s.creative&&!defense().paused&&!nearHome(s,s.hero.x,s.hero.y)&&s.objects.some(o=>o.type==='slime'&&o.hp>0&&Math.hypot(s.hero.x-o.x,s.hero.y-o.y)<=8&&(Math.hypot(s.hero.x-o.x,s.hero.y-o.y)<5||o.kind==='stormhorn-guardian'&&o.home&&Math.hypot(s.hero.x-o.home.x,s.hero.y-o.home.y)<=9||ms<dayCombatUntil||o.cloudChase?.aware||o.windup>0||o.intent?.move)))void send({kind:'outdoor_tick'});
   }
},flightDirection(){return pendingLand||activeKind==='land'||stopped||needsCheck||!ready()?{x:0,y:0}:thumb.x||thumb.y?thumb:held.read();},caveDirection(){return !client.waitingForSave?.()&&!stopped&&!needsCheck&&ready()&&!openingQuestion&&!dialog.open&&!realmCards.active()?(thumb.x||thumb.y?thumb:held.read()):{x:0,y:0};},placements,touchMove,touchAttack,cancelTouch(){thumb={x:0,y:0};queuedSwing=null;},destroy(){window.removeEventListener('keyup',keyup,true);window.removeEventListener('blur',leaveView);window.removeEventListener('pagehide',leaveView);window.removeEventListener('focus',returnToView);window.removeEventListener('pageshow',returnToView);document.removeEventListener('visibilitychange',visibility);stopped=true;sequence++;window.removeEventListener('keydown',key,true);window.removeEventListener('pointerdown',pointer,true);window.removeEventListener('click',click,true);pocketFly.remove();buildConfirmation.destroy();help.remove();dialog.remove();realmCards.destroy();document.removeEventListener('parent-session-state',sessionState);unsubscribe?.();unwatch?.();connection.destroy();bar.remove();client.close();}};
}
