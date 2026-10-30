'use client';
import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {loadActiveSlot} from '@/modules/Save/storage';
import {chineseAssistanceEnabled} from '@/modules/Save/languageAssistance';
import styles from './ChineseMissionHelp.module.css';
type Clip={url:string;text:string;seconds:number};
const PREFIX='/assets/cultivation/speech-zh-TW-v1/';
const EVENT='game-narration-interrupt';
const subscribe=(notify:()=>void)=>{window.addEventListener('storage',notify);window.addEventListener('game-language-preference',notify);return()=>{window.removeEventListener('storage',notify);window.removeEventListener('game-language-preference',notify);};};
type Props={slot?:string;prompt:string;opening?:string;voiceState?:string;onPause?:()=>void;onSupport?:(kind:'hint')=>void;volume?:number;preview?:boolean};
export function ChineseMissionHelp({slot,prompt,opening='',voiceState,onPause,onSupport,volume=.8,preview=false}:Props){
 const enabled=useSyncExternalStore(subscribe,()=>preview&&new URLSearchParams(location.search).get('chinese')==='1'||chineseAssistanceEnabled(slot||String(loadActiveSlot())),()=>false);
 return enabled?<ChinesePlayback key={prompt+'\n'+opening} prompt={prompt} opening={opening} voiceState={voiceState} onPause={onPause} onSupport={onSupport} volume={volume}/>:null;
}
function ChinesePlayback({prompt,opening='',voiceState,onPause,onSupport,volume=.8}:Omit<Props,'slot'|'preview'>){
 const [clips,setClips]=useState<Clip[]|null>(null),[status,setStatus]=useState(''),[open,setOpen]=useState(false),[playing,setPlaying]=useState(false);
 const stopRef=useRef<null|(()=>void)>(null);
 const finish=(message='')=>{stopRef.current?.();stopRef.current=null;setPlaying(false);setStatus(message);};
 useEffect(()=>{const controller=new AbortController();void fetch(PREFIX+'manifest.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{
  const sequence=[...new Set([opening,prompt].filter(Boolean))].map(text=>data.entries?.[text]);
  if(sequence.some(c=>!c||typeof c.text!=='string'||!/[\u3400-\u9fff]/u.test(c.text)||!new RegExp('^'+PREFIX+'[a-f0-9]{24}\\.wav$').test(c.url)||!Number.isFinite(c.seconds)||c.seconds<=0))throw Error();
  if(!controller.signal.aborted)setClips(sequence);
 }).catch(()=>{if(!controller.signal.aborted)setStatus('這題的中文語音暫時無法播放，英文仍可使用。');});return()=>{controller.abort();stopRef.current?.();};},[opening,prompt]);
 useEffect(()=>{if(voiceState&&['connecting','speaking','listening','thinking','complete'].includes(voiceState))document.dispatchEvent(new Event(EVENT));},[voiceState]);
 useEffect(()=>{const stop=()=>{const active=!!stopRef.current;stopRef.current?.();stopRef.current=null;setPlaying(false);if(active)setStatus('中文提示已停止，麥克風沒有開啟。');};const hide=()=>{if(document.hidden)stop();};document.addEventListener(EVENT,stop);document.addEventListener('visibilitychange',hide);return()=>{document.removeEventListener(EVENT,stop);document.removeEventListener('visibilitychange',hide);stop();};},[]);
 function play(){
  if(playing){finish();return;}if(!clips)return;
  onPause?.();onSupport?.('hint');document.dispatchEvent(new Event(EVENT));setOpen(true);setPlaying(true);setStatus('正在播放中文・麥克風已暫停');
  let index=0,cancelled=false,timer:ReturnType<typeof setTimeout>|undefined;const audio=document.createElement('audio');audio.volume=Math.max(0,Math.min(1,volume));
  const stop=()=>{cancelled=true;clearTimeout(timer);audio.pause();audio.onended=null;audio.onerror=null;audio.removeAttribute('src');};stopRef.current=stop;
  const next=()=>{clearTimeout(timer);if(cancelled)return;const clip=clips![index++];if(!clip){finish('可以重聽英文，再用英文回答。');return;}audio.src=clip.url;timer=setTimeout(()=>finish('聲音沒有播完，請再試一次。'),clip.seconds*1000+6000);void audio.play().catch(()=>{if(!cancelled)finish('聲音無法播放，請再試一次。');});};
  audio.onended=next;audio.onerror=()=>{if(!cancelled)finish('聲音無法播放，請再試一次。');};next();
 }
 return <section className={styles.card} lang="zh-Hant" aria-label="中文輔助" data-chinese-help>
  <button className={styles.button} type="button" disabled={!clips||voiceState==='thinking'||voiceState==='connecting'||voiceState==='complete'} onClick={play}><span aria-hidden="true">{playing?'■':'中'}</span><strong>{playing?'停止中文提示':'聽中文提示'}</strong><small>想聽懂這一題時，點這裡</small></button>
  {open&&clips&&<div className={styles.copy}>{clips.map((c,i)=><p key={c.url}><small>{i===0&&clips.length>1?'發生什麼事':'這題在問'}</small>{c.text}</p>)}<span>先聽懂，再用英文說說看。不用一字不差。</span></div>}
  <p className={styles.status} role="status">{status||(!clips?'正在準備中文語音…':'中文只會在你點選時播放。')}</p>
 </section>;
}
