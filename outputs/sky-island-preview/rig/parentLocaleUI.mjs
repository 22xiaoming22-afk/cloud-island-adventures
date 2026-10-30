import {readParentLanguage,rememberParentLanguage} from './parentLanguage.mjs';
import {parentText} from './parentTranslations.mjs';

// Translate text in place: keep live controls, event handlers and all save values.
export function createParentTranslator(root,trigger){
 const texts=new WeakMap(),attributes=new WeakMap();
 function render(source,current,language){return parentText(source?.rendered===current?source.original:current,language);}
 function visit(node,language){
  if(node.nodeType===3){const current=node.data,previous=texts.get(node),original=previous?.rendered===current?previous.original:current,next=render(previous,current,language);texts.set(node,{original,rendered:next});if(current!==next)node.data=next;return;}
  if(node.nodeType!==1||node.hasAttribute('data-parent-locale-ignore')||['SCRIPT','STYLE','TEXTAREA'].includes(node.tagName))return;
  let saved=attributes.get(node);if(!saved){saved=new Map();attributes.set(node,saved);}
  for(const name of ['aria-label','title','placeholder'])if(node.hasAttribute(name)){const current=node.getAttribute(name),previous=saved.get(name),original=previous?.rendered===current?previous.original:current,next=render(previous,current,language);saved.set(name,{original,rendered:next});if(current!==next)node.setAttribute(name,next);}
  for(const child of [...node.childNodes])visit(child,language);
 }
 return language=>{visit(root,language);if(trigger)visit(trigger,language);root.lang=language;};
}
export function mountParentLocale(root,header,trigger){
 let storage;try{storage=window.localStorage;}catch{}
 let language=readParentLanguage(storage,window.location.search),queued=false,destroyed=false;
 const row=document.createElement('div');row.className='parent-language-row';
 const toolbar=document.createElement('div');toolbar.className='parent-language-switch';toolbar.setAttribute('role','group');toolbar.setAttribute('data-parent-locale-ignore','');
 const note=document.createElement('small');note.className='parent-language-storage-note';note.setAttribute('data-parent-locale-ignore','');note.setAttribute('role','status');note.hidden=true;
 const badge=header.querySelector('.parent-slot-badge');if(badge)row.append(badge);row.append(toolbar);header.insertBefore(row,header.querySelector('p'));header.append(note);
 const buttons=new Map();for(const[id,label]of [['zh-Hant','繁體中文'],['en','English']]){const button=document.createElement('button');button.type='button';button.textContent=label;button.lang=id;button.onclick=()=>setLanguage(id,true);buttons.set(id,button);toolbar.append(button);}
 const translate=createParentTranslator(root,trigger);
 const options={subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','title','placeholder']};
 const observer=new MutationObserver(()=>{if(queued||destroyed)return;queued=true;queueMicrotask(()=>{queued=false;if(!destroyed)update();});});
 function update(){
  observer.disconnect();translate(language);toolbar.setAttribute('aria-label',language==='en'?'Interface language':'介面語言');
  for(const[id,button]of buttons)button.setAttribute('aria-pressed',String(id===language));
  const link=root.querySelector('.parent-language-card a');if(link){const url=new URL(link.href);url.searchParams.set('parent-lang',language);if(link.href!==url.href)link.href=url.href;}
  if(!note.hidden)note.textContent=language==='en'?'Language changed for this visit only. Browser storage is unavailable.':'已切換本次介面語言；瀏覽器無法記住設定。';
  observer.observe(root,options);
 }
 function setLanguage(next,persist=false){if(!['zh-Hant','en'].includes(next))return;language=next;if(persist){note.hidden=rememberParentLanguage(storage,next);if(new URLSearchParams(window.location.search).has('parent-lang')){const url=new URL(window.location.href);url.searchParams.set('parent-lang',next);window.history.replaceState(null,'',url);}}update();}
 update();return {setLanguage,get language(){return language;},destroy(){destroyed=true;observer.disconnect();}};
}
