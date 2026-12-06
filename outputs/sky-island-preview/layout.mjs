import {islandURL} from './rig/siteRuntime.mjs';
import {gameIconURL} from './rig/gameIcons.mjs';

const caveArt={
 'glow-grotto':'/assets/room/catalog-card-v1/cultivation/cave-glowtail-rescued-v1.webp',
 'crystal-hollow':'/assets/room/catalog-card-v1/cultivation/cave-crystal-pip-v1.webp',
 'moss-den':'/assets/room/catalog-card-v1/cultivation/cave-moss-puff-v1.webp',
};
function smallIcon(source,size){
 const image=document.createElement('img');image.src=source;image.alt='';image.width=image.height=size;image.loading='lazy';image.decoding='async';image.draggable=false;return image;
}
function iconLabel(element,icon,text){
 const label=document.createElement('span');label.textContent=text;
 element.replaceChildren(smallIcon(gameIconURL(icon),22),label);
 element.classList.add('activity-label');
}
// Presentation only: existing controls, event handlers and save data are retained.
export function organizeInterface({online=false}={}){
 const artDirection=document.createElement('link');artDirection.rel='stylesheet';artDirection.href=islandURL('/art-direction.css');document.head.append(artDirection);
 // Move the actual button so its night handler and disabled state stay intact.
 const night=document.querySelector('#ready-night');
 if(night){night.classList.add('night-shortcut');night.textContent='🌙 Start night';night.title='Return home and begin the night';document.querySelector('.scene-top').prepend(night);}
 const sidebar=document.querySelector('main > aside'),header=document.querySelector('body > header');
 sidebar.classList.add('game-sidebar');
 const groups=[['adventure','Help friends',['.health','.learning-health','.charm-status',...(!online?['.home-adventure']:[]),'.cave-panel','.quests','.field-guide','.exploration-panel','.defense-panel']],['build','Build',['.builder-panel','.homestead-panel',...(online?['.home-adventure']:[])]],['gear','My things',['.backpack-panel']],['spirits','Friends',['.spirits-panel','.friend']],['settings','⚙ Parent settings',['.fortification-panel','.save-panel:not(.backpack-panel):not(.homestead-panel):not(.spirits-panel)','.guide','.note']]];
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
 if(audioControls.length){const drawer=document.createElement('details');drawer.className='audio-drawer';const summary=document.createElement('summary');summary.textContent='Audio';summary.setAttribute('aria-label','Audio');const controls=document.createElement('div');controls.className='audio-options';controls.append(...audioControls);drawer.append(summary,controls);header.append(drawer);}});
 const caves=[...panes.get('adventure').querySelectorAll('.cave-panel:not(.island-task)')].filter(panel=>!panel.querySelector('[data-talk]'));
 if(caves.length){
  const drawer=document.createElement('details');drawer.className='optional-activity cave-directory';const summary=document.createElement('summary');iconLabel(summary,'mountain','Caves');caves[0].before(drawer);drawer.append(summary,...caves);
  for(const panel of caves){
   const title=panel.querySelector('h3'),description=panel.querySelector('p'),button=panel.querySelector('button');
   if(!title||!description||!button)continue;
   const dungeon=panel.dataset.caveId==='stormhorn-vault',action=dungeon&&!online?'Enter':'Find';
   const body=document.createElement('div');body.className='cave-directory-copy';title.before(body);body.append(title,description);
   const thumb=smallIcon(caveArt[panel.dataset.caveId]??gameIconURL(dungeon?'attack':'mountain'),44);thumb.className='cave-directory-art';body.before(thumb);
   button.textContent=action;button.setAttribute('aria-label',action+' '+title.textContent);
  }
 }
 const houseList=sidebar.querySelector('.house-list');
 if(houseList&&!online){const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent='House shortcuts';details.append(summary,houseList);panes.get('settings').append(details);}
 const instructions=sidebar.querySelector('.homestead-panel > p');if(instructions)instructions.textContent='Tap a door on the map to go inside.';
 // Keep the current story and travel destinations up front. Creature and
 // village management stay reachable in one quieter optional drawer.
 const more=document.createElement('details'),moreSummary=document.createElement('summary');more.className='optional-activity more-activities';iconLabel(moreSummary,'map','Explore more');more.append(moreSummary);
 const caveDirectory=panes.get('adventure').querySelector('.cave-directory');if(caveDirectory)more.append(caveDirectory);
 for(const [selector,label,icon] of [['.quests','Adventure progress','chart'],['.field-guide','Creature guide','friends'],['.exploration-panel','Travel','wing'],['.defense-panel','Night watch','shield']]){
  const element=sidebar.querySelector(selector);if(!element)continue;
  const drawer=document.createElement('details'),summary=document.createElement('summary');drawer.className='optional-activity';iconLabel(summary,icon,label);element.before(drawer);drawer.append(summary,element);
  if(selector==='.quests')panes.get('settings').append(drawer);
  else{
   if(selector==='.exploration-panel'){
    drawer.classList.add('places-directory');
    const travel=document.querySelector('.travel');
    if(online){
     element.remove();
     const secret=travel.querySelector('.legacy-secret-travel'),flight=secret?.querySelector('[data-sword-travel]');
     if(flight)secret.replaceWith(flight);else secret?.remove();
     travel.querySelectorAll('[data-go],.stormhorn-locator,#map-position').forEach(node=>node.remove());
     if(!travel.querySelector(':scope > div > button'))travel.querySelector(':scope > div')?.remove();
    }
    const fly=travel.querySelector('[data-sword-travel]'),snow=travel.querySelector('.snow-travel');
    if(fly)iconLabel(fly,'wing',fly.textContent);
    if(snow)iconLabel(snow,'snow','Snow Island');
    const region=travel.querySelector('#region-name');
    if(region)region.after(...[fly,snow].filter(Boolean));
    if(online)drawer.append(travel);
    else{
     element.before(travel);
     const quickWalk=travel.querySelector(':scope > div:has([data-go])');
     if(quickWalk){
      const walk=document.createElement('details'),title=document.createElement('summary');title.textContent='Walk to an area';quickWalk.before(walk);walk.append(title,quickWalk);
     }
     const landmarks=document.createElement('details'),title=document.createElement('summary');title.textContent='Map landmarks';element.before(landmarks);landmarks.append(title,element);
    }
   }
   if(selector==='.defense-panel'){
    drawer.classList.add('night-directory');
    element.querySelector(':scope > small')?.remove();
    element.querySelector(':scope > .quiet')?.remove();
    element.querySelector('progress')?.setAttribute('aria-label','Village health');
   }
   more.append(drawer);
  }
 }
 if(more.children.length>1){
  panes.get('adventure').append(more);
  const drawers=[...more.querySelectorAll(':scope > details')];
  for(const drawer of drawers)drawer.addEventListener('toggle',()=>{if(drawer.open)for(const other of drawers)if(other!==drawer)other.open=false;});
 }
 const mapGuide=document.querySelector('.stage > .island-map-guide');
 if(mapGuide)panes.get('adventure').prepend(mapGuide);
 const village=sidebar.querySelector('.fortification-panel');if(village){const drawer=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Manage buildings';village.before(drawer);drawer.append(summary,village);}
 const plans=sidebar.querySelector('.blueprints');if(plans){const drawer=document.createElement('details'),summary=document.createElement('summary');summary.textContent='More buildings';drawer.append(summary);for(const button of [...plans.children])if(button.dataset.blueprint!=='family')drawer.append(button);plans.append(drawer);}
 const workshop=sidebar.querySelector('.homestead-panel');if(workshop){const drawer=document.createElement('details'),summary=document.createElement('summary');summary.textContent=online?'Your houses':'Crafting and mines';workshop.before(drawer);drawer.append(summary,workshop);}
 open('adventure');
 return{open};
}
