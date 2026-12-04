import {navigationCopy,answerCopy} from './reviewedInterfaceCopy.mjs';

// Translate complete, authored labels only. Keep the English text in place for
// playback, keyboard commands and existing event handlers.
const displayElements='button,a,label,summary,h1,h2,h3,h4,p,small,strong,span,li,figcaption,dt,dd,output,blockquote';
const ignore='[data-copy-skip],input,textarea,select,canvas,svg,[contenteditable="true"],[data-player-name],.performance-hud,.hero-nameplate,.player-nameplate,.speakable-word';
const answers='[data-answer-choice],[data-word],.cultivation-choice-grid,[data-choices],.home-answers,[data-furniture-word],[data-result],[role="option"]';
const attr='data-zh-copy';
const normalize=str=>str.trim().replace(/\s+/g,' ');
const own=(map,key)=>Object.hasOwn(map,key)?map[key]:'';
function chineseOn(){
 try{return sessionStorage.getItem('skysprig.phrase.chinese')!=='off';}
 catch{return false;}
}
function exclude(el){return el.closest(ignore)||el.closest(answers);}
export function mountReviewedCopy(root){
 if(!root)return ()=>{};
 const style=document.createElement('style');
 // An attribute-backed text annotation keeps state comparisons and React-owned
 // child nodes intact. Hidden panels inherit their normal visibility.
 style.textContent='['+attr+']::after{content:" · " attr('+attr+');font:inherit;white-space:normal;letter-spacing:normal}';
 document.head.append(style);
 const pending=new Set();let frame=0,enabled=chineseOn();
 function update(el){
  const clear=()=>{if(el.hasAttribute(attr))el.removeAttribute(attr);};
  if(!enabled||!el.matches(displayElements)||exclude(el)||el.closest('[lang="zh-Hant"]:not(html):not(body)')){clear();return;}
  // A label that already contains translated text (or a composed control) owns
  // its own layout. Never annotate an ancestor as well as its label.
  if(el.childElementCount){clear();return;}
  const english=normalize(el.textContent||'');
  const zh=own(navigationCopy,english)||(el.closest('[data-reviewed-answer]')?own(answerCopy,english):'');
  if(zh&&zh!==english&&!(el.parentElement?.querySelector(':scope > [lang^="zh"]'))){
   if(el.getAttribute(attr)!==zh)el.setAttribute(attr,zh);
  }else clear();
 }
 function known(el){
  if(el.childElementCount)return false;
  const en=normalize(el.textContent||'');
  return Object.hasOwn(navigationCopy,en)||Object.hasOwn(answerCopy,en);
 }
 function scan(node){
  if(!node.isConnected)return;
  update(node);
  if(exclude(node))return;
  for(const el of node.querySelectorAll(displayElements))update(el);
 }
 function schedule(node){
  if(!node||!root.contains(node)||pending.has(node))return;
  pending.add(node);
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;const batch=[...pending];pending.clear();for(const el of batch)scan(el);});
 }
 function reset(){enabled=chineseOn();pending.clear();schedule(root);}
 const observer=new MutationObserver(records=>{
  if(!enabled)return;
  for(const record of records){
   const el=record.target.nodeType===1?record.target:record.target.parentElement;
   if(!el||el.closest('canvas,svg,style,script,.performance-hud'))continue;
   if(record.type==='characterData'){if(el.hasAttribute(attr)||el.matches(displayElements)&&known(el))schedule(el);continue;}
   if(record.type==='attributes'||el.hasAttribute(attr))schedule(el);
   for(const child of record.addedNodes){
    if(child.nodeType===1)schedule(child);
    else if(child.nodeType===3&&el.matches(displayElements)&&known(el))schedule(el);
   }
  }
 });
 observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['data-reviewed-answer']});
 window.addEventListener('game-language-preference',reset);
 window.addEventListener('phrase-language',reset);
 reset();
 return ()=>{observer.disconnect();window.removeEventListener('game-language-preference',reset);window.removeEventListener('phrase-language',reset);cancelAnimationFrame(frame);pending.clear();for(const el of root.querySelectorAll('['+attr+']'))el.removeAttribute(attr);style.remove();};
}
