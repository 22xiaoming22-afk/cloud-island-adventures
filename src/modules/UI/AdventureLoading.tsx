'use client';
import {useEffect,useState} from 'react';
import styles from './AdventureLoading.module.css';
const messages={
 login:'正在確認登入…', device:'正在確認這台裝置的登入狀態…',
 mode:'正在確認存檔方式…', progress:'正在讀取你的冒險進度…',
 island:'正在開啟空島…', palace:'正在開啟天空宮殿…', access:'正在確認冒險資格…',
} as const;

// A fetch for a session or a JS module has no observable byte total.
export function EstimatedLoadPercent({start=0,limit=90}:{start?:number;limit?:number}){
 const [value,setValue]=useState(start);
 useEffect(()=>{
  const began=performance.now();
  const timer=window.setInterval(()=>{
   const elapsed=performance.now()-began;
   setValue(Math.floor(start+(limit-start)*elapsed/(elapsed+4000)));
  },500);
  return ()=>window.clearInterval(timer);
 },[start,limit]);
 return <b className={styles.percent} aria-live="off">≈ {value}%</b>;
}

// Consecutive checks share one deadline, but unrelated visits start fresh.
let since:number|null=null, users=0, reset:number|undefined;
export function AdventureLoading({step='progress',inline=false}:{step?:keyof typeof messages;inline?:boolean}){
 const [visible,show]=useState(false);
 useEffect(()=>{
  window.clearTimeout(reset);
  since??=performance.now();users++;
  const timer=window.setTimeout(()=>show(true),Math.max(0,1000-(performance.now()-since)));
  return ()=>{window.clearTimeout(timer);if(--users===0)reset=window.setTimeout(()=>{since=null;},0);};
 },[]);
 if(!visible)return null;
 return <div lang="zh-Hant" className={inline?styles.inline:styles.wait} role="status"><span>{messages[step]} <EstimatedLoadPercent/></span></div>;
}
