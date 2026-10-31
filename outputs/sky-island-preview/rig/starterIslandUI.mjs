import {islandURL} from './siteRuntime.mjs';
import {starterTools,normalizeStarter,STARTER_LINES} from '../cave/starterJourney.mjs';
import {loadFixedSpeech,playFixedSpeech} from './fixedHintSpeech.mjs';
const BANK='/assets/cultivation/speech-mini-v1/manifest.json';
export function mountStarterIsland({getState,getDefense,save,notify,openTools=()=>{}}){
 const style=document.createElement('link');style.rel='stylesheet';style.href=islandURL('/starter-island.css');document.head.append(style);
 const bar=document.createElement('section');bar.className='starter-island-bar';bar.innerHTML='<img src="/assets/room/companions/cloud-fox-v2.png" alt="Your guide"><button data-voice aria-label="Hear your guide">♪</button><button data-resume hidden>Resume</button><button data-guide>Play with guide</button><button data-parent>For parents</button>';document.querySelector('.stage').append(bar);
 const parent=document.createElement('dialog');parent.className='starter-parent-dialog';parent.setAttribute('aria-label','Parent controls');parent.innerHTML='<h2>One step at a time</h2><p>This simple view keeps the same save. Nothing owned is removed.</p><ul><li>Find Cloud Pup → jumping</li><li>Fix the bridge → building</li><li>Help the garden → gear and fighting</li><li>Meet a wild creature → flying</li></ul><p data-night></p><button data-all>Open all tools</button><button data-close>Keep the simple view</button>';document.body.append(parent);
 let stop=()=>{},last='';
 const things=document.createElement('button');things.textContent='My things';things.hidden=true;bar.insertBefore(things,bar.querySelector('[data-parent]'));things.onclick=()=>{document.body.dataset.starterDrawer='true';openTools('gear');};
 const closeTools=document.createElement('button');closeTools.className='starter-close-tools';closeTools.textContent='Back to play';closeTools.onclick=()=>document.body.dataset.starterDrawer='false';document.querySelector('main>aside').prepend(closeTools);
 document.querySelector('#build').addEventListener('click',()=>{if(starterTools(getState()).build){document.body.dataset.starterDrawer='true';openTools('build');}});
 bar.querySelector('[data-voice]').onclick=async()=>{stop();await loadFixedSpeech(BANK);stop=playFixedSpeech(STARTER_LINES.walk,()=>{},()=>notify('Tap the speaker to try again.'),.85,BANK)||(()=>{});};
 bar.querySelector('[data-guide]').onclick=async()=>{if(await save()===false){notify('Could not save. Keep this page open.');return;}location.assign(islandURL('/starter.html?slot='+encodeURIComponent(getState().backpack?.slot||'1')));};
 bar.querySelector('[data-resume]').onclick=()=>document.querySelector('#pause-world')?.click();
 bar.querySelector('[data-parent]').onclick=()=>{parent.querySelector('[data-night]').textContent=getDefense().phase==='day'?'You can open the full interface whenever your child is ready.':'A saved night battle is still in progress. Parent help is recommended; it has not been reset.';parent.showModal();};
 parent.querySelector('[data-close]').onclick=()=>parent.close();parent.querySelector('[data-all]').onclick=async()=>{const state=getState(),before=state.starterJourney;state.starterJourney={...normalizeStarter(before),simple:false};if(await save()===false){state.starterJourney=before;notify('Could not save. Try again.');return;}parent.close();update();};
 function update(){const tools=starterTools(getState()),signature=JSON.stringify([tools,getDefense().paused]);if(signature===last)return;last=signature;bar.hidden=!tools.simple;things.hidden=!tools.gear;document.body.dataset.starter=String(tools.simple);for(const feature of ['jump','build','gear','fight','flight'])document.body.dataset['starter'+feature[0].toUpperCase()+feature.slice(1)]=String(tools[feature]);bar.querySelector('[data-resume]').hidden=!getDefense().paused;window.dispatchEvent(new Event('resize'));}
 const key=e=>{const t=starterTools(getState());if(!t.simple)return;if(e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,dialog'))return;const k=e.key.toLowerCase();if(k===' '&&!t.fight||k==='j'&&!t.jump||k==='r'&&!t.build){e.preventDefault();e.stopImmediatePropagation();}};
 window.addEventListener('keydown',key,true);const interval=setInterval(update,250);update();
 const visibility=()=>{if(document.hidden)stop();};document.addEventListener('visibilitychange',visibility);
 return()=>{clearInterval(interval);stop();window.removeEventListener('keydown',key,true);document.removeEventListener('visibilitychange',visibility);bar.remove();parent.remove();style.remove();};
}
