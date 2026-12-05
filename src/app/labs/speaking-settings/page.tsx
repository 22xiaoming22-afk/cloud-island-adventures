"use client";
import {PlaytimeSetting} from '@/modules/Operations/PlaytimeSetting';
import {isAccountGame} from '@/modules/Save/accountGame';

import {useState,useSyncExternalStore} from 'react';
import Link from 'next/link';
import {loadActiveSlot,loadSave,type SaveSlot} from '@/modules/Save/storage';
import {saveSpeakingPreference} from '@/modules/Save/speakingPreference';
import {SpeakingLevelControl} from '@/modules/Speaking/SpeakingLevelControl';
import {chineseAssistanceEnabled,saveChineseAssistance} from '@/modules/Save/languageAssistance';
import {readParentLanguage,rememberParentLanguage,type ParentLanguage} from '@/modules/UI/parentLanguage';
import styles from './settings.module.css';

const subscribe=()=>()=>{};
const requestedSlot=():SaveSlot=>{if(isAccountGame())return 1;const q=new URLSearchParams(location.search).get('slot');return q==='test'?'test':q&&['1','2','3'].includes(q)?Number(q) as SaveSlot:loadActiveSlot();};
function browserStorage(){try{return window.localStorage;}catch{return undefined;}}
const messages={
 saved:['已儲存。兩邊下一個任務會使用這個難度，正在進行的對話不會中途換題。','Saved. The next task in both worlds will use this level. A conversation already in progress will not change.'],
 levelError:['尚無可用存檔，或無法儲存。請先從主選單建立／恢復這個 Slot；原進度未更動。','No usable save, or storage is unavailable. Create or restore this slot from the main menu first. Previous progress is unchanged.'],
 chineseOn:['已開啟中文輔助。孩子可自行點選中文提示，不會自動播放。','Chinese help is on. Children can tap for a Chinese hint; it never plays automatically.'],
 chineseOff:['已關閉中文輔助。英文題目與原本進度保留。','Chinese help is off. English tasks and previous progress stay.'],
 helpError:['無法儲存，原進度未更動。請先建立／恢復這個 Slot。','Could not save. Previous progress is unchanged. Create or restore this slot first.'],
} as const;
type Message=keyof typeof messages|'';

export default function SpeakingSettings(){const ready=useSyncExternalStore(subscribe,()=>true,()=>false);return ready?<Settings/>:<main>載入家長設定 / Loading parent settings…</main>;}
function Settings(){
 const [slot,setSlot]=useState<SaveSlot>(requestedSlot),[level,setLevel]=useState(()=>loadSave(slot).settings.speakingLevel??1),[message,setMessage]=useState<Message>('');
 const [chinese,setChinese]=useState(()=>chineseAssistanceEnabled(String(slot)));
 const [language,setLanguage]=useState<ParentLanguage>(()=>readParentLanguage(browserStorage(),location.search)),[temporary,setTemporary]=useState(false);
 const english=language==='en';
 return <main className={styles.page} lang={language}>
  <header className={styles.header}><Link href="/play">{english?'← Main menu':'← 主選單'}</Link><div className={styles.language} role="group" aria-label={english?'Interface language':'介面語言'}>
   {(['zh-Hant','en'] as const).map(id=><button key={id} type="button" lang={id} aria-pressed={id===language} onClick={()=>{setLanguage(id);setTemporary(!rememberParentLanguage(browserStorage(),id));const url=new URL(location.href);url.searchParams.set('parent-lang',id);history.replaceState(null,'',url);}}>{id==='en'?'English':'繁體中文'}</button>)}
  </div></header>
  {isAccountGame()&&<PlaytimeSetting english={english}/>}
  {temporary&&<p role="status">{english?'Language changed for this visit only. Browser storage is unavailable.':'已切換本次介面語言；瀏覽器無法記住設定。'}</p>}
  <p className={styles.eyebrow}>{english?'FAMILY SETTINGS':'家長專區'}</p><h1>{english?'Learning & language':'學習與語言'}</h1>
  <p className={styles.intro}>{english?'Choose the support that suits your child. Interface language does not change their speaking level or Chinese voice help.':'選擇適合孩子的輔助。介面語言不會改變口說難度或中文語音輔助。'}</p>
  {!isAccountGame()&&<div className={styles.slot}><label htmlFor="level-slot">{english?'Save slot':'選擇存檔'}</label><select id="level-slot" value={String(slot)} onChange={e=>{const next=e.target.value==='test'?'test':Number(e.target.value) as SaveSlot;setSlot(next);setLevel(loadSave(next).settings.speakingLevel??1);setChinese(chineseAssistanceEnabled(String(next)));setMessage('');}}>{['1','2','3','test'].map(id=><option key={id} value={id}>{id==='test'?'Parent Test':`Slot ${id}`}</option>)}</select></div>}
  <SpeakingLevelControl language={language} value={level} onChange={next=>{try{saveSpeakingPreference(String(slot),next);setLevel(next);setMessage('saved');}catch{setMessage('levelError');}}}/>
  <section className={styles.help}><label><input type="checkbox" role="switch" checked={chinese} onChange={e=>{try{saveChineseAssistance(String(slot),e.target.checked);setChinese(e.target.checked);setMessage(e.target.checked?'chineseOn':'chineseOff');}catch{setMessage('helpError');}}}/>{english?'Chinese voice help':'中文語音輔助'}</label><p>{english?'Explains the scene and question when needed. Answers remain in English. Each child has a separate setting. The microphone pauses while a hint plays.':'需要時解釋情境與問題，不取代英文回答。每個孩子的設定分開儲存；播放提示時會暫停收音。'}</p></section>
  <p role="status" className={styles.status}>{message?messages[message][english?1:0]:''}</p><p className={styles.footnote}>{english?'Pictures, characters, and rewards stay with the original tasks. Changing the level does not clear completed tasks.':'圖片、角色與獎勵沿用原本任務。切換難度不會清除已完成的任務。'}</p>
 </main>;
}
