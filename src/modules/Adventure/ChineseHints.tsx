'use client';

import {useSyncExternalStore} from 'react';

const key='skysprig.phrase.chinese';
const event='phrase-language';
let memory:boolean|undefined;
function read(){
 if(memory!==undefined)return memory;
 try{return sessionStorage.getItem(key)!=='off';}catch{return true;}
}
function subscribe(notify:()=>void){
 window.addEventListener(event,notify);
 return()=>window.removeEventListener(event,notify);
}
export function useChineseHints(){
 const enabled=useSyncExternalStore(subscribe,read,()=>true);
 return [enabled,setChineseHints] as const;
}
function setChineseHints(enabled:boolean){
 memory=enabled;
 try{sessionStorage.setItem(key,enabled?'on':'off');}catch{}
 window.dispatchEvent(new Event(event));
}
export function bilingual(enabled:boolean,english:string,chinese:string){
 return enabled?<>{english} <span lang="zh-Hant">· {chinese}</span></>:english;
}
export function ChineseHintsSwitch({enabled,onChange}:{enabled:boolean;onChange:(next:boolean)=>void}){
 return <button type="button" role="switch" aria-checked={enabled} aria-label="Chinese hints · 中文提示" onClick={()=>onChange(!enabled)}>
  {bilingual(true,'Chinese hints: '+(enabled?'On':'Off'),'中文提示：'+(enabled?'開':'關'))}
 </button>;
}
