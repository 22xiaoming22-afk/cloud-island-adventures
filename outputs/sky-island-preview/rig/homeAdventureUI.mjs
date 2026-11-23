import {adventure,homeStage,homeStops,cozyHomes,welcomeFox,foxHome} from './homeAdventure.mjs';
import {storyBuildingHint,missingText,craftStoryNest} from './homeBuilding.mjs';

export function mountHomeAdventure(getState,getDefense,save,notify,walk,build,guardian,enter,sendHome=null){
 const panel=document.createElement('section');panel.className='home-adventure';
 panel.innerHTML='<div class="home-story-heading"><img src="/assets/room/companions/cloud-fox-v2.png" alt="Cloud Fox"><div><small>OUR FIRST STORY</small><h3>A home for Cloud Fox</h3></div></div><p class="home-story-step"></p><p class="home-story-text"></p><button class="home-story-action"></button><small class="home-story-note"></small>';
 document.querySelector('aside').prepend(panel);
 const text=panel.querySelector('.home-story-text'),button=panel.querySelector('button'),step=panel.querySelector('.home-story-step'),note=panel.querySelector('.home-story-note');let action=()=>{};
 button.onclick=()=>{if(getDefense().paused){notify('Tap Resume first.');return;}action();update();};
 function update(){
  const s=getState(),stage=homeStage(s),q=adventure(s);button.hidden=false;button.disabled=false;
  step.textContent=stage==='complete'?'OUR COZY HOME':`PART ${['start','leaves','stone','guardian','home'].indexOf(stage)+1} OF 5`;
  note.textContent=new URLSearchParams(location.search).has('tour')?'Unsaved preview. This story will reset when you reload.':'Your story is saved with this island.';
  if(s.creative&&stage!=='complete'){text.textContent='Cloud Fox needs a cozy home. Play an adventure to help!';button.textContent='Play adventure';button.disabled=getDefense().phase!=='day';action=()=>{s.creative=false;save();notify('Adventure on! Let us help Cloud Fox.');};return;}
  if(stage==='start'){text.textContent='“Will you help me make a little home?”';button.textContent='Help Cloud Fox';action=()=>{if(sendHome){void sendHome({kind:'home_story_start'});return;}q.started=true;save();notify('First, find soft leaves at the Big Tree.');};}
  else if(homeStops[stage]){const p=homeStops[stage],near=!s.homestead?.location&&Math.hypot(s.hero.x-p.x,s.hero.y-p.y)<=2;const item=stage==='leaves'?'soft leaves':'the warm stone';text.textContent=`Tap ${item} on the ground. We will walk over and pick it up!`;button.textContent=near?`Pick up ${item}`:`Find ${item}`;action=()=>walk({...p,gift:stage});note.textContent=`Near ${p.name}. A quiet spot in the daytime. Fighting ends the calm.`;}
  else if(stage==='guardian'){text.textContent='A Wild Pig guards the trail. Clear its mist! Step away when it charges.';button.textContent='Find the Wild Pig';action=guardian;}
  else if(stage==='home'){const h=cozyHomes(s)[0],near=h&&(s.homestead?.location?.id===h.id||Math.hypot(s.hero.x-h.x,s.hero.y-h.y)<=2);if(h){text.textContent='Our nest is ready! Meet Cloud Fox at the door.';button.textContent=near?'Welcome Cloud Fox':'Go to our home';action=()=>{if(sendHome){enter(h);return;}if(!near)walk(h);else if(welcomeFox(s,h.id)){save();notify('Welcome home! Cloud Fox now helps care for this house.');}};}else{const hint=storyBuildingHint(s);note.textContent=missingText(hint.missing);if(hint.kind==='build'){text.textContent='Make a Family home. The roof and walls are included.';button.textContent='Choose Family home';action=build;}else if(hint.kind==='craft'){text.textContent='Our house is ready. Let us make one cozy nest.';button.textContent=hint.missing.length?'Gather wood for the nest':'Make Spirit nest';action=()=>{if(hint.missing.length)build('wood');else if(sendHome)void sendHome({kind:'home_craft_nest'});else{notify(craftStoryNest(s));save();}};}else{text.textContent='Take the nest inside. Tap a green tile to put it down.';button.textContent='Go inside and place nest';action=()=>enter(hint.home);}}}
  else {const h=foxHome(s);text.textContent=h?'“A home of our own! I will still explore with you.”':'Our home needs its walls, roof and nest back. Cloud Fox is waiting for repairs.';note.textContent='Home Care: repairs 1 wall or door damage every 20 seconds. Broken walls still need you. No coin reward.';button.hidden=!h;button.textContent='Visit our home';action=()=>h&&walk(h);}
 }
 update();return update;
}
