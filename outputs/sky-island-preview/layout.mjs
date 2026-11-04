import {islandURL} from './rig/siteRuntime.mjs';
// Presentation only: existing controls, event handlers and save data are retained.
export function organizeInterface(){
 const artDirection=document.createElement('link');artDirection.rel='stylesheet';artDirection.href=islandURL('/art-direction.css');document.head.append(artDirection);
 // Keep the existing night handler and disabled-state rules, but expose its
 // actual button beside the always-visible world title instead of a drawer.
 const night=document.querySelector('#ready-night');
 if(night){night.classList.add('night-shortcut');night.textContent='🌙 Start night';night.title='Return home and begin the night';document.querySelector('.scene-top > div:first-child').append(night);}
 const sidebar=document.querySelector('main > aside'),header=document.querySelector('body > header');
 sidebar.classList.add('game-sidebar');
 const groups=[['adventure','Help friends',['.health','.learning-health','.charm-status','.home-adventure','.cave-panel','.quests','.field-guide','.exploration-panel','.defense-panel']],['build','Build',['.builder-panel','.homestead-panel']],['gear','My things',['.backpack-panel']],['spirits','Friends',['.spirits-panel','.friend']],['settings','⚙ Parent settings',['.fortification-panel','.save-panel:not(.backpack-panel):not(.homestead-panel):not(.spirits-panel)','.guide','.note']]];
 const nav=document.createElement('nav');nav.className='workspace-tabs';nav.setAttribute('aria-label','Game menu');
 const panes=new Map(),buttons=new Map();
 const english={adventure:'Help a little friend',build:'Make a home',gear:'Choose clothes and weapons',spirits:'Meet your friends'};
 for(const[id,label,selectors]of groups){const pane=document.createElement('section');pane.id='panel-'+id;pane.className='workspace-panel';pane.setAttribute('aria-label',label);pane.hidden=true;
  for(const selector of selectors)for(const element of [...sidebar.querySelectorAll(':scope > '+selector)])pane.append(element);
  sidebar.append(pane);panes.set(id,pane);const button=document.createElement('button');button.textContent=label;if(english[id]){button.replaceChildren();const art=document.createElement('img');art.onerror=()=>{art.onerror=null;art.src=`/assets/room/cloudhaven-ui/${id}-v1.png`;};art.src=`/assets/room/cloudhaven-ui/${id}-288-v1.webp`;art.alt='';art.width=96;art.height=96;art.draggable=false;const name=document.createElement('span');name.className='nav-name';name.textContent=label;const translation=document.createElement('small');translation.lang='en';translation.textContent=english[id];button.append(art,name,translation);button.setAttribute('aria-label',`${label} ${english[id]}`);}button.setAttribute('aria-controls',pane.id);button.onclick=()=>open(id);buttons.set(id,button);if(id==='settings'){button.className='parent-settings-link';sidebar.append(button);}else nav.append(button);
 }
 sidebar.querySelector('.chapter')?.remove();sidebar.prepend(nav);
 const title=document.createElement('div');title.className='sidebar-heading';title.innerHTML='<span>☁ CLOUDHAVEN</span><strong>Let us play!</strong>';sidebar.prepend(title);
 function open(id){for(const[key,pane]of panes){pane.hidden=key!==id;buttons.get(key).setAttribute('aria-pressed',String(key===id));}sidebar.scrollTop=0;const drawer=id==='gear'?sidebar.querySelector('.gear-drawer'):id==='spirits'?sidebar.querySelector('.spirits-panel > details'):null;if(drawer)drawer.open=true;}
 const reset=document.querySelector('#reset');panes.get('settings').append(reset);reset.classList.add('danger-action');
 for(const button of header.querySelectorAll('button:not(#island-music-toggle)')){const id=button.textContent==='Backpack'?'gear':button.textContent==='Spirits'?'spirits':'settings';button.onclick=()=>{open(id);buttons.get(id).focus();};button.classList.add('panel-shortcut');}
 // A single navigation surface replaces duplicate header shortcuts.
 for(const button of header.querySelectorAll('.panel-shortcut'))button.hidden=true;
 document.querySelector('#build').addEventListener('click',()=>open('build'));document.querySelector('#explore').addEventListener('click',()=>open('adventure'));
new MutationObserver(()=>{if(document.querySelector('#build').getAttribute('aria-pressed')==='true'&&panes.get('build').hidden)open('build');}).observe(document.querySelector('#build'),{attributes:true,attributeFilter:['aria-pressed']});
 for(const control of document.querySelectorAll('.parent-tools'))panes.get('settings').prepend(control);
 const parentIntro=document.createElement('p');parentIntro.className='parent-intro';parentIntro.textContent='For parents: shop connection, coin transfers, and save backups.';panes.get('settings').prepend(parentIntro);
 // The task modules retain a direct reference to these selects so their
 // original controls and change handlers can safely live with parent tools.
 const taskLevels=[...sidebar.querySelectorAll('.task-parent-level')];
 if(taskLevels.length){const drawer=document.createElement('details'),summary=document.createElement('summary');drawer.className='parent-story-levels';summary.textContent='Story levels';drawer.append(summary,...taskLevels);panes.get('settings').append(drawer);}
 // Keep optional controls reachable without covering the playfield.
 queueMicrotask(()=>{const audioControls=[...header.children].filter(e=>e.id==='sound-toggle'||e.matches('input[type=range]')||e.tagName==='BUTTON'&&e.textContent.startsWith('Music:'));
 if(audioControls.length){const drawer=document.createElement('details');drawer.className='audio-drawer';const summary=document.createElement('summary');summary.textContent='♪ Audio';const controls=document.createElement('div');controls.className='audio-options';controls.append(...audioControls);drawer.append(summary,controls);header.append(drawer);}});
 const travel=document.querySelector('.travel');if(travel){const drawer=document.createElement('details');drawer.className='travel-drawer';const summary=document.createElement('summary');summary.textContent='🧭 Places';travel.before(drawer);drawer.append(summary,travel);}
 const caves=[...panes.get('adventure').querySelectorAll('.cave-panel:not(.island-task)')].filter(panel=>!panel.querySelector('[data-talk]'));
 if(caves.length){const drawer=document.createElement('details');drawer.className='optional-activity cave-directory';const summary=document.createElement('summary');summary.textContent='⛰ Caves · '+caves.length;caves[0].before(drawer);drawer.append(summary,...caves);}
 // Coordinate-based tools remain available to parents, not in the play menu.
 for(const selector of ['.house-list','.builder-panel .construction-editor']){
  const element=sidebar.querySelector(selector);if(element){const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent=selector==='.house-list'?'House shortcuts':'Building tools';details.append(summary,element);panes.get('settings').append(details);}
 }
 const instructions=sidebar.querySelector('.homestead-panel > p');if(instructions)instructions.textContent='Tap a door on the map to go inside.';
 // Keep the current story and travel destinations up front. Creature and
 // village management stay reachable in one quieter optional drawer.
 const more=document.createElement('details'),moreSummary=document.createElement('summary');more.className='optional-activity more-activities';moreSummary.textContent='More to do';more.append(moreSummary);
 const caveDirectory=panes.get('adventure').querySelector('.cave-directory');if(caveDirectory)more.append(caveDirectory);
 for(const [selector,label] of [['.quests','Adventure progress'],['.field-guide','Meet the monsters'],['.exploration-panel','Places to visit'],['.defense-panel','Night watch']]){
  const element=sidebar.querySelector(selector);if(!element)continue;
  const drawer=document.createElement('details'),summary=document.createElement('summary');drawer.className='optional-activity';summary.textContent=label;element.before(drawer);drawer.append(summary,element);
  if(selector==='.quests')panes.get('settings').append(drawer);
  else{more.append(drawer);if(selector==='.exploration-panel')drawer.classList.add('places-directory');}
 }
 if(more.children.length>1)panes.get('adventure').append(more);
 const village=sidebar.querySelector('.fortification-panel');if(village){const drawer=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Manage buildings';village.before(drawer);drawer.append(summary,village);}
 const plans=sidebar.querySelector('.blueprints');if(plans){const drawer=document.createElement('details'),summary=document.createElement('summary');summary.textContent='More buildings';drawer.append(summary);for(const button of [...plans.children])if(button.dataset.blueprint!=='family')drawer.append(button);plans.append(drawer);}
 const workshop=sidebar.querySelector('.homestead-panel');if(workshop){const drawer=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Crafting and mines';workshop.before(drawer);drawer.append(summary,workshop);}
 open('adventure');
 return{open};
}
