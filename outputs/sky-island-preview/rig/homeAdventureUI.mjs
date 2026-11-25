import {mountHomePractice,homeChinese} from './homePractice.mjs';
import {adventure,homeStage,homeStops,cozyHomes,welcomeFox,foxHome} from './homeAdventure.mjs';
import {storyBuildingHint,missingText,craftStoryNest} from './homeBuilding.mjs';

export function mountHomeAdventure(getState,getDefense,save,notify,walk,build,guardian,enter,sendHome=null,connectedScope=null){
 const panel=document.createElement('section');panel.className='home-adventure';
 panel.innerHTML='<div class="home-story-heading"><img src="/assets/room/companions/cloud-fox-v2.png" alt="Cloud Fox"><div><small>OUR FIRST STORY</small><h3>A home for Cloud Fox</h3></div></div><p class="home-story-step"></p><p class="home-story-text"></p><button class="home-story-action"></button><small class="home-story-note"></small>';
 document.querySelector('aside').prepend(panel);
 const text=panel.querySelector('.home-story-text'),button=panel.querySelector('button'),step=panel.querySelector('.home-story-step'),note=panel.querySelector('.home-story-note');let action=()=>{};
 const review=mountHomePractice(getState,connectedScope);
 const wordGame=document.createElement('button');wordGame.className='home-word-game';panel.append(wordGame);
 wordGame.onclick=()=>review.open(null);
 const art=panel.querySelector('img'),heading=panel.querySelector('h3');
 const stageWords={start:['Help Cloud Fox','幫幫雲狐','fox'],leaves:['Find soft leaves','去大樹找葉子','leaf'],stone:['Find a warm stone','到舊門找暖石','stone'],guardian:['Find the Wild Pig','去找野豬','path'],home:['Make a cozy home','一起佈置木屋','nest'],complete:['Visit our home','回家看看','home']};
 let displayed='';
 button.onclick=()=>{if(getDefense().paused){notify('Tap Resume first.');return;}const stage=homeStage(getState()),next=action;
  const run=()=>{if(stage===homeStage(getState())&&!getDefense().paused){next();update();}};
  if(!getState().creative&&stage!=='complete'&&review.open(run))return;
  run();};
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
  const zh=homeChinese(!!sendHome,s.backpack?.slot||'1');
  const t=(en,cn)=>zh?en+' · '+cn:en;
  const [en,cn]=stageWords[stage],h=stage==='home'?storyBuildingHint(s):null;
  const actions={'Help Cloud Fox':'幫幫雲狐','Find soft leaves':'找葉子','Pick up soft leaves':'撿葉子','Find the warm stone':'找暖石','Pick up the warm stone':'撿暖石','Find the Wild Pig':'找野豬','Choose Family home':'選木屋','Make Spirit nest':'做睡墊','Gather wood for the nest':'收集木頭','Go inside and place nest':'進屋放睡墊','Go to our home':'走回家','Welcome Cloud Fox':'邀請入住','Visit our home':'回家看看'};
  const raw=button.textContent;
  if(zh&&actions[raw])button.textContent=t(raw,actions[raw]);
  const key=[stage,zh,h?.kind,raw].join('|');
  if(displayed!==key){displayed=key;heading.textContent=t('A home for Cloud Fox','雲狐的家');
   art.src=stage==='leaves'?'/assets/cultivation/word-window-v2/leaf.webp':stage==='stone'?'/assets/cultivation/word-window-v2/stone.webp':stage==='home'?'/assets/room/decorations/forest-mat-home-v2.webp':'/assets/room/companions/cloud-fox-v2.png';}
  panel.querySelector('small').hidden=true;step.textContent=stage==='complete'?'✓ '+t('Home','已入住'):step.textContent.replace('PART ','').replace(' OF ',' / ');
  text.textContent=stage==='complete'&&!foxHome(s)?t('Fix our home.','修好牆、屋頂和睡墊。'):stage==='complete'?'':t(en,cn);
  if(!(stage==='home'&&h?.missing.length))note.textContent='';
  button.hidden=stage==='complete'&&!foxHome(s);
  wordGame.hidden=stage!=='complete'||!review.available();
  wordGame.textContent=t('Play with Fox','和雲狐玩聽音找圖');

 }
 update();return update;
}
