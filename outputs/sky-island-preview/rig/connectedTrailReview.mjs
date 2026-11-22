import {mountTrailReview} from './trailReviewUI.mjs';
import {mountTrailMaterialDrop} from './trailMaterialDrop.mjs';
import {normalizeTrailExposure,normalizeTrailReview} from './trailReview.mjs';
import {maxHeroHp} from './speakingHealth.mjs';
import {DEVICE_OWNER_KEY} from './parentDevicePolicy.mjs';
const object=value=>value&&typeof value==='object'?value:{};
const load=key=>{try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{/* Browser-local practice can continue. */}};
export function mountConnectedTrail({canvas,view,go,send,notify,locate,pause,resume,ready,moving}){
 let account='',exposure=normalizeTrailExposure(null),source='',nextRead=0,reviewWorld={hero:{x:0,y:0},materials:{},hp:0},pickers=new Map();
 const scope=()=>{try{const id=localStorage.getItem(DEVICE_OWNER_KEY);return /^[0-9a-f-]{36}$/i.test(id||'')?'online:'+id+':1':'';}catch{return '';}};
 const reviewKey=()=> 'skysprig.trail.review.v1:'+account;
 function prepare(){
  const id=scope(),v=view();
  if(id!==account){
   account=id;source='';nextRead=0;reviewWorld.trailReview=normalizeTrailReview(load(reviewKey()));
  }
  if(!v)return;
  reviewWorld.hero=v.cave?.snow?v.cave.run.hero:v.state.hero;
  reviewWorld.hp=v.state.hp;reviewWorld.materials=v.state.materials;
  if(performance.now()<nextRead)return;nextRead=performance.now()+500;
  const known=load('skysprig.online-trail.v1:'+account),studied=load('skysprig.lantern-review.preview.v1:'+account);
  const token=JSON.stringify([known,studied]);
  if(token!==source){
   source=token;exposure=normalizeTrailExposure(known);
   if(Array.isArray(studied))for(const word of studied){
    const one=normalizeTrailExposure({words:{[word]:1}});
    if(one.words[word]&&!exposure.words[word])exposure.words[word]=1;
   }
  }
 }
 const where=()=>view()?.cave?.snow?(view().cave.hall?'hall':'snow'):'island';
 function context(){
  const v=view(),onSnow=v?.cave?.snow&&!v.cave.hall;
  const active=!!(v&&account&&ready()&&!v.flight?.active&&(!v.cave||onSnow)&&!v.defense.paused);
  const enemies=onSnow?v.cave.run.enemies:v?.state.objects.filter(o=>o.type==='slime')??[];
  const safe=active&&!enemies.some(o=>o.hp>0&&Math.hypot(o.x-reviewWorld.hero.x,o.y-reviewWorld.hero.y)<4);
  return {active,safe,idle:!moving(),counting:active,night:v?.defense.phase!=='day'};
 }
 const review=mountTrailReview({getWorld:()=>reviewWorld,getExposure:()=>exposure,getContext:context,maxHp:()=>maxHeroHp(view().state),locate,notify,
  prepare:pause,resume,badgeParent:()=>where()==='snow'?document.querySelector('.snow-island')??document.body:document.body,save:()=>{if(account===scope())write(reviewKey(),reviewWorld.trailReview);},
  claimCloud:async ({word,choice,pileId,plan,reward})=>{
   if(!account||scope()!==account||!context().safe)return {ok:false};
   if(!pileId&&(!reward||(view().trailFinds?.active??0)<(view().trailFinds?.nextReview??300)))return {ok:true};
   const question=view().trailFinds?.question;
   if(question?.pileId!==pileId||question.words[question.index]!==word){
    if(!await send({kind:'trail_begin',words:plan.slice(plan.indexOf(word)),pileId}))return {ok:false};
   }
   const before={hp:reviewWorld.hp,...reviewWorld.materials};
   if(!await send({kind:'trail_answer',word,choice,pileId}))return {ok:false};
   const after={hp:view().state.hp,...view().state.materials};
   return {ok:true,credit:['hp','wood','stone','apple'].map(k=>{const n=(after[k]??0)-(before[k]??0);return n>0?'+'+n+' '+(k==='hp'?'heart':k):'';}).filter(Boolean).join(' · ')};
  }
 });
 function picker(scene,element){
  if(!pickers.has(scene))pickers.set(scene,mountTrailMaterialDrop({canvas:element,container:scene==='snow'?element.closest('.snow-island')??document.body:document.body,getWorld:()=>reviewWorld,context,
   connectedPiles:()=>where()===scene?(view()?.trailFinds?.piles??[]).filter(p=>p.scene===scene):[],
   walk:pile=>go(scene,pile),eligible:review.pickupReady,quiz:review.openPickup,prime:review.primePickup,notify}));
  return pickers.get(scene);
 }
 return {
  update(dt){
   prepare();const ctx=context();
   for(const [scene,piles] of pickers)piles.update(dt,scene===where()?ctx:{...ctx,active:false,safe:false,idle:false});
   review.update(dt,{...ctx,approachingPile:[...pickers.values()].some(piles=>piles.approaching())});
  },
  actors(ctx,point,zoom,scene='island',element=canvas){return picker(scene,element).actors(ctx,point,zoom);},
  blocking:review.blocking,
 };
}
