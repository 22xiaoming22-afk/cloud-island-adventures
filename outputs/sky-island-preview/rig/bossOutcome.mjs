import {islandURL} from './siteRuntime.mjs';
import {difficulties,rematch} from './encounters.mjs';
import {STORMHORN_BOSS} from './stormhornBoss.mjs';

export const bossOutcomeKind='stormhorn-guardian';
const materialNames=['wood','stone','crystal'];
const amount=value=>Number.isFinite(value)&&value>=0?value:0;
const boss=s=>s?.objects?.find(o=>o.kind===bossOutcomeKind);
const gems=s=>amount(s?.homestead?.inventory?.essence);

// Take this immediately before the game's existing hit/reward call. These
// helpers only describe the actual payout; neither can award or save anything.
export function captureBossReward(s,o){
 if(o?.kind!==bossOutcomeKind||o.raid||!(o.hp>0))return null;
 return {id:o.id,hp:o.hp,cleared:Array.isArray(s?.fieldGuide)&&s.fieldGuide.includes(o.kind),rematch:!!o.rematch,claimed:!!o.rewardClaimed,practice:!!(s?.creative||o.practiceOnly),materials:Object.fromEntries(materialNames.map(key=>[key,amount(s?.materials?.[key])])),gems:gems(s)};
}
export function bossVictoryOutcome(before,s,o){
 if(!before||o?.kind!==bossOutcomeKind||o.id!==before.id||!(before.hp>0)||!Number.isFinite(o.hp)||o.hp>0||o.raid)return null;
 const practice=before.practice||!!s?.creative||!!o.practiceOnly;
 const mode=practice?'practice':before.claimed?'already-cleared':before.cleared?(before.rematch?'rematch':'already-cleared'):'first-clear';
 const materials=Object.fromEntries(materialNames.map(key=>[key,practice?0:Math.max(0,amount(s?.materials?.[key])-before.materials[key])]));
 return {kind:bossOutcomeKind,id:o.id,name:STORMHORN_BOSS.name,mode,materials,gems:practice?0:Math.max(0,gems(s)-before.gems)};
}

export const bossChallengeLevels=Object.freeze(Object.entries(difficulties).map(([id,d])=>Object.freeze({id,name:d.name,hp:Math.ceil(STORMHORN_BOSS.hp*d.hp),hint:id==='gentle'?'More time to dodge.':id==='brave'?'A faster challenge.':'The usual challenge.'})));

// Dry-run the existing policy on isolated encounter/challenge records. Its
// exact day, cooldown and bounded spawn search stay authoritative. Tiles and
// artwork are read-only; no real actor, ledger, save slot or reward is touched.
export function bossRematchStatus(s,context={},difficulty='standard',isBlocked=()=>false){
 const o=boss(s),d={phase:context.phase||'day',day:context.day||1,paused:!!context.paused};
 if(!o)return {ready:false,code:'missing',text:'The Boss trail is not ready yet.'};
 if(context.outside===false)return {ready:false,code:'outside',text:'Go back to your island first.'};
 const probe={...s,hero:{...s.hero},objects:s.objects.map(actor=>({...actor,home:actor.home?{...actor.home}:actor.home})),challenges:{...s.challenges,lastDay:{...s.challenges?.lastDay}}};
 const text=rematch(probe,d,bossOutcomeKind,difficulty,isBlocked),next=boss(probe);
 if(o.hp<=0&&next?.hp>0)return {ready:true,code:'ready',text:s.creative?'Free Build practice. No rewards.':'One rematch each island day. Earn 2 spirit gems.',hp:next.maxHp};
 const code=d.paused?'paused':d.phase!=='day'?'day':o.hp>0?'alive':!s.creative&&s.challenges?.lastDay?.[bossOutcomeKind]===d.day?'cooldown':!difficulties[difficulty]?'difficulty':'space';
 const message=code==='paused'?'Close this card. Tap Resume first.':code==='day'?'Come back during the day.':code==='alive'?'The Boss is already waiting.':code==='cooldown'?'Rest first. Try again tomorrow on your island.':code==='difficulty'?'Choose a challenge level.':'Clear some space near the Boss trail first.';
 return {ready:false,code,text:message,detail:text};
}

const rewardIcons={wood:'🪵',stone:'🪨',crystal:'💎',gems:'✦'};
const rewardLabels={wood:'Wood',stone:'Stone',crystal:'Crystal',gems:'Spirit gems'};
export function bossRewardEntries(outcome){
 if(!outcome||outcome.mode==='practice')return [];
 return [...materialNames.map(key=>({id:key,amount:amount(outcome.materials?.[key])})),{id:'gems',amount:amount(outcome.gems)}].filter(entry=>entry.amount>0).map(entry=>({...entry,label:rewardLabels[entry.id],icon:rewardIcons[entry.id]}));
}

export function mountBossOutcome({getState,getContext=()=>({}),isBlocked=()=>false,requestPause=()=>null,releasePause=()=>{},performRematch=()=>'',travel=()=>{},notify=()=>{},canOpen=()=>true}){
 const link=document.createElement('link');link.rel='stylesheet';link.href=islandURL('/boss-outcome.css');document.head.append(link);
 const dialog=document.createElement('dialog');dialog.className='boss-outcome';dialog.setAttribute('aria-labelledby','boss-outcome-title');dialog.setAttribute('aria-describedby','boss-outcome-note');
 dialog.innerHTML='<header class="boss-outcome-header"><span class="boss-outcome-portrait" role="img" aria-label="Storm Bull"></span><div><small data-heading>BOSS CHALLENGE</small><h2 id="boss-outcome-title">Storm Bull</h2><p data-identity>Watch the glow. Dodge, then strike!</p></div><button type="button" data-close aria-label="Close Boss card">×</button></header><section class="boss-victory" data-victory hidden><strong data-clear></strong><p data-victory-note></p><div class="boss-rewards" data-rewards></div></section><section class="boss-challenge"><h3>Try the Boss again</h3><p>Pick a level. Watch the glow.</p><div class="boss-levels" role="group" aria-label="Boss challenge level"></div><p id="boss-outcome-note" class="boss-outcome-note" role="status"></p><div class="boss-outcome-actions"><button type="button" data-start>Play again</button><button type="button" data-back>Back to game</button></div></section>';
 document.body.append(dialog);
 const levels=dialog.querySelector('.boss-levels'),victory=dialog.querySelector('[data-victory]'),rewards=dialog.querySelector('[data-rewards]'),note=dialog.querySelector('#boss-outcome-note'),start=dialog.querySelector('[data-start]'),buttons=new Map();
 let difficulty='gentle',outcome=null,token=null,openedState=null,returnFocus=null,last='',status=null;
 const shown=new WeakSet();
 for(const level of bossChallengeLevels){
  const button=document.createElement('button');button.type='button';button.dataset.bossDifficulty=level.id;button.setAttribute('aria-pressed','false');
  const name=document.createElement('strong');name.textContent=level.name;const hint=document.createElement('small');hint.textContent=level.hint;button.append(name,hint);button.onclick=()=>{difficulty=level.id;last='';update();};levels.append(button);buttons.set(level.id,button);
 }
 function renderVictory(){
  victory.hidden=!outcome;dialog.dataset.mode=outcome?.mode||'challenge';dialog.querySelector('[data-heading]').textContent=outcome?'YOU DID IT!':'BOSS CHALLENGE';dialog.querySelector('h2').textContent=outcome?'You beat the Boss!':STORMHORN_BOSS.name;dialog.querySelector('[data-identity]').textContent=outcome?STORMHORN_BOSS.name:'Watch the glow. Dodge, then strike!';
  rewards.replaceChildren();if(!outcome)return;
  dialog.querySelector('[data-clear]').textContent=outcome.mode==='first-clear'?'Your first win!':outcome.mode==='practice'?'You did it!':outcome.mode==='rematch'?'You won again!':'Boss cleared!';
  const entries=bossRewardEntries(outcome);dialog.querySelector('[data-victory-note]').textContent=outcome.mode==='practice'?'Free Build practice. No rewards.':entries.length?'🎁 Your gifts are in your bag.':'You already have this gift.';
  for(const entry of entries){const chip=document.createElement('div');chip.className='boss-reward';chip.dataset.reward=entry.id;chip.setAttribute('aria-label',`+${entry.amount} ${entry.label.toLowerCase()}`);const icon=document.createElement('span');icon.className='boss-reward-icon';icon.setAttribute('aria-hidden','true');icon.textContent=entry.icon;const copy=document.createElement('span'),value=document.createElement('strong'),label=document.createElement('small');value.textContent='+'+entry.amount;label.textContent=entry.label;copy.append(value,label);chip.append(icon,copy);rewards.append(chip);}
 }
 function update(){
  if(!dialog.open)return;if(getState()!==openedState){close();return;}
  const s=getState(),context=getContext(),o=boss(s),key=JSON.stringify([difficulty,context.phase,context.day,context.paused,context.outside,s.creative,o?.id,o?.hp,o?.home,s.hero,s.challenges?.lastDay?.[bossOutcomeKind]]);
  if(last===key)return;last=key;status=bossRematchStatus(s,context,difficulty,isBlocked);note.textContent=status.text;note.dataset.status=status.code;start.disabled=!status.ready;start.textContent=s.creative?'Start practice':'Start rematch';for(const[id,button]of buttons)button.setAttribute('aria-pressed',String(id===difficulty));
 }
 function open(value=null){
  if(!canOpen())return false;outcome=value;renderVictory();last='';
  if(!dialog.open){openedState=getState();returnFocus=document.activeElement;token=requestPause('boss-outcome');dialog.showModal();}
  update();dialog.querySelector('[data-back]').focus();return true;
 }
 function release(){const activeToken=token,focus=returnFocus;token=null;openedState=null;outcome=null;status=null;last='';returnFocus=null;releasePause(activeToken);focus?.focus?.();}
 function close(){if(!dialog.open)return;release();dialog.close();}
 start.onclick=()=>{
  last='';update();if(!status?.ready)return;
  const result=performRematch(bossOutcomeKind,difficulty),o=boss(getState());
  if(o?.hp>0){close();if(result)notify(result);travel(o);}else{last='';update();if(result)note.textContent=result;}
 };
 dialog.querySelector('[data-close]').onclick=close;dialog.querySelector('[data-back]').onclick=close;dialog.addEventListener('cancel',event=>{event.preventDefault();close();});dialog.addEventListener('close',()=>{if(openedState)release();});
 return {dialog,update,close,isOpen:()=>dialog.open,openChallenge:()=>open(),showVictory(value){const o=boss(getState());if(!value||value.kind!==bossOutcomeKind||value.id!==o?.id||o.hp>0||shown.has(value))return false;const opened=open(value);if(opened)shown.add(value);return opened;}};
}
