import {appURL} from './siteRuntime.mjs';
// Presentation only. Move existing nodes; never recreate their controls or save.
import {mountParentLocale} from './parentLocaleUI.mjs';
export const PARENT_SECTIONS=Object.freeze([
 {id:'learning',name:'學習與語言',hint:'口說難度・中文輔助',icon:'M4 5h6l2 2 2-2h6v14h-6l-2 2-2-2H4zM12 7v14'},
 {id:'play',name:'遊玩輔助',hint:'帶路・操作提示',icon:'M4 12h16M12 4v16M6 6l12 12M18 6 6 18'},
 {id:'building',name:'建築管理',hint:'房屋・湖面清理',icon:'m3 11 9-8 9 8M6 9v12h12V9M10 21v-7h4v7'},
 {id:'saves',name:'存檔與備份',hint:'儲存・匯出・還原',icon:'M5 3h12l4 4v14H3V3zM7 3v6h10V3M7 21v-8h10v8'},
]);
export function parentCategory(node){
 if(node.matches('.parent-story-levels')||node.matches('.parent-tools,.parent-gear-stats')||node.querySelector('.earnings-count,.quests'))return 'advanced';
 if(node.matches('.beginner-settings')&&node.querySelector('#island-speaking-level'))return 'learning';
 if(node.matches('.beginner-settings,.guided-settings,.guide'))return 'play';
 if(node.querySelector('.fortification-panel,.house-list,.construction-editor')||node.matches('.fortification-panel,.house-list,.construction-editor'))return 'building';
 if(node.querySelector('#save-status')||node.matches('.note,#reset'))return 'saves';
 return 'advanced';
}
export function parentTabIndex(current,key,count=PARENT_SECTIONS.length){
 if(key==='Home')return 0;if(key==='End')return count-1;
 if(key==='ArrowRight'||key==='ArrowDown')return (current+1)%count;
 if(key==='ArrowLeft'||key==='ArrowUp')return (current+count-1)%count;
 return current;
}
function mountOnlineParentSettings(root){
 const roofToggle=root.querySelector('#roofs'),saveStatus=root.querySelector('#save-status');
 const header=document.createElement('div');header.className='parent-hub-heading';
 const title=document.createElement('h2');title.textContent='家長設定';header.append(title);
 const content=document.createElement('div');content.className='parent-category-page';

 const play=document.createElement('section');play.className='save-panel';
 const playTitle=document.createElement('h3');playTitle.textContent='遊玩輔助';
 play.append(playTitle,roofToggle);

 const progress=document.createElement('section');progress.className='save-panel';
 const progressTitle=document.createElement('h3');progressTitle.textContent='存檔狀態';
 saveStatus.textContent='遊戲進度會儲存到你的帳號。';
 progress.append(progressTitle,saveStatus);
 content.append(play,progress);
 root.replaceChildren(header,content);

 const trigger=document.querySelector('.parent-settings-link');
 if(trigger){trigger.textContent='⚙ 家長設定';trigger.setAttribute('aria-label','家長設定');}
 const locale=mountParentLocale(root,header,trigger);
 return {destroy(){locale.destroy();}};
}
export function mountParentSettings({slot=null,preview=false,online=false}={}){
 const root=document.querySelector('#panel-settings');if(!root||root.dataset.organized==='true')return null;
 root.dataset.organized='true';root.classList.add('parent-organized');root.lang='zh-Hant';root.setAttribute('aria-label','家長設定');
 if(online)return mountOnlineParentSettings(root);
 const original=[...root.children],header=document.createElement('div');header.className='parent-hub-heading';
 const eyebrow=document.createElement('small');eyebrow.textContent='FAMILY SETTINGS';const title=document.createElement('h2');title.textContent='家長設定';
 const badge=document.createElement('span');badge.className='parent-slot-badge';badge.textContent=preview?'不儲存預覽':slot==='test'?'Parent Test':slot?`Slot ${slot}`:'目前島嶼';
 const intro=document.createElement('p');intro.textContent='選一個分類就好。切換頁面不會改變設定或進度。';header.append(eyebrow,title,badge,intro);
 const tabs=document.createElement('nav');tabs.className='parent-category-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','家長設定分類');
 const content=document.createElement('div');content.className='parent-category-content';const panes=new Map(),buttons=new Map();
 const advanced=document.createElement('details');advanced.className='parent-advanced-drawer';const advancedTitle=document.createElement('summary');advancedTitle.textContent='進階工具與數值';const advancedNote=document.createElement('p');advancedNote.textContent='商店連線、獎勵同步與裝備數字。平常不需要調整。';advanced.append(advancedTitle,advancedNote);
 root.append(header,tabs,content,advanced);
 for(const item of PARENT_SECTIONS){
  const button=document.createElement('button');button.type='button';button.id=`parent-tab-${item.id}`;button.setAttribute('role','tab');button.setAttribute('aria-controls',`parent-group-${item.id}`);
  const icon=document.createElement('span');icon.className='parent-category-icon';icon.setAttribute('aria-hidden','true');icon.innerHTML=`<svg viewBox="0 0 24 24"><path d="${item.icon}"/></svg>`;
  const label=document.createElement('strong');label.textContent=item.name;const hint=document.createElement('small');hint.textContent=item.hint;button.append(icon,label,hint);tabs.append(button);buttons.set(item.id,button);
  const pane=document.createElement('section');pane.id=`parent-group-${item.id}`;pane.className='parent-category-page';pane.setAttribute('role','tabpanel');pane.setAttribute('aria-labelledby',button.id);pane.tabIndex=0;content.append(pane);panes.set(item.id,pane);
  button.onclick=()=>select(item.id);
 }
 function select(id){
  if(!panes.has(id))return;for(const[key,pane]of panes){const active=key===id;pane.hidden=!active;buttons.get(key).setAttribute('aria-selected',String(active));buttons.get(key).tabIndex=active?0:-1;}
  root.dataset.category=id;
 }
 tabs.addEventListener('keydown',event=>{const current=PARENT_SECTIONS.findIndex(item=>buttons.get(item.id)===event.target);if(current<0||!['Home','End','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();event.stopPropagation();const next=PARENT_SECTIONS[parentTabIndex(current,event.key)].id;select(next);buttons.get(next).focus();});
 function put(node){
  if(node.matches('.parent-intro')){node.hidden=true;advanced.append(node);return;}
  const target=parentCategory(node);
  if(node.matches('#reset')){const danger=document.createElement('details');danger.className='parent-danger-drawer';const summary=document.createElement('summary');summary.textContent='重新開始（請小心）';const note=document.createElement('p');note.textContent='這不是清湖功能。會重設目前島嶼；請先匯出備份。';node.textContent='重新開始目前島嶼';danger.append(summary,note,node);panes.get('saves').append(danger);return;}
  if(node.matches('.guide')){const howto=document.createElement('details');const summary=document.createElement('summary');summary.textContent='操作說明與屋頂顯示';howto.append(summary,node);panes.get('play').append(howto);return;}
  if(node.tagName==='DETAILS'&&node.children.length===1)node.hidden=true;
  (target==='advanced'?advanced:panes.get(target)).append(node);
 }
 for(const node of original)put(node);
 for(const[id,label]of [['save-now','立即儲存'],['export-save','下載備份'],['import-save','匯入備份'],['download-lake-backup','下載清湖前備份']]){const button=root.querySelector('#'+id);if(button)button.textContent=label;}
 // Lake repair belongs with buildings; its archive download stays with backups.
 const clean=root.querySelector('#clean-lake'),confirm=root.querySelector('.lake-cleanup-confirm');
 if(clean){const card=document.createElement('section');card.className='parent-lake-card';const h=document.createElement('h3');h.textContent='湖面整理';const p=document.createElement('p');p.textContent='清除湖上的舊建材，房子安全搬到乾地。先保留備份，再由你確認。';card.append(h,p,clean);if(confirm)card.append(confirm);panes.get('building').prepend(card);}
 const removal=document.createElement('section');removal.className='parent-remove-card';
 const removalTitle=document.createElement('h3');removalTitle.textContent='拆除一塊建材';
 const removalNote=document.createElement('p');removalNote.textContent='進入建造後，點地圖上的建材，再按 Remove。每次只拆一層，可以用 Undo 撤回。';
 removal.append(removalTitle,removalNote);panes.get('building').append(removal);
 const language=document.createElement('section');language.className='parent-language-card';const languageTitle=document.createElement('h3');languageTitle.textContent='中文語音輔助';const languageNote=document.createElement('p');languageNote.textContent='需要時讓孩子聽中文說明，不取代英文回答。';
 if(!preview&&['1','2','3','test'].includes(slot)){const link=document.createElement('a');link.href=appURL(`/labs/speaking-settings?slot=${encodeURIComponent(slot)}`);link.target='_blank';link.rel='noopener noreferrer';link.textContent='開啟這個 Slot 的中文輔助設定 →';language.append(languageTitle,languageNote,link);}else{const note=document.createElement('small');note.textContent='請從主選單選好存檔，再開啟中文輔助設定。';language.append(languageTitle,languageNote,note);}panes.get('learning').append(language);
 // Late-mounted modules keep their original nodes, values, hidden state and handlers.
 const observer=new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1&&node.parentElement===root&&![header,tabs,content,advanced].includes(node))put(node);});observer.observe(root,{childList:true});
 const trigger=document.querySelector('.parent-settings-link');if(trigger){trigger.textContent='⚙ 家長設定';trigger.setAttribute('aria-label','家長設定');}
 const locale=typeof document.createTreeWalker==='function'?mountParentLocale(root,header,trigger):null;
 select('learning');return {select,destroy(){observer.disconnect();locale?.destroy();}};
}
