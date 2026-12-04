import {SPEAKING_LEVELS,speakingLevelLabel,normalizeSpeakingLevel,speakingGrade} from './speakingLevels.mjs';
import {requestSpeakingLevel} from './shopSync.mjs';
export function mountSpeakingLevel({getState,save,preview=false,getSpeakingAllowed=()=>true}){
 const panel=document.createElement('section');panel.className='beginner-settings';panel.innerHTML='<small>FOR PARENTS · BOTH WORLDS</small><h3>口說難度</h3><p>Sky Palace ＋ Cloudhaven 共用，同一個 Slot 設定一次。</p><label for="island-speaking-level">Level 1–10 </label><select id="island-speaking-level"></select><p data-detail></p><p role="status"></p><small>遊戲難度，不是美國年級。不因答對自動升級。零基礎開關只調整提示。</small>';
 const select=panel.querySelector('select'),detail=panel.querySelector('[data-detail]'),status=panel.querySelector('[role=status]');
 for(const item of SPEAKING_LEVELS){const option=document.createElement('option');option.value=String(item.level);option.textContent=`Level ${speakingLevelLabel(item.level)} · ${item.label}`;select.append(option);}
 document.querySelector('#panel-settings').prepend(panel);
 // Keep legacy selectors in the DOM for their captured controller references,
 // but remove the conflicting grade choices from the parent/child interface.
 const legacy=[...document.querySelectorAll('aside select')].filter(el=>el!==select&&[...el.options].some(option=>/^Grade [123]$/.test(option.textContent)));
 for(const el of legacy){el.disabled=true;el.hidden=true;el.closest('label')?.setAttribute('hidden','');el.closest('details')?.setAttribute('hidden','');}
 document.querySelector('.parent-story-levels')?.setAttribute('hidden','');
 let busy=false,last='';
 function update(){panel.hidden=!getSpeakingAllowed();const state=getState(),level=normalizeSpeakingLevel(state.speakingLevel),key=`${state.backpack?.slot}:${level}`;if(key===last||busy)return;last=key;select.value=String(level);detail.textContent=SPEAKING_LEVELS.find(item=>item.level===level).detail;if(state.caveAdventure)state.caveAdventure.grade=speakingGrade(level);for(const el of legacy)el.value=String(speakingGrade(level));}
 select.onchange=async()=>{if(!getSpeakingAllowed())return;const state=getState(),level=normalizeSpeakingLevel(Number(select.value)),slot=state.backpack?.slot;busy=true;select.disabled=true;status.textContent='正在儲存共同設定…';
  try{let cached=true;if(preview){state.speakingLevel=level;}else{if(!slot)throw Error('connect');await requestSpeakingLevel(level);if(getState()!==state||getState().backpack?.slot!==slot)throw Error('slot');state.speakingLevel=level;cached=await save()!==false;}status.textContent=preview?'未存檔預覽。沒有更動任何 Slot。':cached?'已儲存，兩邊下一個任務生效。':'共同設定已儲存；島嶼快取下次連線時會更新。';}
  catch{status.textContent='尚未儲存。請先連接 My Room，再試一次。原本難度不變。';}
  finally{busy=false;select.disabled=false;last='';update();}
 };
 const timer=setInterval(update,500);window.addEventListener('pagehide',()=>clearInterval(timer));update();return update;
}
