import {newCheckpoint,stepCheckpoint} from './speakingCheckpoint.mjs';
import {activeSpeakingExploration,speakingSafeWindow} from './speakingCadence.mjs';
import {invitationFriend,invitationRequest} from './speakingInvitationUI.mjs';
import {gameUrls,localVoiceAllowed} from './siteRuntime.mjs';

// Presentation availability only, never permission to create a voice session.
// /island HTML carries parentAccess even when no voice-mode flag is present.
export function checkpointVoiceAvailable({document=globalThis.document,location=globalThis.location}={}){
 try{
  const data=document?.documentElement?.dataset;
  if(!data||!location||data.voiceMode==='disabled'||data.networkMode==='same-origin'||data.parentAccess==='required')return false;
  const urls=gameUrls(location,data.networkMode);
  return urls.legacy&&localVoiceAllowed({url:urls.appOrigin+'/api/realtime',origin:urls.appOrigin});
 }catch{return false;}
}

export function mountSpeakingCheckpoint({getState,getContext,start,prepare=()=>{},getTotal=()=>getState().defeated,preview=false,getVoiceAvailable=checkpointVoiceAvailable,getSpeakingAllowed=()=>true}){
 const world=()=>getState(),key=()=>String(world().backpack?.slot||''),valid=()=>['1','2','3','test'].includes(key());
 const readAvailability=()=>{try{return getSpeakingAllowed()&&getVoiceAvailable()===true;}catch{return false;}};
 let session=key(),state=newCheckpoint(session,getTotal()),open=false,chosen=null,enabled=true,available=readAvailability(),renderedAvailability=null;
 const storageKey=()=>`cloudhaven-speaking-check-v1:${key()}`;
 function read(){try{return !valid()||localStorage.getItem(storageKey())!=='off';}catch{return true;}}
 enabled=read();
 const settings=document.createElement('section');settings.className='beginner-settings speaking-check-settings';
 settings.innerHTML='<h3>口說關卡 / Speaking check</h3><label><input type="checkbox"> 每 5 分鐘或打倒 10 隻怪，完成一題口說再繼續</label><p>戰鬥、飛行及副本中會延後到安全時刻。可在這裡關閉。</p><p data-speaking-availability role="status"></p>';
 const toggle=settings.querySelector('input');toggle.checked=enabled;document.querySelector('#panel-settings')?.append(settings);
 const availabilityNotice=settings.querySelector('[data-speaking-availability]');
 const overlay=document.createElement('section');overlay.className='speaking-checkpoint';overlay.hidden=true;overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','speaking-check-title');
 overlay.innerHTML='<div><small>YOUR ADVENTURE IS PAUSED</small><h2 id="speaking-check-title">Help your friend</h2><img alt="" width="144" height="144"><p data-story></p><button data-talk>Talk to your friend</button><p data-status role="status">One question. Then back to your island.</p><details><summary>For grown-ups / 家長</summary><p>麥克風無法使用時，可關閉口說關卡。這不會算答對，也不會發獎勵。</p><button data-disable>Turn off speaking checks / 關閉口說關卡</button></details></div>';
 document.body.append(overlay);
 const style=document.createElement('style');style.textContent='.speaking-checkpoint[hidden]{display:none}.speaking-checkpoint{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:22px;background:#101519d9;backdrop-filter:blur(6px)}.speaking-checkpoint>div{box-sizing:border-box;width:min(540px,100%);max-height:90svh;overflow:auto;padding:28px;border:1px solid #bca675;border-radius:24px;background:#232529;color:#f5eee0;text-align:center;font:18px/1.6 var(--game-font),sans-serif;box-shadow:0 24px 90px #0008}.speaking-checkpoint h2{font-size:32px;color:#f5eee0;margin:8px 0}.speaking-checkpoint small{font-size:12px;letter-spacing:2px;color:#dfc88e}.speaking-checkpoint img{object-fit:contain}.speaking-checkpoint button{min-height:54px;padding:12px 20px;font:700 19px var(--game-font),sans-serif;background:#d8c08a;color:#1b2420;border:1px solid #e6d3a5;border-radius:14px;cursor:pointer}.speaking-checkpoint details{margin-top:22px;border-top:1px solid #bca67555;padding-top:14px;font-size:15px;text-align:left}.speaking-checkpoint details button{font-size:16px}.speaking-check-settings label{font-size:17px;line-height:1.6}.speaking-check-settings input{width:22px;height:22px;vertical-align:middle;margin-right:8px}';document.head.append(style);
 style.textContent+='.speaking-checkpoint p{font-size:19px;line-height:1.6;color:#f5eee0}.speaking-checkpoint [data-status],.speaking-checkpoint details p{font-size:16px;color:#d2cec4}.speaking-checkpoint small{font-size:14px}.speaking-checkpoint summary{min-height:44px;display:list-item;align-content:center}';
 let previousFocus=null;
 function reset(){state=newCheckpoint(key(),getTotal());const wasOpen=open;open=false;chosen=null;overlay.hidden=true;if(wasOpen&&previousFocus?.isConnected)previousFocus.focus();previousFocus=null;}
 function syncAvailability(){
  settings.hidden=!getSpeakingAllowed();
  const next=readAvailability();
  if(next!==available){available=next;reset();}
  if(renderedAvailability!==available){
   renderedAvailability=available;toggle.disabled=!available;
   availabilityNotice.hidden=available&&!preview;
   availabilityNotice.textContent=preview?'Preview only. No microphone, answers, or saved progress.':available?'':'線上口說尚未開放；必答關卡暫停，不會阻擋遊戲。原本設定已保留，不會算答對或發獎勵。 / Speaking checks are unavailable in this preview.';
   overlay.querySelector('[data-talk]').disabled=preview||!available;
  }
  return available;
 }
 function change(value){if(!syncAvailability()){toggle.checked=enabled;return;}enabled=value;toggle.checked=value;if(!preview&&valid())try{localStorage.setItem(storageKey(),value?'on':'off');}catch{/* session setting still works */}reset();}
 toggle.onchange=()=>change(toggle.checked);
 overlay.querySelector('[data-disable]').onclick=()=>{if(preview){reset();return;}if(syncAvailability()&&window.confirm('For grown-ups: turn off required speaking checks for this save? 家長確認：關閉這個存檔的口說關卡？'))change(false);};
 if(preview)overlay.querySelector('[data-disable]').textContent='Close preview · No changes';
 overlay.querySelector('[data-talk]').onclick=()=>{
  if(preview||!syncAvailability()||!open||!chosen||chosen.key!==key())return;
  const ok=start(chosen);overlay.querySelector('[data-status]').textContent=ok===false?'Please allow the speaking window, then try again.':'Answer in the speaking window. If you closed it, tap Talk again.';
 };
 overlay.addEventListener('keydown',event=>{
  if(!open||event.key!=='Tab')return;
  const controls=[...overlay.querySelectorAll('button,summary')].filter(el=>!el.disabled&&el.getClientRects().length);
  const first=controls[0],last=controls.at(-1);
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
 });
 function show(){
  if(!getSpeakingAllowed()||!preview&&!syncAvailability())return false;
  const friend=invitationFriend(world()),request=invitationRequest(world(),friend?.id);if(!friend||!request)return false;
  chosen={key:key(),id:request.id,friend:friend.id};prepare();previousFocus=document.activeElement;open=true;overlay.hidden=false;
  overlay.querySelector('[data-status]').textContent=preview?'Preview only. No microphone, answers, or saved progress.':'One question. Then back to your island.';
  overlay.querySelector('img').src=friend.image;overlay.querySelector('img').alt=friend.name;overlay.querySelector('[data-story]').textContent=request.opening;
  overlay.querySelector('[data-talk]').textContent=`Talk to ${friend.name}`;overlay.querySelector('[data-talk]').focus();return true;
 }
 syncAvailability();
 return{blocking:()=>{syncAvailability();return open;},reset,
 // Explicit QA only: a manual visual overlay cannot start or complete speech.
 previewDue:()=>preview?show():false,
 update(dt){
  if(key()!==session){session=key();enabled=read();toggle.checked=enabled;reset();}
  if(!syncAvailability()&&!preview)return;
  if(preview)return;
  if(!enabled||!valid()){if(open)reset();return;}
  if(open)return;
  const context=getContext();state=stepCheckpoint(state,dt,{key:key(),total:getTotal(),active:activeSpeakingExploration(context),eligible:!context.creative});
  if(!state.pending||!speakingSafeWindow(context))return;
  show();
 },
 complete(){if(preview||!syncAvailability()||!open||!chosen||chosen.key!==key())return false;const a=world().buddyRequests?.active;if(a?.id!==chosen.id||a?.friend!==chosen.friend||a?.phase!=='work')return false;reset();return true;},
 inspect:()=>({...state,enabled,open,available}),
 };
}
