import {maxHeroHp} from './rig/speakingHealth.mjs';
import {raidHunters,stepRaidPursuit,clearRaidPursuit} from './rig/raidPursuit.mjs';
import {rareDamage} from './rig/realmState.mjs';
import {villageDecor,decorNames} from './rig/villageDecor.mjs';
import {countHunt,earnCoin} from './economy.mjs';
import {addWildPopulation} from './rig/wildPopulation.mjs';
import {newHomestead} from './homestead.mjs';
import {normalizeHomeAdventure} from './rig/homeAdventure.mjs';
import {normalizeAdventureLevel} from './rig/adventureLevel.mjs';
import {normalizeCaveProgress} from './cave/caveContent.mjs';
import {normalizeSnowProgress} from './cave/snowIsland.mjs';
import {wallMask,wallValue} from './house-layout.mjs';
import {gateValue,placementGateDirection} from './rig/gates.mjs';
import {addEncounters,encounterReward,shielded,encounterFor} from './rig/encounters.mjs';
import {clearSummons} from './rig/summoners.mjs';
import {createRaidNavigator} from './rig/raidNavigation.mjs';
import {bindDefense,structureBlocks,structureMax,forgetStructure,stepWards} from './rig/fortifications.mjs';
import {raidPlan,raidStats} from './rig/raidPlan.mjs';
import {runObservedHit} from './rig/hitEvents.mjs';
import {CAVES} from './cave/caveContent.mjs';
import {ISLAND_TASKS} from './cave/islandTaskContent.mjs';
import {SNOW_GATE} from './cave/snowIsland.mjs';
import {normalizeGuided} from './cave/guidedAdventure.mjs';
import {clearHomeVisitors} from './rig/homeSafety.mjs';
import {normalizeStarter} from './cave/starterJourney.mjs';
import {isLiveIslandObject} from './rig/meadowTrees.mjs';
export const key=(x,y)=>`${x},${y}`;
export const WORLD_WIDTH=104,WORLD_HEIGHT=90;
export const destinations={home:{x:7,y:9},forest:{x:18,y:12},ruins:{x:28,y:20},lake:{x:11,y:25},meadow:{x:18,y:18},highlands:{x:48,y:19},wildwood:{x:44,y:40},south:{x:26,y:46},east:{x:82,y:39},valley:{x:54,y:70}};
export const landmarks=[
 {id:'forest',name:'Big Tree',...destinations.forest,prop:0,color:'#b7d89d',clue:'Listen! The leaves are whispering.',reward:'wood'},
 {id:'ruins',name:'Old Gate',...destinations.ruins,prop:7,color:'#d9c5a0',clue:'This old gate once led to the sky.',reward:'stone'},
 {id:'lake',name:'Moon Light',...destinations.lake,prop:8,color:'#a5d8df',clue:'Look at the light on the water.',reward:'wood'},
 {id:'highlands',name:'Crystal Hill',...destinations.highlands,prop:4,color:'#becde9',clue:'We can see our village from here!',reward:'stone'},
 {id:'wildwood',name:'Old Pine',...destinations.wildwood,prop:1,color:'#82baa7',clue:'A tiny friend lives under this tree.',reward:'wood'},
 {id:'south',name:'Sun Garden',...destinations.south,prop:8,color:'#eed6a4',clue:'Warm sun helps the flowers grow.',reward:'stone'},
];
export function regionAt(x,y){return y>36?(x>38?'wildwood':'south'):x>37?'highlands':x>24?'ruins':y>20?'lake':x>14?'forest':'home';}
export const regionColors={home:['#b7ca91','#b3c68d','#b9cc96'],forest:['#9bb987','#abc295','#a0bc8f'],ruins:['#b9b7a0','#c0bea7','#b0b39a'],lake:['#9cbfb0','#a8c8b6','#aac6a9'],highlands:['#a8b9bc','#b5c5c3','#a4b6b4'],wildwood:['#88aa91','#91b099','#86a995'],south:['#c4c796','#ccd1a1','#c3cc97']};
export function normalizeExploration(value){return {visited:[...new Set(Array.isArray(value?.visited)?value.visited.filter(id=>landmarks.some(l=>l.id===id)):[])]};}
export function nearestLandmark(s){return landmarks.find(l=>Math.hypot(s.hero.x-l.x,s.hero.y-l.y)<=2);}
export function inspectLandmark(s,id){const l=landmarks.find(l=>l.id===id);if(!l||Math.hypot(s.hero.x-l.x,s.hero.y-l.y)>2)return 'Walk closer to the landmark.';s.exploration=normalizeExploration(s.exploration);if(s.exploration.visited.includes(id))return l.clue;s.exploration.visited.push(id);if(!s.creative)s.materials[l.reward]+=2;return `${l.name} discovered! ${s.creative?l.clue:'+2 '+l.reward+'. '+l.clue}`;}
export const lakes=[{x:11,y:8,width:60,height:28,seed:1},{x:15,y:25,width:162,height:72,seed:3},{x:48,y:43,width:205,height:88,seed:5}];
export function waterAt(x,y){return lakes.some(l=>{const dx=(x-l.x-y+l.y)*35/l.width,dy=(x-l.x+y-l.y)*18/l.height,a=Math.atan2(dy,dx),r=1+.08*Math.sin(a*3+l.seed)+.045*Math.cos(a*5-l.seed);return Math.hypot(dx,dy)<r;});}
// Static reservations do not disappear when a quest is finished or an NPC moves.
export function buildRestriction(x,y,tool='floor'){
 if(tool==='remove')return null;
 if(Math.hypot(x-7,y-7)<1.5)return 'Keep the village crystal clear.';
 if([...CAVES,SNOW_GATE,...ISLAND_TASKS.filter(t=>t.art)].some(p=>Math.hypot(x-p.x,y-p.y)<3))return 'Keep this entrance clear. Try open grass.';
 const targets=[...landmarks,...ISLAND_TASKS.flatMap(t=>[t,t.to,...(t.checkpoints||[])].filter(Boolean))];
 if(targets.some(p=>Math.hypot(x-p.x,y-p.y)<1))return 'Keep this task spot clear. Try open grass.';
 if(tool!=='smallbridge'&&[-.5,0,.5].some(dx=>[-.5,0,.5].some(dy=>waterAt(x+dx,y+dy))))return 'Keep the lake clear. Try dry grass.';
 return null;
}
export function land(x,y){return Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<WORLD_WIDTH&&y<WORLD_HEIGHT&&((((x-7.5)/7.2)**2+((y-7)/6.6)**2<1)||(((x-21)/15)**2+((y-18)/13)**2<1)||(((x-45)/23)**2+((y-28)/20)**2<1)||(((x-32)/20)**2+((y-44)/15)**2<1)||(((x-77)/25)**2+((y-39)/23)**2<1)||(((x-54)/27)**2+((y-67)/21)**2<1));}
export const terrain=[];for(let x=0;x<WORLD_WIDTH;x++)for(let y=0;y<WORLD_HEIGHT;y++)if(land(x,y))terrain.push({x,y});terrain.sort((a,b)=>a.x+a.y-b.x-b.y);
export const costs={floor:{wood:2},wall:{wood:3},window:{wood:2},roof:{wood:2},lantern:{stone:2},gate:{wood:4},tower:{wood:6,stone:2},frost:{wood:3,stone:4},campfire:{wood:2,stone:4},garden:{wood:3,stone:1},...Object.fromEntries(Object.entries(villageDecor).map(([id,d])=>[id,d.cost]))};
export function fresh(){const s={snowIsland:normalizeSnowProgress(),islandTasks:{done:[],active:null},companionHelp:{done:[]},caveAdventure:normalizeCaveProgress(),fortifications:{openGates:[],reinforced:[],beacons:[]},challenges:{lastDay:{}},materials:{wood:24,stone:12,crystal:0},hero:{x:7,y:9},fox:{x:6,y:10},hp:5,gathered:0,built:0,defeated:0,objects:[],tiles:new Map(),reward:false};
  s.beginnerSupport=false;
  s.guidedAdventure=normalizeGuided();
  s.starterJourney=normalizeStarter();
  s.speakingLevel=1;
  [[2,6],[3,3],[4,2],[6,2],[8,2],[2,9],[3,10],[4,11],[5,12],[2,8]].forEach(([x,y],i)=>s.objects.push({id:'tree'+i,x,y,type:'tree',hp:3,variant:i%3}));
  [[3,7],[9,3],[11,6],[10,12]].forEach(([x,y],i)=>s.objects.push({id:'rock'+i,x,y,type:'rock',hp:2}));
  [[10,4],[11,4],[10,6]].forEach(([x,y],i)=>s.objects.push({id:'slime'+i,x,y,type:'slime',hp:3,phase:i*2,home:{x,y}}));
  for(const{x,y}of terrain){if(x<15&&y<15)continue;if(Object.values(destinations).some(p=>Math.hypot(p.x-x,p.y-y)<2))continue;if(x%6===0||y%6===0)continue;const outer=x>=64||y>=58,n=(x*37+y*19)%(outer?83:41);if(n<(outer?2:3))s.objects.push({id:`forest-${x}-${y}`,x,y,type:'tree',hp:3,variant:n});else if(n===9)s.objects.push({id:`ore-${x}-${y}`,x,y,type:'rock',hp:3});}
  [[18,10],[20,13],[23,15],[27,18],[30,21],[25,24],[17,26],[12,22],[32,17]].forEach(([x,y],i)=>{s.objects=s.objects.filter(o=>o.x!==x||o.y!==y);s.objects.push({id:'wild-slime'+i,x,y,type:'slime',hp:3,phase:i,home:{x,y}});});
  [[5,6],[6,6],[5,7],[6,7]].forEach(([x,y])=>s.tiles.set(key(x,y),{floor:true}));s.tiles.get('5,6').wall=0;s.tiles.get('6,6').wall=0;s.tiles.get('5,7').wall=1;
  s.objects.filter(o=>o.type==='slime').forEach((o,i)=>{o.kind=['moss','runner','stone'][i%3];o.maxHp=o.hp;o.facing=-1;});
  s.tiles.set('8,7',{floor:true,tower:true});s.tiles.set('9,7',{floor:true,frost:true});
  s.creative=false;s.freeParts=new Set();s.gardenTimers=new Map();s.campfireTimer=0;s.homestead=newHomestead();s.homeAdventure=normalizeHomeAdventure(null);
  for(const o of s.objects)if(o.type==='slime'&&waterAt(o.x,o.y)){o.x+=3;o.home={x:o.x,y:o.y};}
  s.objects=s.objects.filter(o=>Math.hypot(o.x-18,o.y-18)>5.2&&!waterAt(o.x,o.y));
  s.expandedWorld=true;s.worldRevision=2;s.exploration=normalizeExploration();s.adventureLevel=normalizeAdventureLevel();
  addEncounters(s,(x,y)=>blocked(s,x,y));addWildPopulation(s,(x,y)=>blocked(s,x,y),destinations);clearHomeVisitors(s,blocked,encounterFor);return s;
}
// The same scenery list drives rendering and navigation. Existing buildings
// always win, so loading an older island never buries a player structure.
const scenerySites=[...landmarks.map(l=>({x:l.x+1,y:l.y-1,prop:l.prop,size:l.prop===7?170:l.prop<2?190:130})),...[[26,18],[30,18],[26,22],[30,22]].map(([x,y])=>({x,y,prop:y===18?8:2,size:y===18?112:64}))];
const sceneryByTile=new Map(scenerySites.map(p=>[key(p.x,p.y),p]));
const sceneryPresent=(s,p)=>!s.tiles.has(key(p.x,p.y))&&!s.objects.some(o=>o.type!=='slime'&&isLiveIslandObject(o)&&Math.hypot(o.x-p.x,o.y-p.y)<.6);
export function scenery(s){return scenerySites.filter(p=>sceneryPresent(s,p));}
export function blocked(s,x,y){const k=key(x,y),t=s.tiles.get(k),site=sceneryByTile.get(k);return !land(x,y)||(waterAt(x,y)&&!t?.floor)||structureBlocks(s,k)||!!(site&&sceneryPresent(s,site))||s.objects.some(o=>o.type!=='slime'&&o.x===x&&o.y===y&&isLiveIslandObject(o));}
// A search-scoped snapshot avoids scanning every tree at every BFS neighbor.
// Never persist or retain it across gameplay edits: the next search is fresh.
export function collisionSnapshot(s){
 const occupied=new Set(s.objects.filter(o=>o.type!=='slime'&&isLiveIslandObject(o)).map(o=>key(o.x,o.y)));
 for(const p of scenery(s))occupied.add(key(p.x,p.y));
 return(x,y)=>{const k=key(x,y),t=s.tiles.get(k);return !land(x,y)||(waterAt(x,y)&&!t?.floor)||structureBlocks(s,k)||occupied.has(k);};
}
// Build occupancy once per search, not by rescanning every object for every neighbor.
// A fresh snapshot preserves changes from construction, harvesting and save loads.
export function routeToAny(s,start,ends,isBlocked=collisionSnapshot(s)){
 const goals=new Set(ends.filter(p=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&!isBlocked(p.x,p.y)).map(p=>key(p.x,p.y)));
 const begin={x:Math.round(start.x),y:Math.round(start.y)},queue=[begin],prev=new Map([[key(begin.x,begin.y),null]]);
 if(!goals.size)return {found:false,path:[]};
 for(let i=0;i<queue.length;i++){const a=queue[i];if(goals.has(key(a.x,a.y))){const path=[];let p=a;while(p){path.push(p);p=prev.get(key(p.x,p.y));}path.reverse();return {found:true,path:path.slice(1)};}
  for(const[dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const b={x:a.x+dx,y:a.y+dy},k=key(b.x,b.y);if(!prev.has(k)&&!isBlocked(b.x,b.y)){prev.set(k,a);queue.push(b);}}
 }
 return {found:false,path:[]};
}
export function route(s,start,end){return routeToAny(s,start,[end]).path;}
export function place(s,x,y,tool,rotation=0){if(!land(x,y))return 'Build on the grass.';const restriction=buildRestriction(x,y,tool);if(restriction)return restriction;if(tool!=='remove'&&s.objects.some(o=>Math.round(o.x)===x&&Math.round(o.y)===y&&isLiveIslandObject(o)))return 'This spot is busy.';const k=key(x,y),tile=s.tiles.get(k)||{};
 if(tool==='remove'&&tile.smallbridge&&waterAt(x,y)&&[s.hero,s.fox].some(o=>Math.round(o.x)===x&&Math.round(o.y)===y))return 'Step off the bridge first.';
 if(tool==='remove'){const decor=decorNames.find(id=>tile[id]);if(decor){const free=s.freeParts.has(`${k}:${decor}`);if(!free)for(const[m,n]of Object.entries(costs[decor]))s.materials[m]+=n;delete tile[decor];s.freeParts.delete(`${k}:${decor}`);if(decor==='smallbridge'&&s.freeParts.has(`${k}:floor`)){delete tile.floor;s.freeParts.delete(`${k}:floor`);}if(!Object.keys(tile).length)s.tiles.delete(k);return 'Removed. Materials returned.';}}
 if(decorNames.includes(tool)){
  if(Object.keys(tile).some(id=>id!=='floor')||scenery(s).some(p=>p.x===x&&p.y===y))return 'Choose a clear spot.';
  if(tool!=='smallbridge'&&waterAt(x,y))return 'Plant or build on dry grass.';
  if(!s.creative&&Object.entries(costs[tool]).some(([m,n])=>s.materials[m]<n))return 'Gather more materials first.';
  if(s.creative)s.freeParts.add(`${k}:${tool}`);else for(const[m,n]of Object.entries(costs[tool]))s.materials[m]-=n;
  tile[tool]=true;if(tool==='smallbridge'&&!tile.floor){tile.floor=true;s.freeParts.add(`${k}:floor`);}s.tiles.set(k,tile);s.built++;return 'Lovely! Your village is growing.';
 }
 if(tool!=='remove'&&decorNames.some(id=>tile[id]))return 'This spot already has a decoration.';
 if(tool==='remove'){for(const t of ['campfire','garden','frost','tower','gate','lantern','roof','window','wall','floor'])if(tile[t]!==undefined){if(t==='gate'&&s.homestead?.homes?.[k])return 'Keep this home entrance. Use Move home instead.';const units=t==='wall'?wallMask(tile.wall).toString(2).replaceAll('0','').length:1,free=(s.freeParts?.has(`${k}:${t}`)?1:0)+(t==='wall'?[...s.freeParts].filter(p=>p.startsWith(k+':wall-edge-')).length:0);delete tile[t];if(['wall','gate','tower','frost','lantern'].includes(t))forgetStructure(s,k);for(const p of [...s.freeParts])if(p===`${k}:${t}`||(t==='wall'&&p.startsWith(k+':wall-edge-')))s.freeParts.delete(p);for(const[m,n]of Object.entries(costs[t]))s.materials[m]+=n*Math.max(0,units-free);if(t==='garden')s.gardenTimers?.delete(k);if(!Object.keys(tile).length)s.tiles.delete(k);return free===units?'Free piece removed.':'Piece removed. Materials returned.';}return 'There is nothing to remove.';}
 if(Math.round(s.hero.x)===x&&Math.round(s.hero.y)===y&&tool==='wall')return 'Move off this tile first.';
 if(tool==='gate'&&tile.gate&&tile.gate!==gateValue(rotation)){tile.gate=gateValue(rotation);return 'Lovely! Gate turned. No extra cost.';}
 const edge=1<<(rotation%4);if(tool==='wall'&&tile.wall!==undefined){if(wallMask(tile.wall)&edge)return 'That piece is already here.';if(!s.creative&&s.materials.wood<3)return 'Gather more materials first.';if(!s.creative)s.materials.wood-=3;else s.freeParts.add(`${k}:wall-edge-${rotation%4}`);tile.wall=wallValue(wallMask(tile.wall)|edge);s.built++;return 'Lovely! Corner joined.';}
 if(tile[tool]!==undefined)return 'That piece is already here.';if(tool!=='floor'&&!tile.floor)return 'Place a floor first.';if(tool==='window'&&tile.wall===undefined)return 'Put a wall here first.';if(tool==='roof'&&tile.wall===undefined&&![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>{const n=s.tiles.get(key(x+dx,y+dy));return n?.roof||n?.wall!==undefined;}))return 'Put a wall under your roof.';
 const fixtures=['gate','tower','frost','campfire','garden'];if(fixtures.includes(tool)&&(tile.wall!==undefined||fixtures.some(t=>tile[t])))return 'Choose an empty floor for this piece.';if(tool==='wall'&&fixtures.some(t=>tile[t]))return 'This floor already has a building.';
 const cost=costs[tool];if(!cost)return 'Choose a building piece.';if(!s.creative&&Object.entries(cost).some(([m,n])=>s.materials[m]<n))return 'Gather more materials first.';
 if(s.creative){s.freeParts??=new Set();s.freeParts.add(`${k}:${tool}`);}else for(const[m,n]of Object.entries(cost))s.materials[m]-=n;tile[tool]=tool==='wall'?wallValue(edge):tool==='gate'?gateValue(placementGateDirection(s,x,y,rotation)):true;s.tiles.set(k,tile);if(tool==='gate'&&s.fortifications)s.fortifications={...s.fortifications,openGates:s.fortifications.openGates.filter(id=>id!==k)};s.built++;return tool==='gate'?'Lovely! Gate lined up and closed.':'Lovely! Keep building.';
}
function applyHit(s,obj,weaponId){if(!obj||obj.hp<=0)return null;if(shielded(obj))return 'Shield up! Wait for it to open.';obj.hp=Math.max(0,obj.hp-(obj.type==='slime'?rareDamage(s,weaponId):1));if(obj.type==='tree'){s.materials.wood+=2;s.gathered+=2;return '+2 wood';}if(obj.type==='rock'){s.materials.stone+=2;return '+2 stone';}if(obj.hp===0){if(obj.isSummoned===true)return 'Summon faded. No materials.';clearSummons(s,obj.id);s.defeated++;if(obj.raid)return 'Raider stopped!';const reward=encounterReward(s,obj);if(reward)return reward;s.materials.crystal+=3;s.materials.wood+=4;if(!obj.raid)countHunt(s);return '+3 crystals · +4 wood';}return 'Nice hit!';}
export function hit(s,obj,weaponId=s.weapon){return obj&&isLiveIslandObject(obj)?runObservedHit(s,obj,()=>applyHit(s,obj,weaponId)):null;}

// This sandbox state never reads or writes the main game's saves.
export function defenseState(){return {phase:'day',day:1,wave:0,time:0,hp:100,paused:false,shots:[],cooldowns:new Map(),damage:new Map(),wardCooldowns:{},won:false,foxCooldown:0};}
export function readyForNight(d){if(d.phase!=='day')return false;d.phase='dusk';d.time=8;d.wave=0;d.hp=100;d.won=false;return true;}
const raidNavigator=createRaidNavigator({width:WORLD_WIDTH,height:WORLD_HEIGHT,land,water:waterAt,scenery});
export function advanceDefense(s,d,dt,{heroAway=false}={}){
 d.heroHit=false;bindDefense(s,d);if(d.paused||d.phase==='day')return;
 const finish=won=>{d.phase='dawn';d.time=7;d.won=won;s.objects=s.objects.filter(o=>!o.raid);d.shots=[];if(won){s.materials.crystal+=12;s.materials.wood+=10;s.materials.stone+=6;earnCoin(s,'night-'+d.day);}s.hp=maxHeroHp(s);};
 if(d.phase==='dawn'){d.time-=dt;if(d.time<=0){d.phase='day';d.day++;d.hp=100;}return;}
 if(d.phase==='dusk'){d.time-=dt;if(d.time>0)return;d.phase='night';d.time=0;dt=0;}
 const enemies=()=>s.objects.filter(o=>o.raid&&o.hp>0);
 if(!enemies().length){d.time-=dt;if(d.time<=0){if(d.wave===3){finish(true);return;}d.wave++;const plan=raidPlan(d.day,d.wave);for(let i=0;i<plan.count;i++){const kind=i===plan.count-1&&plan.elite?plan.elite:['moss','runner','stone'][i%3],stats=raidStats(kind),spawn=raidNavigator.spawn(s,d,{x:plan.x+i%2,y:plan.y+Math.floor(i/2)});if(!spawn)continue;const{x,y}=spawn;s.objects.push({id:`raid-${d.day}-${d.wave}-${i}`,type:'slime',raid:true,kind,x,y,home:{x,y},hp:stats.hp,maxHp:stats.hp,phase:i,rest:0});}d.time=4;}}
 for(const [k,t]of s.tiles){if(!t.tower&&!t.frost)continue;if((d.damage.get(k)||0)>=structureMax(s,k))continue;const [x,y]=k.split(',').map(Number),cd=(d.cooldowns.get(k)||0)-dt;d.cooldowns.set(k,cd);if(cd>0)continue;const target=enemies().filter(o=>Math.hypot(o.x-x,o.y-y)<5.5).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];if(target){d.shots.push({x,y,target,life:.38,total:.38,frost:!!t.frost});d.cooldowns.set(k,t.frost?1.7:1);}}
 // Companion support is handled by its own species ability, not a universal ice attack.
 for(const shot of d.shots){shot.life-=dt;if(shot.life<=0&&shot.target.hp>0){hit(s,shot.target);shot.target.hitTime=.4;if(shot.frost)shot.target.slow=3;if(shot.target.hp===0)shot.target.fade=.75;}}d.shots=d.shots.filter(p=>p.life>0);
 stepWards(s,d,dt);const raidField=raidNavigator.prepare(s,d),hunters=heroAway?new Set():raidHunters(s);
 for(const o of enemies()){if(o.indoorRaid)continue;o.spiritStun=Math.max(0,(o.spiritStun||0)-dt);if(o.spiritStun>0)continue;o.slow=Math.max(0,(o.slow||0)-dt);o.raidCooldown=Math.max(0,(o.raidCooldown||0)-dt);
  if(hunters.has(o)){const chase=stepRaidPursuit(s,o,dt,raidStats(o.kind),(x,y)=>blocked(s,x,y));if(chase.hit)d.heroHit=true;if(chase.handled){o.raidWindup=0;continue;}}else clearRaidPursuit(o);
  const dist=Math.hypot(7-o.x,7-o.y),intent=raidNavigator.intent(s,d,o,raidField);if(!intent)continue;
  const dx=intent.x-o.x,dy=intent.y-o.y,remaining=Math.hypot(dx,dy),barrier=intent.barrier&&remaining<=1.01;
  if(barrier||dist<.45){if(o.raidCooldown<=0){const stats=raidStats(o.kind);if(!o.raidWindup){o.raidWindup=stats.windup;o.windup=stats.windup;}else{o.raidWindup=Math.max(0,o.raidWindup-dt);o.windup=o.raidWindup;if(!o.raidWindup){o.raidCooldown=1.2;o.leap=.35;if(barrier)d.damage.set(intent.key,Math.min(structureMax(s,intent.key),(d.damage.get(intent.key)||0)+stats.damage));else d.hp=Math.max(0,d.hp-stats.coreDamage);}}}continue;}o.raidWindup=0;o.windup=0;
  const speed=raidStats(o.kind).speed*(o.slow>0?.35:1),step=Math.min(remaining,speed*dt);
  if(remaining>0){o.x+=dx/remaining*step;o.y+=dy/remaining*step;}
 }
 if(d.hp<=0)finish(false);
}
