import {realmPhrase} from './realmPhrases.mjs';
import {REALM_FRIENDS} from '../cave/realmContent.mjs';
export function mountRealmCards({state,answer,onClose}){
 const titleID='realm-phrase-'+document.querySelectorAll('.realm-phrase-cards').length;const dialog=document.createElement('dialog');dialog.className='realm-phrase-cards';dialog.setAttribute('aria-labelledby',titleID);
 dialog.innerHTML='<small></small><h2 id="realm-phrase-title"></h2><p class="realm-prompt"></p><div class="realm-choices"></div><p role="status" aria-live="polite"></p><button type="button" class="realm-close">Back to the map</button>';
 dialog.style.cssText='width:min(32rem,90vw);max-height:85dvh;overflow:auto;padding:24px;border:2px solid #a89057;border-radius:16px;background:#202425;color:#fff;font-size:20px;line-height:1.4';dialog.querySelector('h2').id=titleID;document.body.append(dialog);
 const choices=dialog.querySelector('.realm-choices'),note=dialog.querySelector('[role=status]'),close=dialog.querySelector('.realm-close');
 const examples={
  'mist-trail':['Follow the blue flowers slowly and stay together.','/assets/cultivation/speech-mini-v1/74d704ca1ac614b3a8e5f98c.wav'],
  'waterfall-garden':['Fill the jug at the shallow edge, then water the flowers.','/assets/cultivation/speech-mini-v1/571c09aa9ca9507ce973b4a3.wav'],
  'sky-seals':['Touch the sun, then the moon, then the star.','/assets/cultivation/speech-mini-v1/1f34178a9cc93135c8fdbc43.wav']};
 const hear=document.createElement('button');hear.type='button';hear.hidden=true;hear.textContent='Listen to the plan';close.before(hear);
 let sample=null;hear.onclick=()=>{if(!scene)return;const [line,url]=examples[scene];note.textContent=line;sample?.pause();sample=new Audio(url);void sample.play().catch(()=>{note.textContent=line+' (Audio unavailable.)';});};
 let busy=false,scene=null;close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>{scene=null;sample?.pause();sample=null;hear.hidden=true;onClose?.();});
 const paint=()=>{const id=scene,q=realmPhrase(state(),id);if(!q)return;const n=state().realmPhraseBook[id].count;
  dialog.querySelector('h2').textContent=REALM_FRIENDS[id].name;dialog.querySelector('small').textContent=n<2?'Make a plan · '+(n+1)+' of 2':'More practice';
  dialog.querySelector('.realm-prompt').textContent=q.prompt;choices.replaceChildren();note.textContent='';
  q.choices.forEach((label,i)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='display:block;width:100%;min-height:48px;text-align:left;margin:8px 0;font-size:1.1rem';choices.append(b);
   b.onclick=async()=>{if(busy)return;busy=true;const initial=state().realmProgress?.runs?.[id]?.phase;try{const reason=await answer(id,q.id,i);if(!dialog.open||scene!==id)return;if(reason){note.textContent=reason==='wrong_answer'?q.clue:'Please close the question and check your progress.';return;}
    if(initial==='talk'&&state().realmProgress?.runs?.[id]?.phase==='work'){choices.replaceChildren();hear.hidden=false;dialog.querySelector('.realm-prompt').textContent='Your plan is ready!';note.textContent='Follow the map to finish your mission.';close.focus();}else{paint();choices.querySelector('button')?.focus();note.textContent='That’s right!';}
   }finally{busy=false;}};
  });
 };
 return {open(id){if(dialog.open||!realmPhrase(state(),id))return;scene=id;paint();dialog.showModal();},destroy(){dialog.remove();},active:()=>dialog.open,close(){if(dialog.open)dialog.close();}};
}
