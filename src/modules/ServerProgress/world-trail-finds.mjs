import {TRAIL_REVIEW_CATALOG as catalog} from '../../../outputs/sky-island-preview/rig/trailReviewCatalog.mjs';
import {applyTrailReward} from '../../../outputs/sky-island-preview/rig/trailReview.mjs';
import {blocked,land} from '../../../outputs/sky-island-preview/world.mjs';
import {caveRoute} from '../../../outputs/sky-island-preview/cave/caveEngine.mjs';
import {maxHeroHp} from '../../../outputs/sky-island-preview/rig/speakingHealth.mjs';

const scene=world=>world.cave?.snow?(world.cave.hall?'hall':'snow'):world.cave?'cave':world.flight?.active?'air':'island';
const eligible=world=>['island','snow'].includes(scene(world))&&!world.defense.paused&&world.state.hp>0;
const hero=world=>world.cave?.snow?world.cave.run.hero:world.state.hero;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const safe=world=>{
 if(!eligible(world))return false;
 const h=hero(world),enemies=world.cave?.snow?world.cave.run.enemies:world.state.objects.filter(o=>o.type==='slime');
 return !enemies.some(o=>o.hp>0&&distance(o,h)<4);
};
const seeded=(n,salt)=>((Math.imul(n,1_664_525)+salt*1_013_904_223)>>>0)/4294967296;
export function advanceTrailFinds(world,ms){
 if(!eligible(world))return;
 const activity=world.trailFinds??={active:0,next:180,serial:0,piles:[]};
 activity.active+=Math.max(0,Math.min(ms,500))/1000;
 activity.piles=activity.piles.filter(p=>p.expires>activity.active);
 if(activity.active<activity.next||activity.piles.length>=2||!safe(world)||world.defense.phase!=='day')return;
 const at=hero(world),id=++activity.serial,where=scene(world),x=Math.round(at.x),y=Math.round(at.y);
 const open=(px,py)=>where==='snow'?world.cave.run.layout.floor.has(px+','+py):land(px,py)&&!blocked(world.state,px,py)&&!world.state.tiles.has(px+','+py);
 const tiles=[];
 for(let dx=-4;dx<=4;dx++)for(let dy=-4;dy<=4;dy++){
  const d=Math.abs(dx)+Math.abs(dy);if(d<3||d>5||!open(x+dx,y+dy))continue;
  if(activity.piles.some(p=>p.scene===where&&p.x===x+dx&&p.y===y+dy))continue;
  tiles.push({x:x+dx,y:y+dy});
 }
 for(let attempt=0;attempt<8&&tiles.length;attempt++){
  const [tile]=tiles.splice(Math.floor(seeded(world.last,id+attempt)*tiles.length),1);
  // The server chooses a reachable tile before publishing a material find.
  const layout=where==='snow'?world.cave.run.layout:{floor:new Set()};
  if(where==='island')for(let px=x-7;px<=x+7;px++)for(let py=y-7;py<=y+7;py++)if(open(px,py)||px===x&&py===y)layout.floor.add(px+','+py);
  const path=caveRoute(at,tile,layout);if(!path.length||path.length>10)continue;
  const roll=seeded(world.last,id+13),kind=roll<.15?'chest':roll<.575?'wood':'stone';
  activity.piles.push({id,scene:where,...tile,kind,amount:2+Math.floor(seeded(world.last,id+37)*3),expires:activity.active+480,solved:[]});
  break;
 }
 activity.next=activity.active+180+Math.floor(seeded(world.last,id+73)*121);
}
const facts=world=>world.trailFinds??={active:0,next:180,serial:0,piles:[]};
const validWord=word=>typeof word==='string'&&Object.hasOwn(catalog.words,word);
function activePile(world,pileId){
 const current=facts(world);
 const pile=current.piles.find(p=>p.id===pileId&&p.scene===scene(world)&&p.expires>current.active);
 return pile&&distance(hero(world),pile)<=1.35&&world.defense.phase==='day'?pile:null;
}
export function beginTrailReview(world,{pileId,words}){
 if(!Number.isSafeInteger(pileId)||pileId<0||!Array.isArray(words)||words.length<1||words.length>3||!words.every(validWord)||new Set(words).size!==words.length)return 'invalid_command';
 if(!safe(world))return 'wrong_scene';
 const current=facts(world),pile=pileId?activePile(world,pileId):null;
 if(pileId&&!pile)return 'out_of_range';
 if(!pileId&&current.active<(current.nextReview??300))return 'cooldown';
 const outstanding=pile?.kind==='chest'?3-pile.solved.length:1;
 if(words.length!==outstanding||pile&&words.some(w=>pile.solved.includes(w)))return 'invalid_command';
 current.question={pileId,words,index:0,expires:current.active+90,scene:scene(world)};
 return null;
}
export function answerTrailReview(world,command){
 const {word,choice,pileId}=command;
 if(typeof word!=='string'||typeof choice!=='string'||!Object.hasOwn(catalog.words,word)||!Object.hasOwn(catalog.words,choice)||!Number.isSafeInteger(pileId)||pileId<0)return 'invalid_command';
 if(!safe(world))return 'wrong_scene';
 const state=world.state,activity=facts(world),question=activity.question;
 if(!question||question.pileId!==pileId||question.words[question.index]!==word||question.expires<=activity.active||question.scene!==scene(world))return 'invalid_command';
 if(choice!==word)return 'wrong_answer';
 if(!pileId){
  if(activity.active<(activity.nextReview??300))return 'cooldown';
  activity.nextReview=activity.active+300;
  const resource=world.defense.phase!=='day'?'heart':word==='apple'?'apple':word==='stone'?'stone':'wood';
  applyTrailReward(state,{resource,amount:resource==='heart'?1:resource==='apple'?2:4},maxHeroHp(state));
 }else{
  const pile=activePile(world,pileId);
  if(!pile)return 'out_of_range';
  if(pile.solved.includes(word))return 'invalid_command';
  pile.solved.push(word);
  if(pile.kind==='chest'&&pile.solved.length<3){question.index++;return null;}
  const rewards=pile.kind==='chest'?[{resource:'wood',amount:5},{resource:'stone',amount:5}]:[{resource:pile.kind,amount:pile.amount}];
  for(const reward of rewards)applyTrailReward(state,reward,maxHeroHp(state));
  activity.piles=activity.piles.filter(entry=>entry!==pile);
 }
 delete activity.question;
 if(world.cave?.snow)world.cave.run.hp=state.hp;
 return null;
}
