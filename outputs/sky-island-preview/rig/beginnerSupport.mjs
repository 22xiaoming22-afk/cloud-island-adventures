import {islandURL} from './siteRuntime.mjs';
import {playHintNarration,stopHintNarration,prepareHintNarration} from './hintNarration.mjs';
import {isSpeakingLevel,legacySpeakingLevel,speakingGrade} from './speakingLevels.mjs';

// One optional, per-island-save preference. No answers, rewards or player
// inventory are changed by enabling, disabling or replaying this tutorial.
export const beginnerSpeechOptions=state=>{const level=isSpeakingLevel(state?.speakingLevel)?state.speakingLevel:state?.caveAdventure?legacySpeakingLevel(state.caveAdventure.grade):null;return {...(level?{level:String(level),grade:String(speakingGrade(level))}:{}),...(state?.beginnerSupport===true?{beginner:'1'}:{})};};
export function beginnerSpeechURL(url,state){const target=url instanceof URL?url:new URL(url);for(const[key,value]of Object.entries(beginnerSpeechOptions(state)))target.searchParams.set(key,value);return target;}
const fox='/assets/room/companions/cloud-fox-v2.png';
const steps=[
 {title:'Tap to walk',caption:'Tap the glowing spot.',kind:'walk'},
 {title:'Help a friend',caption:'Look. Listen. Then talk.',kind:'talk'},
 {title:'Fight and jump',caption:'Try both buttons.',kind:'fight'},
];
export function mountBeginnerSupport({getState,save,onOpen=()=>{},onClose=()=>{}}){
 const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href=islandURL('/beginner-support.css');document.head.append(sheet);
 const settings=document.createElement('section');settings.className='beginner-settings';settings.setAttribute('aria-label','零基礎輔助');
 settings.innerHTML='<div class="beginner-setting-title"><span aria-hidden="true">🌱</span><div><small>FOR PARENTS</small><h3>零基礎輔助</h3></div><button type="button" role="switch" aria-checked="false" aria-label="零基礎輔助"><i></i></button></div><p>給還不會讀英文的孩子：看圖、先聽示範，再試著說。</p><div class="beginner-benefits"><span>👀 圖像線索</span><span>🔊 回答示範</span><span>🐾 操作教學</span></div><small>只開啟圖片、示範及操作教學，不改動共用口說難度、裝備、獎勵或進度。仍須說出符合題意的答案，不會自動過關。</small><p class="beginner-setting-status" role="status"></p><button type="button" data-demo>預覽操作教學</button>';
 document.querySelector('#panel-settings').prepend(settings);
 const toggle=settings.querySelector('[role=switch]'),status=settings.querySelector('[role=status]');
 const launcher=document.createElement('button');launcher.className='beginner-open';launcher.type='button';launcher.innerHTML='<span aria-hidden="true">👀</span> Help';launcher.setAttribute('aria-label','Show the picture guide');launcher.hidden=true;document.body.append(launcher);
 const dialog=document.createElement('dialog');dialog.className='beginner-guide';dialog.setAttribute('aria-label','Picture guide');dialog.innerHTML='<article><header><div><small>LET US TRY</small><h2></h2></div><button type="button" data-close aria-label="Close picture guide">×</button></header><ol aria-label="Guide steps"></ol><div class="beginner-demo"></div><p class="beginner-demo-caption" role="status"></p><footer><button type="button" data-back aria-label="Previous step">←</button><small>Demo · Microphone off</small><button type="button" data-next aria-label="Next step">→</button></footer></article>';document.body.append(dialog);
 const stage=dialog.querySelector('.beginner-demo'),caption=dialog.querySelector('.beginner-demo-caption'),next=dialog.querySelector('[data-next]');
 let step=0,pausedButtons=[],returnFocus=null,seenState=null,seenEnabled=null;
 const progress=dialog.querySelector('ol');for(const [index,item]of steps.entries()){const li=document.createElement('li');li.textContent=['🐾','💬','⚔'][index];li.setAttribute('aria-label',item.title);progress.append(li);}
 function paint(){
  stopHintNarration();const item=steps[step];dialog.querySelector('h2').textContent=item.title;caption.textContent=item.caption;
  [...progress.children].forEach((li,index)=>li.setAttribute('aria-current',index===step?'step':'false'));
  dialog.querySelector('[data-back]').disabled=step===0;next.disabled=true;next.textContent=step===2?'✓':'→';next.setAttribute('aria-label',step===2?'Finish picture guide':'Next step');
  if(item.kind==='walk'){
   stage.innerHTML=`<div class="beginner-meadow"><div class="beginner-trail" aria-hidden="true">· · · · ·</div><img class="beginner-walker" src="${fox}" alt="Cloud Fox"><button type="button" class="beginner-walk-goal" aria-label="Tap here to walk">📍</button><span class="beginner-tap" aria-hidden="true">☝</span></div>`;
   stage.querySelector('button').onclick=()=>{stage.querySelector('.beginner-meadow').classList.add('walked');caption.textContent='Tap a spot. Walk there!';next.disabled=false;};
  }else if(item.kind==='talk'){
   caption.textContent='Tap your friend.';
   stage.innerHTML=`<div class="beginner-friend-scene"><button type="button" class="beginner-giver" data-giver aria-label="Tap the friend with a golden task sign"><img src="${fox}" alt="Cloud Fox needs a drink"><span aria-hidden="true">!</span></button><div class="beginner-need" aria-label="An empty cup needs water">🥤<span>💧</span></div></div><div class="beginner-listen-line" hidden><span class="beginner-water" role="img" aria-label="Water">💧</span><div><small>You can say</small><strong>Water.</strong></div><button type="button" data-example aria-label="Hear the water example">🔊</button></div>`;
   stage.querySelector('[data-giver]').onclick=()=>{stage.querySelector('.beginner-listen-line').hidden=false;caption.textContent='Tap the speaker. Listen first.';};
   stage.querySelector('[data-example]').onclick=()=>{caption.textContent='Listen. Then try: Water.';void playHintNarration('Water.',state=>{if(dialog.open&&step===1)stage.dataset.audioState=state;});next.disabled=false;};
  }else{
   stage.innerHTML=`<div class="beginner-meadow beginner-battle"><img class="beginner-jumper" src="${fox}" alt="Cloud Fox"><span class="beginner-demo-monster" role="img" aria-label="Practice monster">👾</span></div><div class="beginner-practice-buttons"><button type="button" data-hit>⚔ Attack <kbd>Space</kbd></button><button type="button" data-hop>↥ Jump <kbd>J</kbd></button></div>`;
   let hit=false,hop=false;const show=kind=>{stage.dataset.action=kind;if(kind==='hit')hit=true;else hop=true;next.disabled=!(hit&&hop);caption.textContent=hit&&hop?'Ready! Let us play.':kind==='hit'?'Tap the sword.':'Tap the jump button.';};
   stage.querySelector('[data-hit]').onclick=()=>show('hit');stage.querySelector('[data-hop]').onclick=()=>show('hop');
  }
 }
 function open(){
  if(dialog.open)return;returnFocus=document.activeElement;pausedButtons=[];
  // Keep a monster from hitting the child while this guide covers a map.
  for(const button of document.querySelectorAll('.cave-overlay:not([hidden]) button,.realm-overlay:not([hidden]) button,.snow-island:not([hidden]) button'))if(button.textContent.trim()==='Pause'){button.click();pausedButtons.push(button);}
  onOpen();step=0;dialog.showModal();paint();dialog.querySelector('[data-close]').focus();
 }
 function close(){if(!dialog.open)return;stopHintNarration();dialog.close();for(const button of pausedButtons)if(button.isConnected&&button.textContent.trim()==='Resume'&&!button.closest('[hidden]'))button.click();pausedButtons=[];onClose();returnFocus?.focus?.();returnFocus=null;}
 toggle.onclick=async()=>{if(toggle.disabled)return;toggle.disabled=true;const state=getState(),previous=state.beginnerSupport===true;state.beginnerSupport=!previous;try{if(await save()===false){state.beginnerSupport=previous;status.textContent='目前無法儲存設定，原本進度未更動。';return;}update();if(state.beginnerSupport)open();}finally{toggle.disabled=false;}};
 settings.querySelector('[data-demo]').onclick=open;launcher.onclick=open;dialog.querySelector('[data-close]').onclick=close;
 dialog.querySelector('[data-back]').onclick=()=>{step--;paint();};next.onclick=()=>{if(next.disabled)return;if(step===2){close();return;}step++;paint();};
 dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
 function update(){const state=getState(),enabled=state.beginnerSupport===true;if(state===seenState&&enabled===seenEnabled)return;seenState=state;seenEnabled=enabled;toggle.setAttribute('aria-checked',String(enabled));launcher.hidden=!enabled;document.body.dataset.beginnerSupport=String(enabled);status.textContent=enabled?'已開啟 · 隨時可關閉，進度不變。':'目前關閉 · 維持原本玩法。';if(enabled)void prepareHintNarration();}
 const timer=setInterval(update,500);window.addEventListener('pagehide',()=>{clearInterval(timer);stopHintNarration();});update();return{update,isOpen:()=>dialog.open,close};
}
