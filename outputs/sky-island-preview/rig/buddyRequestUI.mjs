import {appURL} from './siteRuntime.mjs';
import {beginnerSpeechURL} from "./beginnerSupport.mjs";
import {BUDDY_REQUESTS,speakingMomentFriend} from '../cave/buddyRequestContent.mjs';
import {buddyState,stepBuddyWait,requestForBuddy,beginBuddyRequest,answerBuddyRequest,skipBuddyRequest,finishBuddyRequest,buddyHomes,finishBuddyHouse} from './buddyRequests.mjs';
import {helpReceipt} from '../companion-help.mjs';
export function mountBuddyRequests({getState,getContext,navigate,route,save,notify,preview=false,autoOffer=true,onSpoken=()=>{},onDefer=()=>{}}){
 const card=document.createElement('section');card.className='cave-panel island-task buddy-request';card.hidden=true;
 card.innerHTML='<small>A LITTLE MOMENT TOGETHER</small><h3></h3><img data-visitor hidden width="112" height="112" alt=""><p role="status"></p><button data-talk></button> <button data-moment-action hidden></button> <button data-preview hidden>Preview answer · no credit</button> <button data-build hidden>Build a little house</button> <button data-home hidden>Visit the house</button> <button data-later>Later</button><details><summary>Story level · For parents</summary><select aria-label="Buddy story level"><option value="1">Grade 1</option><option value="2">Grade 2</option><option value="3">Grade 3</option></select></details>';
 document.querySelector('aside').prepend(card);let popup=null,nonce='',effect=null,last='';
 const momentAction=card.querySelector('[data-moment-action]');
 momentAction.onclick=()=>{const r=request(),context=getContext();if(!r?.id.startsWith('moment-')||!context.safe)return;const kind=finishBuddyRequest(getState());if(!kind)return;effect={kind,life:3};notify(friend()?.name+': '+r.thanks+' +2 wood · +1 crystal');save();last='';card.hidden=true;};
 const storyLevel=card.querySelector('details'),gradeSelect=card.querySelector('select');storyLevel.className='task-parent-level';card.querySelector('details summary').textContent='Friend requests';
 const friend=()=>{const s=getState(),a=buddyState(s).active,id=a?.friend||s.spiritParty?.follower||'spirit-cloud-fox';return (a&&speakingMomentFriend(a.id))||s.backpack?.spirits?.find(f=>f.id===id)||(id==='spirit-cloud-fox'?{id,name:'Cloud Fox'}:null);};
 const request=()=>BUDDY_REQUESTS.find(r=>r.id===buddyState(getState()).active?.id);
 card.querySelector('[data-preview]').onclick=()=>{if(!preview)return;const a=buddyState(getState()).active;if(a)answerBuddyRequest(getState(),a.id,a.friend);last='';};
 gradeSelect.value=String(getState().caveAdventure?.grade||1);gradeSelect.onchange=e=>{getState().caveAdventure.grade=Number(e.target.value);save();};
 card.querySelector('[data-later]').onclick=()=>{popup?.close();popup=null;nonce='';skipBuddyRequest(getState());save();card.hidden=true;last='';onDefer();};
 card.querySelector('[data-talk]').onclick=()=>{const s=getState(),a=buddyState(s).active,f=friend();if(!a||a.phase!=='talk'||!f||popup&&!popup.closed)return;const slot=String(s.backpack?.slot||'');if(!preview&&!['1','2','3','test'].includes(slot)){notify('Connect your My Room slot first.');return;}nonce=crypto.randomUUID();const url=new URL(appURL('/labs/companion-help'));for(const[k,v]of Object.entries({place:a.id,friend:f.id,slot:slot||'test',grade:gradeSelect.value,nonce,islandOrigin:location.origin,...(preview?{preview:'1'}:{})}))url.searchParams.set(k,v);popup=window.open(beginnerSpeechURL(url,s),'buddy-request-'+nonce);if(!popup)notify('Allow the speaking window and try again.');};
 window.addEventListener('message',e=>{const s=getState(),a=buddyState(s).active,f=friend();if(!a||!f||!helpReceipt(e,{popup,nonce,slot:String(s.backpack?.slot),place:a.id,friend:f.name,preview}))return;if(answerBuddyRequest(s,a.id,a.friend)){nonce='';save();last='';onSpoken();}});
 card.querySelector('[data-build]').onclick=()=>{document.querySelector('#build').click();document.querySelector('[data-blueprint="family"]')?.click();notify('Make a little house with walls and a roof. Then meet your friend at the door.');};
 card.querySelector('[data-home]').onclick=()=>{const s=getState(),home=buddyHomes(s).sort((a,b)=>Math.hypot(a.x-s.hero.x,a.y-s.hero.y)-Math.hypot(b.x-s.hero.x,b.y-s.hero.y))[0];if(home)navigate(route(s,s.hero,{x:home.x,y:home.y}));};
 return{startSpeaking(){card.querySelector('[data-talk]').onclick();return !!popup&&!popup.closed;},busy:()=>!!popup&&!popup.closed,visible:()=>!card.hidden,resting:()=>effect?.kind==='care-rest'&&effect.life>0,
 hit(mx,my,point,z){if(card.hidden)return false;const s=getState(),p=point(s.fox.x,s.fox.y);if(Math.abs(mx-p.x-20*z)>18*z||Math.abs(my-p.y+80*z)>18*z)return false;document.querySelector('[aria-controls="panel-adventure"]')?.click();card.scrollIntoView({block:'nearest'});return true;},
 update(dt){if(popup?.closed){popup=null;nonce='';}const s=getState(),context=getContext(),q=buddyState(s);if(effect&&context.active)effect.life=Math.max(0,effect.life-dt);if(effect?.life===0)effect=null;
  stepBuddyWait(s,dt,context.active&&!popup);let f=friend();
  if(q.active&&(!f||!speakingMomentFriend(q.active.id)&&(s.spiritParty?.follower||'spirit-cloud-fox')!==q.active.friend)){popup?.close();popup=null;nonce='';skipBuddyRequest(s);save();onDefer();}
  if(autoOffer&&!q.active&&context.safe){const candidate=requestForBuddy(s,f?.id);if(candidate&&beginBuddyRequest(s,candidate.id,f.id)){save();notify(f.name+': '+candidate.opening);last='';}}
  const a=q.active,r=request();f=friend();
  if(a?.phase==='work'&&!popup?.closed&&popup){card.hidden=true;return;}
  if(a?.phase==='work'&&context.active&&f&&r){
   if(a.id==='care-house'){const home=buddyHomes(s).find(h=>Math.hypot(s.hero.x-h.x,s.hero.y-h.y)<=2||s.homestead?.location?.id===h.id);if(home&&finishBuddyHouse(s,home.id)){notify(f.name+': '+r.thanks);save();last='';}}
   else if(!a.id.startsWith('moment-')){const kind=finishBuddyRequest(s);if(kind){effect={kind,life:3};notify(f.name+': '+r.thanks);save();last='';}}
  }
  card.hidden=!q.active||!context.safe;const story=document.querySelector('.home-adventure');if(story)story.hidden=!!q.active||!!s.islandTasks?.active||!document.querySelector('.island-task:not(.buddy-request)')?.hidden;if(card.hidden)return;
  const portrait=card.querySelector('[data-visitor]');portrait.hidden=!f?.image;if(f?.image){portrait.src=f.image;portrait.alt=f.name;if(portrait.style){portrait.style.borderRadius='16px';portrait.style.objectFit='cover';}}
  const signature=q.active.id+'|'+q.active.phase+'|'+f?.id+'|'+buddyHomes(s).length;if(signature===last)return;last=signature;
  card.querySelector('h3').textContent=(q.active.phase==='talk'?'! ':'Your promise · ')+f.name+' · '+r.name;card.querySelector('p').textContent=q.active.phase==='talk'?r.opening:r.action;
  card.querySelector('[data-preview]').hidden=!preview||q.active.phase!=='talk';card.querySelector('[data-talk]').textContent='Talk to '+f.name;card.querySelector('[data-talk]').hidden=q.active.phase!=='talk';card.querySelector('[data-build]').hidden=q.active.phase!=='work'||q.active.id!=='care-house';card.querySelector('[data-home]').hidden=q.active.phase!=='work'||!buddyHomes(s).length;
  momentAction.hidden=q.active.phase!=='work'||!r.id.startsWith('moment-');momentAction.textContent=r.action;
 },draw(c,point,z){const s=getState(),p=point(s.fox.x,s.fox.y);if(!card.hidden){c.save();c.fillStyle='#735b29';c.strokeStyle='#ffdc82';c.lineWidth=2*z;c.beginPath();c.arc(p.x+20*z,p.y-80*z,11*z,0,Math.PI*2);c.fill();c.stroke();c.fillStyle='#ffe4a4';c.font=`bold ${17*z}px Inter, Noto Sans TC, sans-serif`;c.textAlign='center';c.fillText('!',p.x+20*z,p.y-74*z);c.restore();}if(!effect)return;
  c.save();if(effect.kind.startsWith('moment-')){const icon=({'moment-map':'🗺️','moment-mittens':'🧤','moment-parcel':'📦','moment-scarf':'🧣','moment-boots':'🥾','moment-paint':'☀️','moment-flag':'🚩','moment-cart':'🛒'})[effect.kind]||'✓',t=1-effect.life/3;c.globalAlpha=Math.min(1,effect.life);c.font=`${34*z}px Inter, Noto Sans TC, sans-serif`;c.textAlign='center';c.fillText(icon,p.x+(effect.kind==='moment-cart'?t*90:20)*z,p.y-50*z-Math.sin(t*Math.PI)*25*z);}
  else if(effect.kind==='care-snack'){const t=1-effect.life/3,start=point(s.hero.x,s.hero.y,35),x=start.x+(p.x-start.x)*Math.min(1,t*3),y=start.y+(p.y-30*z-start.y)*Math.min(1,t*3);c.fillStyle='#be5d3b';c.beginPath();c.ellipse(x,y,8*z,7*z,0,0,Math.PI*2);c.fill();c.fillStyle='#f2ab73';c.beginPath();c.ellipse(x-2*z,y-2*z,2*z,3*z,.2,0,Math.PI*2);c.fill();c.strokeStyle='#446743';c.lineWidth=2*z;c.beginPath();c.moveTo(x,y-5*z);c.lineTo(x+3*z,y-11*z);c.stroke();}else{c.fillStyle='#fff2bb';c.font=`600 ${15*z}px Georgia`;c.fillText('z z',p.x+16*z,p.y-65*z-(3-effect.life)*4*z);}c.restore();}
 };
}
