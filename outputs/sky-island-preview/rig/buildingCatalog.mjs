import {blueprints,blueprintCost} from '../building.mjs';
import {costs} from '../world.mjs';
import {drawBuildingPreview} from './buildingPreview.mjs';
import {villageDecor,decorNames} from './villageDecor.mjs';
import {buildingCapacity,BUILDING_LIMITS} from './buildingCapacity.mjs';

const homeNotes={family:'A first home for you and Cloud Fox.',cottage:'A little roof and a warm light.',outpost:'Two towers to guard your village.',camp:'Grow trees. Rest by the fire.',lodge:'More room for your adventure.',studio:'A long home beside your garden.',hall:'A big home for your village.',courtyard:'Towers, a garden and a campfire.'};
const names={floor:'Floor',wall:'Wall',roof:'Roof',window:'Window',gate:'Gate',lantern:'Lamp',tower:'Arrow tower',frost:'Ice tower',campfire:'Campfire',garden:'Garden',...Object.fromEntries(Object.entries(villageDecor).map(([id,d])=>[id,d.name]))};
const arrow='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10v10M17 7 7 17"/></svg>';
const rotateIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 8a8 8 0 1 0 1 6M19 3v6h-6"/></svg>';
const removeIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 15 8-10 8 6-8 10H8zM11 20h10M8 10l8 6"/></svg>';

function materialIcon(material){
 if(material==='stone'){const img=document.createElement('img');img.loading='lazy';img.src='/assets/room/cloudhaven-story/warm-stone-v1.png';img.alt='';img.draggable=false;return img;}
 const canvas=document.createElement('canvas');canvas.width=canvas.height=48;canvas.setAttribute('aria-hidden','true');const c=canvas.getContext('2d');
 for(const[x,y,angle]of [[13,17,-.5],[20,27,.18],[29,17,.35]]){c.save();c.translate(x,y);c.rotate(angle);const g=c.createLinearGradient(0,-5,0,6);g.addColorStop(0,'#bd9364');g.addColorStop(.5,'#886142');g.addColorStop(1,'#59432f');c.fillStyle=g;c.beginPath();c.roundRect(-11,-6,22,12,4);c.fill();c.strokeStyle='#d5b78e';c.lineWidth=1;c.beginPath();c.moveTo(-9,-3);c.lineTo(8,-3);c.stroke();c.fillStyle='#e3c79e';c.beginPath();c.ellipse(9,0,3.5,5.5,0,0,Math.PI*2);c.fill();c.strokeStyle='#9d784f';c.beginPath();c.ellipse(9,0,1.9,3.5,0,0,Math.PI*2);c.stroke();c.restore();}
 return canvas;
}
function costLine(cost){const row=document.createElement('span');row.className='build-cost';for(const[material,count]of Object.entries(cost)){if(!count)continue;const chip=document.createElement('span');chip.className='material-chip';chip.dataset.material=material;chip.setAttribute('aria-label',`${count} ${material}`);const value=document.createElement('b');value.textContent=count;chip.append(materialIcon(material),value);row.append(chip);}return row;}
function dimensions(plan){const xs=plan.parts.map(p=>p.x),ys=plan.parts.map(p=>p.y);return `${Math.max(...xs)-Math.min(...xs)+1} × ${Math.max(...ys)-Math.min(...ys)+1}`;}

export function mountBuildingCatalog(getState,getSelection){
 const panel=document.querySelector('.builder-panel'),tools=document.getElementById('tools');
 panel.classList.add('visual-builder');panel.querySelector(':scope>small').textContent='YOUR LITTLE VILLAGE';panel.querySelector('h3').textContent='Let’s build a home';
 const utility=document.createElement('div');utility.className='build-utility';utility.append(document.getElementById('creative'),document.getElementById('builder-meadow'));panel.querySelector('h3').after(utility);
 const capacity=document.createElement('section');capacity.className='build-capacity';capacity.setAttribute('aria-label','Village space');
 capacity.innerHTML='<div class="build-capacity-heading"><strong></strong><span>YOUR VILLAGE</span></div><div class="build-home-slots" aria-hidden="true"></div><p></p><details><summary>Build limits</summary><div class="build-limit-info"></div></details>';
 const slots=capacity.querySelector('.build-home-slots');for(let i=0;i<BUILDING_LIMITS.homes;i++){const slot=document.createElement('span');slot.innerHTML='<svg viewBox="0 0 24 24"><path d="m3 11 9-8 9 8M6 9v12h12V9M10 21v-7h4v7"/></svg>';slots.append(slot);}utility.after(capacity);
 const meadow=document.getElementById('builder-meadow');meadow.innerHTML=arrow+'<span>Find space</span>';meadow.setAttribute('aria-label','Find space in the meadow');
 const grid=panel.querySelector('.blueprints'),drawer=grid.querySelector('details');drawer.classList.add('building-drawer');drawer.querySelector('summary').textContent='More homes & places';
 const otherGrid=document.createElement('div');otherGrid.className='home-card-grid';for(const button of [...drawer.querySelectorAll('[data-blueprint]')])otherGrid.append(button);drawer.append(otherGrid);
 const previews=[];
 function preview(button,kind,id,width,height){const box=document.createElement('span');box.className='build-picture';const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;canvas.setAttribute('aria-hidden','true');canvas.dataset.previewKind=kind;canvas.dataset.previewId=id;box.append(canvas);previews.push({canvas,kind,id,box});return box;}
 for(const button of panel.querySelectorAll('[data-blueprint]')){
  const id=button.dataset.blueprint,plan=blueprints[id],featured=id==='family';button.className='home-card'+(featured?' home-card-featured':'');button.setAttribute('aria-label',`${plan.name}, ${dimensions(plan)} tiles, ${homeNotes[id]}`);
  const image=preview(button,'home',id,560,360),heading=document.createElement('span'),title=document.createElement('strong'),size=document.createElement('span'),body=document.createElement('span'),note=document.createElement('span'),footer=document.createElement('span'),action=document.createElement('span');
  heading.className='home-card-title';title.textContent=plan.name;size.className='home-size';size.textContent=dimensions(plan);heading.append(title,size);body.className='home-card-body';note.className='home-description';note.textContent=homeNotes[id];footer.className='home-card-footer';action.className='home-card-action';action.textContent='Choose';footer.append(costLine(blueprintCost(id)),action);body.append(heading,note,footer);
  if(featured){const badge=document.createElement('span');badge.className='home-card-badge';badge.textContent='START HERE';image.append(badge);}
  button.replaceChildren(image,body);
 }
 const choice=document.createElement('div');choice.className='build-choice';choice.setAttribute('role','status');choice.innerHTML='<span class="choice-dot"></span><div><strong>Pick a home</strong><span>Then tap a clear spot on the map.</span></div>';panel.querySelector('#build-selection').before(choice);
 tools.classList.add('picture-tools');tools.setAttribute('aria-label','Building pieces');
 const top=document.createElement('div');top.className='toolbox-top';const tabs=document.createElement('div');tabs.className='toolbox-tabs';tabs.setAttribute('aria-label','Piece groups');const actions=document.createElement('div');actions.className='toolbox-actions';
 const groups={house:document.createElement('div'),defense:document.createElement('div'),village:document.createElement('div')};for(const[id,group]of Object.entries(groups)){group.className='piece-grid';group.dataset.group=id;group.hidden=id!=='house';tools.append(group);const button=document.createElement('button');button.type='button';button.className='toolbox-tab';button.textContent=id==='house'?'House':id==='village'?'Village':'Defense & garden';button.dataset.pieceGroup=id;button.setAttribute('aria-pressed',String(id==='house'));button.onclick=()=>showGroup(id);tabs.append(button);}
 top.append(tabs,actions);tools.prepend(top);
 function showGroup(id){for(const[key,group]of Object.entries(groups))group.hidden=key!==id;for(const button of tabs.children)button.setAttribute('aria-pressed',String(button.dataset.pieceGroup===id));}
 for(const button of [...tools.querySelectorAll('[data-tool]')]){
  const id=button.dataset.tool;if(id==='remove'){button.className='build-action';button.innerHTML=removeIcon+'<span>Remove</span>';button.setAttribute('aria-label','Remove a piece and get materials back');actions.append(button);continue;}
  button.className='piece-card';button.setAttribute('aria-label',`${names[id]}, ${Object.entries(costs[id]).map(([m,n])=>`${n} ${m}`).join(', ')}`);const title=document.createElement('strong');title.textContent=names[id];button.replaceChildren(preview(button,'piece',id,160,128),title,costLine(costs[id]));groups[decorNames.includes(id)?'village':['tower','frost','campfire','garden'].includes(id)?'defense':'house'].append(button);
 }
 const turn=document.getElementById('rotate');turn.className='build-action';turn.innerHTML=rotateIcon+'<span>Turn</span><small>R</small>';actions.prepend(turn);
 // Paint only when a picture first becomes visible; cache finished models.
 const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){const p=previews.find(p=>p.canvas===entry.target);observer.unobserve(entry.target);drawBuildingPreview(p.canvas,p.kind,p.id).catch(()=>{p.box.classList.add('preview-unavailable');p.box.setAttribute('aria-label','Picture unavailable');});}},{rootMargin:'150px'});for(const p of previews)observer.observe(p.canvas);
 let signature='',capacitySignature='',usage;
 function update(){
  const state=getState(),selection=getSelection(),topology=JSON.stringify([...state.tiles]);if(topology!==capacitySignature){capacitySignature=topology;usage=buildingCapacity(state);}
  const key=JSON.stringify([state.creative,state.materials,selection,...['homes','ground','walls','towers','lights','decor','pieces'].map(id=>usage[id])]);if(key===signature)return;signature=key;
  capacity.dataset.full=String(usage.homes>=BUILDING_LIMITS.homes);capacity.dataset.legacy=String(usage.homes>BUILDING_LIMITS.homes);
  capacity.querySelector('strong').textContent=`Houses ${usage.homes} / ${BUILDING_LIMITS.homes}`;
  [...slots.children].forEach((slot,i)=>slot.dataset.used=String(i<usage.homes));
  capacity.querySelector('p').textContent=usage.homes>BUILDING_LIMITS.homes?'Your old homes are safe. You can still move them.':usage.homes===BUILDING_LIMITS.homes?'All home spots are full. You can still move homes.':'Room for your next home. Moving is always free.';
  capacity.querySelector('.build-limit-info').textContent=`A joined roof is one house, even before its door is built. Roofs: up to 6 × 6 tiles. Floors: up to 3. Ground tiles: ${usage.ground} / ${BUILDING_LIMITS.ground}. Wall panels: ${usage.walls} / ${BUILDING_LIMITS.walls}. Towers: ${usage.towers} / ${BUILDING_LIMITS.towers}. Lamps: ${usage.lights} / ${BUILDING_LIMITS.lights}. Decorations: ${usage.decor} / ${BUILDING_LIMITS.decor}. Total pieces: ${usage.pieces} / ${BUILDING_LIMITS.pieces}. Old buildings are kept. Limits apply to Free build too.`;
  const creative=document.getElementById('creative');creative.className='free-build-toggle';creative.innerHTML='<span>Free build</span><span class="free-build-switch" aria-hidden="true"></span>';creative.setAttribute('aria-label',`Free build ${state.creative?'on':'off'}`);
  const cost=selection.blueprint?blueprintCost(selection.blueprint):null,missing=cost?Object.entries(cost).filter(([m,n])=>n>(state.materials[m]||0)).map(([m,n])=>`${n-(state.materials[m]||0)} ${m}`):[];
  document.getElementById('builder-help').textContent=state.creative?'Free materials. The same village limits apply.':missing.length?'Gather '+missing.join(' and ')+'.':'Choose a home, or build piece by piece.';
  for(const button of panel.querySelectorAll('[data-blueprint]')){const id=button.dataset.blueprint,cost=blueprintCost(id),missing=Object.entries(cost).filter(([m,n])=>n>(state.materials[m]||0));button.dataset.affordable=String(state.creative||missing.length===0);button.querySelector('.home-card-action').textContent=selection.blueprint===id?'Selected':'Choose';for(const chip of button.querySelectorAll('.material-chip'))chip.classList.toggle('material-short',!state.creative&&cost[chip.dataset.material]>(state.materials[chip.dataset.material]||0));}
const name=selection.blueprint?blueprints[selection.blueprint].name:selection.mode==='build'?(names[selection.tool]||'Remove a piece'):'Pick a home';choice.querySelector('strong').textContent=name;choice.querySelector(':scope > div > span').textContent=selection.mode==='build'?(selection.blueprint?'Tap a spot. Then tap ✓.':selection.tool==='remove'?'Tap a piece to remove it.':'Tap a clear spot. Use Turn to face another way.'):'Then tap a clear spot on the map.';
  turn.setAttribute('aria-label',`Turn building. Direction ${(selection.rotation%4)+1} of 4. Shortcut R`);
  for(const button of tools.querySelectorAll('[data-tool]'))button.setAttribute('aria-pressed',String(!selection.blueprint&&selection.tool===button.dataset.tool));
 }
 tools.addEventListener('click',()=>queueMicrotask(update));grid.addEventListener('click',()=>queueMicrotask(update));document.getElementById('build').addEventListener('click',()=>queueMicrotask(update));document.getElementById('explore').addEventListener('click',()=>queueMicrotask(update));
 const advanced=document.createElement('details');advanced.className='build-advanced';const summary=document.createElement('summary');summary.textContent='More tools';const editPanel=document.querySelector('.construction-editor');advanced.append(summary,tools);if(editPanel){advanced.append(editPanel);editPanel.querySelector('small').textContent='Undo: last 30 building changes in this visit. Reloading clears Undo.';}panel.append(advanced);
 update();return update;
}
