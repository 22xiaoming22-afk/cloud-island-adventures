import {TRAIL_REVIEW_CATALOG as catalog} from './trailReviewCatalog.mjs';
import {homeChinese} from './homeChinese.mjs';
import {pickupReward} from './trailMaterialDrop.mjs';
import {REVIEW_TIMING as timing,normalizeTrailReview,normalizeTrailExposure,exposureCount,chooseTrailReview,pickupQuestions,recordTrailReview,applyTrailReward,newReviewInvitation,stepReviewInvitation} from './trailReview.mjs';

const fox='/assets/room/companions/cloud-fox-v2.png';
const chestIcon='/assets/room/decorations/cloud-coin-chest-v1.png';
const picture=(word,alt='')=>{const image=new Image();image.src=catalog.words[word].image;image.alt=alt;return image;};
const freshRound=()=>({asked:[],introduced:false});

export function recordings(notify){
 let audio=null,context=null,source=null,serial=0;
 const buffers=new Map();
 function prime(){try{context??=new AudioContext();if(context.state!=='running')void context.resume().catch(()=>{});}catch{}}
 function stop(){serial++;audio?.pause();audio=null;if(source){try{source.stop();}catch{}source=null;}}
 async function play(clip){
  stop();const id=serial;notify('');
  try{
   if(clip.end===undefined&&context?.state!=='running'){audio=new Audio(clip.url);await audio.play();return;}
   context??=new AudioContext();await context.resume();
   let buffer=buffers.get(clip.url);
   if(!buffer){const response=await fetch(clip.url);if(!response.ok)throw Error('audio');buffer=await context.decodeAudioData(await response.arrayBuffer());if(buffers.size>=8)buffers.delete(buffers.keys().next().value);buffers.set(clip.url,buffer);}
   if(id!==serial)return;
   source=context.createBufferSource();source.buffer=buffer;source.connect(context.destination);
   if(clip.end===undefined)source.start();else source.start(0,clip.start,clip.end-clip.start);
  }catch{if(id===serial)notify('Tap Listen to try the sound again.');}
 }
 return {play,stop,prime};
}

export function mountTrailReview({getWorld,getExposure,getContext,locate,prepare=()=>{},resume=()=>{},save=()=>true,claimCloud=null,badgeParent=()=>document.body,notify=()=>{},onPractice=()=>{},onMaterial=()=>{},maxHp,isPreview=false,previewDayInvites=false}){
 const badge=document.createElement('button');badge.type='button';badge.className='trail-review-friend';badge.hidden=true;
 badge.innerHTML='<span class="trail-review-spirit"></span><span class="trail-review-wood"></span><span>Cloud Fox</span>';
 const portrait=new Image();portrait.src=fox;portrait.alt='';badge.firstElementChild.append(portrait);
 badge.querySelector('.trail-review-wood').append(picture('wood'));
 badge.setAttribute('aria-label','Help Cloud Fox · picture practice');document.body.append(badge);
 const album=document.createElement('button');album.type='button';album.dataset.trailAlbum='';album.textContent='Word album';album.hidden=true;
 document.querySelector('#panel-adventure')?.append(album);
 const dialog=document.createElement('dialog');dialog.className='trail-review-dialog';dialog.setAttribute('aria-labelledby','trail-review-title');
 dialog.innerHTML='<div class="trail-review-page"><small>CLOUD FOX · LANTERN TRAIL</small><h2 id="trail-review-title"></h2><p data-instruction></p><button type="button" data-listen>🔊 Listen</button><div data-choices></div><div data-card hidden></div><p data-audio role="status"></p><p data-feedback role="status"></p><div class="trail-review-bottom"><button type="button" data-close><span aria-hidden="true" class="trail-review-action-icon">←</span>Back to island</button><button type="button" data-next hidden>Next</button></div></div>';
 document.body.append(dialog);
 const style=document.createElement('style');style.textContent=`
 .trail-review-friend[hidden],.trail-review-dialog [hidden]{display:none!important}
 .trail-review-friend{position:fixed;z-index:80;top:var(--review-y,max(16px,env(safe-area-inset-top)));left:var(--review-x,calc(100% - 140px));display:grid;justify-items:center;min-width:104px;min-height:74px;padding:5px 9px;background:#202627;color:#fff5dd;border:1px solid #dfc691;border-radius:15px;font:bold 14px var(--game-font),sans-serif;box-shadow:0 4px 18px #0007;transition:top .75s ease,left .75s ease;touch-action:manipulation}
 .trail-review-spirit img{width:60px;height:59px;object-fit:contain}.trail-review-wood{position:absolute;right:2px;top:23px}.trail-review-wood img{width:30px;height:28px;object-fit:contain}
 .trail-review-friend[data-stage=wave] .trail-review-spirit{animation:trail-wave .85s ease-in-out 3;transform-origin:center 80%}
 @keyframes trail-wave{50%{transform:rotate(-10deg) translateY(-4px)}}
 .trail-review-dialog{box-sizing:border-box;width:min(94vw,555px);max-height:90dvh;border:1px solid #cdb784;border-radius:20px;background:#202627;color:#fff5dd;padding:0;font:17px/1.45 var(--game-font),sans-serif}
 .trail-review-dialog::backdrop{background:#10161ab0}.trail-review-page{box-sizing:border-box;padding:20px;text-align:center}.trail-review-page h2{font-size:clamp(22px,5vw,28px);margin:.25em 0}.trail-review-page p{color:#eee5d5;margin:.5em 0}.trail-review-page small{color:#dfc691;letter-spacing:.09em}
 .trail-review-page button{touch-action:manipulation;min-height:46px;padding:6px 12px;color:inherit;background:#303f39;border:1px solid #ac9a6b;border-radius:10px;font:inherit;cursor:pointer}.trail-review-page button:disabled{cursor:default}
 .trail-review-page [data-choices],.trail-review-page [data-card].album{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px 0}.trail-review-page [data-choices][data-count="2"]{grid-template-columns:repeat(2,minmax(0,1fr));max-width:330px;margin-inline:auto}.trail-review-page [data-choices] button{padding:5px}
 .trail-review-page img{display:block;width:min(100%,104px);height:clamp(54px,14vw,97px);object-fit:contain;margin:auto}.trail-review-page [data-correct=true]{outline:3px solid #a8e2b7;background:#315844}.trail-review-page [data-picked=true]:not([data-correct=true]){outline:2px solid #dda876}.trail-review-page [data-card]{margin:.5em auto}.trail-review-page [data-card]:not(.album) img{height:55px}.trail-review-bottom{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
 .trail-review-bottom button{display:inline-flex;align-items:center;justify-content:center;gap:7px}.trail-review-bottom .trail-review-action-icon{width:24px;height:24px;flex:none;margin:0;object-fit:contain;font:bold 22px/24px system-ui;color:#dfc691}.trail-review-page [data-audio]:empty{display:none}
 @media (max-width:480px){.trail-review-bottom button{gap:5px;padding-inline:8px;font-size:15px}.trail-review-bottom .trail-review-action-icon{width:22px;height:22px;line-height:22px}}
 @media (max-height:500px){.trail-review-page{padding:12px}.trail-review-page img{height:57px}}
 @media (prefers-reduced-motion:reduce){.trail-review-friend,.trail-review-spirit{transition:none!important;animation:none!important}}
 `;document.head.append(style);
 const $=selector=>dialog.querySelector(selector),title=$('h2'),instruction=$('[data-instruction]'),choices=$('[data-choices]'),card=$('[data-card]'),
  listen=$('[data-listen]'),close=$('[data-close]'),next=$('[data-next]'),feedback=$('[data-feedback]');
 const voice=recordings(text=>{$('[data-audio]').textContent=text;});
 let stateOwner=null,exposureSource,state,trail,invitation=newReviewInvitation(),round=freshRound(),question=null,retried=false,result=null,busy=false,lastCandidate=null,lastStage='';
 let night=false,openVersion=0,pickup=null,claimPickup=null,pendingPlan=null,advanceTimer=null,earnedMaterial=null;
 function sync(){
  const world=getWorld();
  const incoming=getExposure();
  if(!trail||incoming!==exposureSource){exposureSource=incoming;trail=normalizeTrailExposure(incoming);lastCandidate=null;}
  if(world===stateOwner&&world.trailReview===state)return;
  stateOwner=world;state=world.trailReview=normalizeTrailReview(world.trailReview);
  invitation=newReviewInvitation();lastCandidate=null;
  round=freshRound();
 }
 function setBadge(stage){
  const parent=badgeParent();if(badge.parentElement!==parent)parent.append(badge);
  const visible=stage==='corner'||stage==='wave';
  badge.hidden=!visible;
  if(stage!==lastStage){badge.dataset.stage=stage;lastStage=stage;}
  if(stage!=='wave'){badge.style.removeProperty('--review-x');badge.style.removeProperty('--review-y');}
  else{
   const at=locate();
   badge.style.setProperty('--review-x',Math.round(Math.max(8,Math.min(innerWidth-122,at.x+54)))+'px');
   badge.style.setProperty('--review-y',Math.round(Math.max(12,Math.min(innerHeight-104,at.y-48)))+'px');
  }
 }
 function showWord(word){
  card.replaceChildren(picture(word,word));
  const label=document.createElement('strong');label.textContent=word;
  const meaning=document.createElement('span');meaning.textContent=homeChinese(!!claimCloud,getWorld().backpack?.slot||'1')&&catalog.words[word].zh?' · '+catalog.words[word].zh:'';
  card.append(label,meaning);card.hidden=false;
 }
 function pickupFeedback(en,zh){
  return homeChinese(!!claimCloud,getWorld().backpack?.slot||'1')?en+' · '+zh:en;
 }
 function playCurrent(){if(question)void voice.play((retried||result)?catalog.words[question.word].audio:question.audio);}
 function present(row,autoplay){
  question=row;retried=pickup?.retried===true;result=null;
  title.textContent=pickup?.kind==='chest'?'Treasure chest · '+((pickup.index||0)+1)+' / 3':pickup?'A little find':row.intro?'Meet a word':night?'A light for the night':'Listen and find';
  const chestIntro=pickup?.kind==='chest'&&row.intro;
  instruction.textContent=chestIntro?'Listen. Find this picture.':row.intro?'Listen. Take a guess!':'Listen. Pick the picture.';
  listen.hidden=false;choices.hidden=false;next.hidden=true;feedback.textContent='';$('[data-audio]').textContent='';card.hidden=true;
  card.classList.remove('album');card.replaceChildren();choices.replaceChildren();choices.dataset.count=String(row.choices.length);
  for(const [index,word] of row.choices.entries()){
   const button=document.createElement('button');button.type='button';button.dataset.word=word;
   button.setAttribute('aria-label','Picture '+(index+1));button.append(picture(word));button.onclick=()=>void answer(word);choices.append(button);
  }
  if(homeChinese(!!claimCloud,getWorld().backpack?.slot||'1'))instruction.textContent+=' · 聽一聽，選一張圖。';
  listen.focus();if(autoplay)playCurrent();
 }
 function offer(row,autoplay,pile=null,claim=null,plan=null){
  if(!row||dialog.open)return;
  const ctx=getContext();if(!ctx.active||!ctx.safe||!ctx.idle)return;
  delete next.dataset.retryWord;prepare();round=freshRound();pickup=pile;claimPickup=claim;night=ctx.night===true;if(!pickup)state.next=state.elapsed+timing.first;
  setBadge('hidden');invitation=newReviewInvitation();lastCandidate=null;openVersion++;
  dialog.showModal();
  if(pickup?.kind==='chest'&&!pickup.plan){
   pendingPlan=plan;question=null;title.textContent='Treasure chest';
   instruction.textContent='Want a challenge? Find 3 pictures to open it.';
   listen.hidden=true;choices.hidden=true;card.hidden=true;$('[data-audio]').textContent='';feedback.textContent='';
   const icon=new Image();icon.src=chestIcon;icon.alt='';icon.className='trail-review-action-icon';
   delete next.dataset.actionIcon;next.replaceChildren(icon,'Open chest');next.hidden=false;next.focus();
  }else present(row,autoplay);
  return true;
 }
 function showNextAction(hasNext){
  next.textContent=hasNext?'Next word':'Done';
  next.dataset.actionIcon=hasNext?'next':'done';next.hidden=false;
 }
 function advancePickup(){
  clearTimeout(advanceTimer);
  const row=pickup.kind==='chest'?pickup.plan[pickup.index]:null;
  if(row)present(row,true);else end();
 }
 function end(){
  if(busy)return;
  if(pickup&&pickup.kind!=='chest'&&!pickup.retried&&!result?.done)delete pickup.plan;
  clearTimeout(advanceTimer);voice.stop();openVersion++;question=null;result=null;retried=false;pickup=null;claimPickup=null;pendingPlan=null;round=freshRound();
  if(dialog.open)dialog.close();resume();
  if(earnedMaterial){const word=earnedMaterial;earnedMaterial=null;onMaterial(word);}
 }
 async function answer(word){
  if(!question||result?.done||busy)return;
  const world=getWorld(),stamp=openVersion,row=question,prior=structuredClone(state),oldHp=world.hp,materials={...world.materials},wasRetried=retried;
  result=recordTrailReview(state,row,word,{retried,night,pickup:!!pickup});if(!result)return;
  if(!result.done){retried=true;if(pickup)pickup.retried=true;}
  for(const option of choices.children){option.dataset.picked=String(option.dataset.word===word);option.dataset.correct=String(result.correct&&option.dataset.word===row.word);}
  if(result.correct&&(!pickup||pickup.kind==='chest'))showWord(row.word);
  if(!result.done)void voice.play(row.audio);else playCurrent();
  if(!result.done){if(!row.intro&&!wasRetried)onPractice(row.word,'miss');feedback.textContent='Listen again and try another picture.';return;}
  busy=true;for(const option of choices.children)option.disabled=true;close.disabled=true;
  const materialPickup=pickup&&pickup.kind!=='chest';
  if(materialPickup)feedback.textContent=pickupFeedback('Got it! Saving…','答對了！儲存中…');
  const finishedChest=pickup?.kind==='chest'&&pickup.index===pickup.plan.length-1;
  const rewards=pickup?.kind==='chest'?(finishedChest?[{resource:'wood',amount:5},{resource:'stone',amount:5}]:[]):pickup?[pickupReward(pickup,retried)]:result.reward?[result.reward]:[];
  let credits=claimCloud?'':rewards.map(reward=>{
   const amount=applyTrailReward(world,reward,maxHp(world));
   const name=reward.resource==='apple'?(amount===1?'apple':'apples'):reward.resource;
   return amount>0?'+'+amount+' '+name:null;
  }).filter(Boolean).join(' · ');
  let saved=false;try{if(claimCloud){const receipt=await claimCloud({word:row.word,choice:word,pileId:pickup?.id||0,plan:pickup?.plan?.map(q=>q.word)||[row.word],reward:!row.intro});saved=receipt.ok;credits=receipt.credit||'';if(saved)await save();}else saved=await save();}catch{}
  busy=false;close.disabled=false;
  if(stamp!==openVersion||world!==getWorld())return;
  if(saved===false){
   state=world.trailReview=prior;world.hp=oldHp;world.materials=materials;retried=wasRetried;result=null;
   if(materialPickup){
    feedback.textContent=pickupFeedback('Correct! The pickup could not be confirmed.','答對了！暫時無法確認領取結果。');
    next.textContent=pickupFeedback('Retry pickup','重試領取');next.hidden=false;
    next.dataset.retryWord=word;return;
   }
   for(const option of choices.children)option.disabled=false;
   feedback.textContent='Not saved yet. Tap the picture again.';return;
  }
  round.asked.push(row.word);if(row.intro)round.introduced=true;
  onPractice(row.word,row.intro?'heard':'right');
  if(credits&&(pickup?.kind==='wood'||pickup?.kind==='stone'))earnedMaterial=pickup.kind;
  feedback.textContent=credits?'Nice work! '+credits:row.intro?'Now you know this word!':'Nice work!';
  if(credits)notify(credits);
  if(pickup){
   const finished=pickup.kind!=='chest'||finishedChest;
   if(finished)claimPickup?.();
   if(pickup.kind==='chest'){
    pickup.index++;pickup.retried=false;
    showNextAction(!finished);
   }
   advanceTimer=setTimeout(()=>{
    if(stamp===openVersion)advancePickup();
   },finished?1450:1100);
   return;
  }
  showNextAction(round.asked.length<3&&chooseTrailReview(state,trail,round));
  album.hidden=false;
 }
 listen.onclick=playCurrent;close.onclick=end;dialog.oncancel=event=>{event.preventDefault();end();};
 next.onclick=()=>{
  if(next.dataset.retryWord&&!busy){
   const word=next.dataset.retryWord;delete next.dataset.retryWord;next.hidden=true;void answer(word);return;
  }
  if(pendingPlan&&pickup){pickup.plan=pendingPlan;pickup.index=0;pendingPlan=null;present(pickup.plan[0],true);return;}
  if(!result?.done||busy)return;
  if(pickup){advancePickup();return;}
  const row=round.asked.length<3?chooseTrailReview(state,trail,round):null;if(row)present(row,true);else end();
 };
 album.onclick=()=>{
  if(dialog.open)return;
  const ctx=getContext();if(!ctx.active||!ctx.safe||!ctx.idle)return;
  prepare();setBadge('hidden');question=null;dialog.showModal();title.textContent='Word album';
  const apples=getWorld().materials.apple||0;
  instruction.textContent=apples?'Your apples: '+apples:'Tap a picture to hear its word.';
  feedback.textContent='';$('[data-audio]').textContent='';listen.hidden=true;choices.hidden=true;next.hidden=true;
  card.hidden=false;card.classList.add('album');card.replaceChildren();
  for(const word of Object.keys(catalog.words).filter(w=>exposureCount(state,trail,w)>0)){
   const button=document.createElement('button');button.type='button';button.append(picture(word,word),document.createTextNode(word));
   button.onclick=()=>void voice.play(catalog.words[word].audio);card.append(button);
  }
 };
 badge.onclick=()=>offer(lastCandidate,true);
 return {
  blocking:()=>dialog.open,
  primePickup:voice.prime,
  pickupReady(kind,pile){sync();return !!(pile?.plan??pickupQuestions(state,trail,kind,pile?.solved)).length;},
  openPickup(pile,claim){
   sync();const plan=pile.plan??pickupQuestions(state,trail,pile.kind,pile.solved);
   if(!plan.length)return false;
   if(!offer(plan[pile.index||0],true,pile,claim,plan))return false;
   if(pile.kind!=='chest')pile.plan=plan;
   return true;
  },
  update(dt,context){
   if(dialog.open)return;
   sync();if(context.counting)state.elapsed=Math.min(1e9,state.elapsed+Math.min(dt,.1));
   const due=(context.night||previewDayInvites)&&state.elapsed>=state.next;
   if(due&&!lastCandidate&&context.active)lastCandidate=chooseTrailReview(state,trail);
   album.hidden=!Object.keys(trail.words).length&&!Object.values(state.rows).some(row=>row.seen>0);
   invitation=stepReviewInvitation(invitation,dt,{...context,safe:context.safe&&!context.approachingPile,due:due&&!!lastCandidate});
   if(invitation.stage==='start'){offer(lastCandidate,false);return;}
   setBadge(invitation.stage);
  },
  previewDue(){if(!isPreview||dialog.open)return;sync();state.elapsed=state.next;},
  previewWave(){if(!isPreview||!invitation.offered)return;invitation.waiting=timing.wave;},
  previewIdle(){if(!isPreview||!invitation.offered)return;invitation.waiting=timing.invite;},
 };
}
