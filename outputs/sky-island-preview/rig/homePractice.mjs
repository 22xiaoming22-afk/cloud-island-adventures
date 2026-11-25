import {TRAIL_REVIEW_CATALOG as catalog} from './trailReviewCatalog.mjs';
import {recordings} from './trailReviewUI.mjs';
import {readPlayVocabulary,notePlayWord} from './playVocabulary.mjs';

const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};

export function homeChinese(online,slot){
 if(!online)return read('pokemon-adventure-save-v2-slot-'+slot,null)?.settings?.chineseAssistance===true;
 try{return sessionStorage.getItem('skysprig.phrase.chinese')!=='off';}catch{return true;}
}

function recentWords(scope){
 if(!scope)return [];
 const practiced=Object.keys(readPlayVocabulary(scope)).reverse();
 const preview=read('skysprig.lantern-review.preview.v1:'+scope,[]);
 const exposure=read('skysprig.online-trail.v1:'+scope,{});
 const words=[...practiced,...(Array.isArray(preview)?preview.slice().reverse():[]),...Object.keys(exposure.words||{})];
 return [...new Set(words)].filter(w=>Object.hasOwn(catalog.words,w));
}

export function mountHomePractice(getState,connectedScope){
 const scopeFor=()=>document.documentElement.dataset.parentSessionPaused==='true'?'':connectedScope?connectedScope():String(getState().backpack?.slot||'1');
 const dialog=document.createElement('dialog');dialog.className='home-practice';
 dialog.innerHTML='<header><img src="/assets/room/companions/cloud-fox-v2.png" alt=""><h2></h2><button data-close type="button" aria-label="Close">×</button></header><p data-hint></p><button data-hear type="button"></button><div class="home-answers"></div><p role="status"></p><button data-done type="button" hidden></button>';
 document.body.append(dialog);
 const el=s=>dialog.querySelector(s),feedback=el('[role=status]'),choices=el('.home-answers');
 const voice=recordings(message=>{if(message)feedback.textContent=label('Tap to listen again.','點喇叭再聽一次。');});
 const label=(en,zh)=>homeChinese(!!connectedScope,getState().backpack?.slot||'1')?en+' · '+zh:en;
 let last=[],activeScope='',after=null,target='',tried=false;
 const close=()=>{voice.stop();dialog.close();after=null;};
 document.addEventListener('parent-session-state',event=>{if(event.detail?.paused&&dialog.open)close();});
 el('[data-close]').onclick=close;
 dialog.addEventListener('cancel',()=>{voice.stop();after=null;});
 el('[data-hear]').onclick=()=>voice.play(catalog.words[target].audio);
 el('[data-done]').onclick=()=>{const fn=after;close();fn?.();};
 function open(complete){
  if(dialog.open)return true;
  const scope=scopeFor(),known=recentWords(scope);
  if(scope!==activeScope){last=[];activeScope=scope;}
  if(known.length<2)return false;
  const pool=known.slice(0,8);
  target=pool.find(w=>!last.includes(w))||pool[0];
  last=[target,...last.filter(w=>w!==target)].slice(0,Math.min(pool.length-1,7));
  const options=known.filter(w=>w!==target).slice(0,2);
  options.splice(Math.floor(Math.random()*(options.length+1)),0,target);
  after=complete;tried=false;
  el('h2').textContent=label('Help Cloud Fox','幫幫雲狐');
  el('[data-hint]').textContent=label('Listen. Pick a picture.','聽一聽，選一張圖。');
  el('[data-hear]').textContent=label('🔊 Listen','再聽一次');
  el('[data-done]').textContent=label('Continue →','繼續');el('[data-done]').hidden=true;
  choices.replaceChildren();feedback.textContent='';
  for(const [i,word] of options.entries()){
   const opt=document.createElement('button'),img=new Image();img.src=catalog.words[word].image;img.alt='';
   opt.setAttribute('aria-label',label('Picture '+(i+1),'圖片 '+(i+1)));opt.append(img);
   opt.onclick=()=>{
    if(scope!==scopeFor()){close();return;}
    if(word!==target){if(!tried)notePlayWord(scope,target,'miss');tried=true;opt.disabled=true;feedback.textContent=label('Listen again. Try another picture.','再聽一次，試試另一張圖。');void voice.play(catalog.words[target].audio);return;}
    notePlayWord(scope,target,'right');for(const b of choices.children)b.disabled=true;
    opt.classList.add('found');feedback.textContent=label('✓ '+target,catalog.words[target].zh);
    el('[data-done]').hidden=false;
   };choices.append(opt);
  }
  dialog.showModal();voice.prime();void voice.play(catalog.words[target].audio);return true;
 }
 return {open,available:()=>recentWords(scopeFor()).length>=2};
}
