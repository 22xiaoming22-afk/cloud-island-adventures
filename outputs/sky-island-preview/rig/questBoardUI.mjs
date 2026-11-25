import {islandURL} from './siteRuntime.mjs';
import {questEntries,questCounts,recommendedQuest} from './questDirectory.mjs';
import {createQuestArtwork} from './questArtwork.mjs';

const statuses={new:{symbol:'!',name:'New adventure'},doing:{symbol:'→',name:'Your task'},reward:{symbol:'✓',name:'Gift ready'},done:{symbol:'✓',name:'Helped'}};
const tabs=[['new','New'],['doing','My task'],['reward','Gifts']];
export function mountQuestBoard({getState,choose,blockedReason=()=>'',onOpen=()=>{},onClose=()=>{},canOpen=()=>true,getSpeakingAllowed=()=>true,online=false}){
 const link=document.createElement('link');link.rel='stylesheet';link.href=islandURL('/quest-board.css');document.head.append(link);
 const home=document.createElement('section');home.className='quest-home';home.dataset.questBoard='';home.setAttribute('aria-label','Your next adventure');
 const feature=document.createElement('div');feature.className='quest-suggestion';const launcher=document.createElement('button');launcher.className='quest-open';launcher.type='button';launcher.innerHTML='<span aria-hidden="true">!</span> See tasks <small></small>';home.append(feature,launcher);
 const pane=document.querySelector('#panel-adventure');pane.querySelector('.health')?.after(home);if(!home.isConnected)pane.prepend(home);
 const guide=document.createElement('section');guide.className='quest-stage-guide';guide.hidden=true;guide.setAttribute('aria-label','One next step');
 guide.innerHTML='<span aria-hidden="true">!</span><div><small>YOUR NEXT STEP</small><strong></strong><p></p></div><button type="button" data-action-icon="compass">Show me</button>';
 document.querySelector('.stage')?.append(guide);
 let featureVisible=!('IntersectionObserver' in window);
 if(!featureVisible){
  const observer=new IntersectionObserver(([entry])=>{
   if(featureVisible===entry.isIntersecting)return;
   featureVisible=entry.isIntersecting;
   if(featureVisible){homeKey='';update();}
  });
  observer.observe(home);
 }
 let guideEntry=null,guideKey='';
 const activeTaskCard=()=>{const node=document.querySelector('.island-task');return guideEntry?.kind==='task'&&node&&!node.hidden&&node.dataset.currentTask===guideEntry.id?node:null;};
 guide.querySelector('button').onclick=()=>{const task=activeTaskCard();if(task&&canOpen()&&!blockedReason()){task.querySelector('[data-primary]')?.click();return;}if(guideEntry)go(guideEntry);};
 const dialog=document.createElement('dialog');dialog.className='quest-board';dialog.setAttribute('aria-labelledby','quest-board-title');
 dialog.innerHTML='<div class="quest-board-head"><div><small>LET US HELP</small><h2 id="quest-board-title">Help a friend</h2><p>Pick a picture. We will walk there.</p></div><button type="button" data-close aria-label="Close tasks">Back to game <span aria-hidden="true">×</span></button></div><div class="quest-board-tabs" role="tablist" aria-label="Task lists"></div><p class="quest-board-note" role="status"></p><div class="quest-board-list" role="tabpanel"></div><details class="quest-history"><summary>Friends helped <span></span></summary><div></div></details><p class="quest-board-foot">! New · → Your task · ✓ Gift ready</p>';
 document.body.append(dialog);
 let selected='new',tracking=null,currentEntry=null,last='',homeKey='',returnFocus=null;
 const note=dialog.querySelector('.quest-board-note'),list=dialog.querySelector('.quest-board-list'),tabList=dialog.querySelector('.quest-board-tabs'),history=dialog.querySelector('.quest-history'),tabButtons=new Map();
 for(const[id,label]of tabs){const button=document.createElement('button');button.type='button';button.id='quest-tab-'+id;button.setAttribute('role','tab');button.setAttribute('aria-controls','quest-task-list');button.innerHTML=`${id==='new'?'!':id==='doing'?'→':'✓'} ${label} <small></small>`;button.onclick=()=>{selected=id;last='';refresh();};tabList.append(button);tabButtons.set(id,button);}
 list.id='quest-task-list';
 function entries(){const values=questEntries(getState(),{speaking:getSpeakingAllowed()}).filter(entry=>!online||entry.kind==='cave'||entry.kind==='realm');if(tracking){const tracked=values.find(e=>e.id===tracking.id&&e.kind===tracking.kind);if(!tracked||tracked.status==='done')tracking=null;else if(tracked.status==='new'){tracked.status='doing';tracked.label='Keep going';}}return values;}
 function lock(entry,values){const reason=blockedReason();if(reason)return reason;const current=values.find(e=>e.status==='doing'||e.status==='reward');return entry.status==='new'&&current?'Finish your task first.':'';}
 function go(entry){const values=entries(),reason=lock(entry,values);if(reason){note.hidden=false;note.textContent=reason;return;}close();if(choose(entry)!==false){tracking={id:entry.id,kind:entry.kind};homeKey='';}update();}
 function badge(entry){const status=statuses[entry.status],badge=document.createElement('span');badge.className='quest-status';badge.dataset.status=entry.status;badge.textContent=status.symbol+' '+status.name;return badge;}
 function card(entry,featured=false,values=[],compact=false){
  const card=document.createElement('article');card.className='quest-choice'+(featured?' quest-featured':'');card.dataset.questId=entry.id;card.dataset.questKind=entry.kind;card.dataset.questStatus=entry.status;
  const picture=createQuestArtwork(entry),copy=document.createElement('div');copy.className='quest-choice-copy';
  const title=document.createElement('h3');title.textContent=entry.name;const description=document.createElement('p');description.textContent=entry.description;
  copy.append(badge(entry));
  if(entry.kind==='task'&&entry.friend){const contact=document.createElement('small');contact.className='quest-contact';contact.textContent='From '+entry.friend.name;copy.append(contact);}
  copy.append(title,description);
  if(entry.reward){const gift=document.createElement('small');gift.className='quest-gift';gift.textContent=entry.status==='done'?'Done!':entry.reward.type==='friend'?'A new friend':entry.reward.type==='materials'?'Gift: '+(entry.reward.name||'materials'):'Gift: special gear';if(entry.reward.type==='weapon'||entry.reward.type==='armor'){const image=document.createElement('img');image.src=entry.reward.image;image.alt=entry.reward.name;image.loading='lazy';image.decoding='async';gift.prepend(image);}copy.append(gift);}
  if(entry.status==='done'&&entry.kind==='task'){card.append(picture,copy);return card;}
  const button=document.createElement('button');button.type='button';button.className='quest-go';const reason=lock(entry,values);button.textContent=entry.label||'Go help';button.setAttribute('aria-label',(entry.label||'Go help')+': '+entry.name);button.disabled=!!reason;if(reason)button.title=reason;button.onclick=()=>go(entry);
  const pictureButton=document.createElement('button');pictureButton.type='button';pictureButton.className='quest-image-action';pictureButton.setAttribute('aria-label','Choose '+entry.name);pictureButton.disabled=!!reason;if(reason)pictureButton.title=reason;pictureButton.onclick=()=>go(entry);pictureButton.append(picture);
  if(compact){
   card.classList.add('quest-compact');copy.replaceChildren(title);
   button.textContent=entry.status==='new'?'Start':entry.label||'Go help';
   card.append(pictureButton,copy,button);
  }else{copy.append(button);card.append(pictureButton,copy);}
  return card;
 }
 function refresh(){
  if(!dialog.open)return;const values=entries(),counts=questCounts(values),reason=blockedReason(),signature=JSON.stringify([values,selected,reason]);if(signature===last)return;last=signature;
  for(const[id,button]of tabButtons){button.setAttribute('aria-selected',String(id===selected));button.tabIndex=id===selected?0:-1;button.querySelector('small').textContent=String(counts[id]||0);}list.setAttribute('aria-labelledby','quest-tab-'+selected);
  note.textContent=reason||((selected==='new'&&values.some(e=>e.status==='doing'||e.status==='reward'))?'Finish your task, then choose another.':'');note.hidden=!note.textContent;
  list.replaceChildren();const matching=values.filter(e=>e.status===selected),recommended=recommendedQuest(matching);
  if(recommended){const intro=document.createElement('p');intro.className='quest-recommend-label';intro.textContent=selected==='new'?'Try this first':selected==='reward'?'Your gift is waiting':'Keep going';list.append(intro,card(recommended,true,values));}
  const others=matching.filter(e=>e!==recommended);if(others.length){const more=document.createElement('details');more.className='quest-more';const summary=document.createElement('summary');summary.textContent='More adventures · '+others.length;const grid=document.createElement('div');grid.className='quest-card-grid';for(const entry of others)grid.append(card(entry,false,values));more.append(summary,grid);list.append(more);}
  if(!matching.length){const empty=document.createElement('p');empty.className='quest-empty';empty.textContent=selected==='doing'?'Choose a new friend to help.':selected==='reward'?'Help a friend to earn a gift.':'You helped everyone here!';list.append(empty);}
  const finished=values.filter(e=>e.status==='done');history.hidden=!finished.length;history.querySelector('summary span').textContent=String(finished.length);const completed=history.querySelector('div');completed.replaceChildren();for(const entry of finished)completed.append(card(entry,false,values));
 }
 function open(){if(dialog.open||!canOpen())return;const values=entries(),recommended=recommendedQuest(values);selected=recommended?.status==='reward'?'reward':recommended?.status==='doing'?'doing':'new';returnFocus=document.activeElement;last='';onOpen();dialog.showModal();refresh();dialog.querySelector('[data-close]').focus();}
 function close(){if(!dialog.open)return;dialog.close();onClose();returnFocus?.focus?.();returnFocus=null;}
 dialog.querySelector('[data-close]').onclick=close;dialog.addEventListener('cancel',event=>{event.preventDefault();close();});dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)close();}});
 tabList.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const at=tabs.findIndex(([id])=>id===selected),next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(at+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;selected=tabs[next][0];last='';refresh();tabButtons.get(selected).focus();});
 launcher.onclick=open;
 function update(){const values=entries(),s=getState(),recommended=recommendedQuest(values),short=values.some(e=>e.kind==='task'&&(e.status==='doing'||e.status==='reward')),external=s.buddyRequests?.active||document.querySelector('#panel-adventure .cave-panel:not(.island-task) [data-talk]')?.closest('.cave-panel')?.hidden===false;currentEntry=recommended&&['doing','reward'].includes(recommended.status)?recommended:null;const reason=blockedReason(),signature=JSON.stringify([recommended,short,!!external,reason]);launcher.querySelector('small').textContent=String(values.filter(e=>e.status!=='done').length);launcher.disabled=!canOpen();document.querySelector('.game-sidebar')?.toggleAttribute('data-quest-guided',!!recommended);
  const bossHealth=document.querySelector('#stormhorn-health');
  guideEntry=recommended;guide.hidden=!recommended||recommended.id==='snow-island'||!canOpen()||!!reason||dialog.open||!!external||!!(bossHealth&&!bossHealth.hidden);
  const task=activeTaskCard(),instruction=task?.querySelector('p')?.textContent||recommended?.description||'',action=task?.querySelector('[data-primary]')?.textContent||(recommended?.status==='new'?'Show me':'Go to goal');
  const nextKey=JSON.stringify([recommended?.id,recommended?.kind,recommended?.status,instruction,action]);
  if(nextKey!==guideKey){guideKey=nextKey;guide.querySelector('strong').textContent=recommended?.name||'';guide.querySelector('p').textContent=instruction;guide.querySelector('span').textContent=recommended?.status==='reward'?'✓':recommended?.status==='doing'?'→':'!';const button=guide.querySelector('button');button.textContent=action;if(action==='Show me'||action==='Go to goal')button.dataset.actionIcon='compass';else delete button.dataset.actionIcon;}
  if(signature!==homeKey){homeKey=signature;feature.replaceChildren();feature.hidden=short||!!external||!recommended;
   if(!feature.hidden&&featureVisible){const small=document.createElement('small');small.className='quest-next-label';small.textContent=recommended.status==='doing'?'YOUR NEXT STEP':recommended.status==='reward'?'A GIFT FOR YOU':'START HERE';feature.append(small,card(recommended,true,values,true));if(reason){const hint=document.createElement('p');hint.className='quest-home-note';hint.textContent=reason;feature.append(hint);}}
  }refresh();
 }
 update();return{open,close,update,current:()=>currentEntry,isOpen:()=>dialog.open,clearTracking(){tracking=null;currentEntry=null;homeKey='';last='';}};
}
