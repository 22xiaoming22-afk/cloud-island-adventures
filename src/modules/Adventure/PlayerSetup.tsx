'use client';
import {isAccountGame} from '@/modules/Save/accountGame';

import {useState,useSyncExternalStore,useEffect,useRef,type FormEvent} from 'react';
import {createAdventureRig} from '@/modules/Room/adventureRig';
import {cloudhavenEntrySlots,entrySaveSlot} from './cloudhavenEntry';
import {readPlayerProfile,savePlayerProfile,type SaveData,type SaveSlot} from '@/modules/Save/storage';
import {normalizePlayerProfile,validPlayerName,type PlayerGender,type PlayerProfile} from '@/modules/Save/playerProfile';
import styles from './PlayerSetup.module.css';

const subscribe=(notify:()=>void)=>{window.addEventListener('storage',notify);window.addEventListener('focus',notify);return()=>{window.removeEventListener('storage',notify);window.removeEventListener('focus',notify);};};
const unavailable=JSON.stringify(['1','2','3','test'].map(slot=>({slot,state:'unavailable',player:null})));
function snapshot(){try{return JSON.stringify(cloudhavenEntrySlots(localStorage).map(row=>({...row,player:readPlayerProfile(entrySaveSlot(row.slot))})));}catch{return unavailable;}}
type Row={slot:string;state:string;player:PlayerProfile|null};
type Props={slot:SaveSlot;showSlots?:boolean;onComplete:(slot:SaveSlot,save:SaveData)=>void;onBack?:()=>void;onHelp?:()=>void};
export function PlayerSetup({slot,showSlots=true,onComplete,onBack,onHelp}:Props){
 const [selected,setSelected]=useState(slot);
 const rows=JSON.parse(useSyncExternalStore(subscribe,snapshot,()=>unavailable)) as Row[];
 const current=rows.find(row=>row.slot===String(selected));
 return <main className={styles.page}><section className={styles.card} aria-labelledby="player-setup-title">
  <header><p className={styles.eyebrow}>YOUR ADVENTURE STARTS HERE</p><h1 id="player-setup-title">Create your hero</h1><p>Choose your hero. Pick a nickname.</p></header>
  {showSlots&&!isAccountGame()&&<><div className={styles.slots} role="group" aria-label="Choose your save">{rows.filter(row=>row.slot!=='test').map(row=><button type="button" key={row.slot} aria-pressed={String(selected)===row.slot} disabled={['damaged','unavailable'].includes(row.state)} onClick={()=>setSelected(entrySaveSlot(row.slot))}><strong>Slot {row.slot}</strong><span>{row.player?.name||(row.state==='empty'?'New adventure':row.state==='ready'?'Keep your adventure':'Ask a grown-up')}</span></button>)}</div><details className={styles.parents}><summary>For grown-ups</summary><button type="button" disabled={['damaged','unavailable'].includes(rows.find(row=>row.slot==='test')?.state||'unavailable')} onClick={()=>setSelected('test')}>Use Parent Test</button>{onHelp&&<button type="button" onClick={onHelp}>Settings &amp; save backups</button>}</details></>}
  <HeroSetupForm key={selected} slot={selected} initial={normalizePlayerProfile(current?.player)} blocked={!current||['damaged','unavailable'].includes(current.state)} onSave={profile=>{const saved=savePlayerProfile(selected,profile);onComplete(selected,saved);}}/>
  {onBack&&<button type="button" className={styles.back} onClick={onBack}>Back</button>}
 </section></main>;
}
export function HeroSetupForm({slot,initial,blocked,onSave}:{slot:SaveSlot;initial:PlayerProfile|null;blocked:boolean;onSave:(profile:PlayerProfile)=>void|Promise<void>}){
 const [gender,setGender]=useState<PlayerGender|null>(initial?.gender??null),[name,setName]=useState(initial?.name??''),[error,setError]=useState(''),[saving,setSaving]=useState(false);
 async function submit(event:FormEvent){event.preventDefault();if(!gender||!validPlayerName(name)||blocked||saving)return;setSaving(true);setError('');try{await onSave({version:1,name,gender});}catch{setError('Your hero could not be saved. Ask a grown-up to check the connection and storage. Your old progress is safe.');}finally{setSaving(false);}}
 return <form onSubmit={submit}>
  <fieldset className={styles.heroes} disabled={saving||blocked}><legend>1 · Choose your hero</legend>{(['boy','girl'] as const).map(value=><label key={value} className={styles.hero} data-selected={gender===value}><input type="radio" name="hero-gender" value={value} checked={gender===value} onChange={()=>setGender(value)} required/><HeroChoicePortrait girl={value==='girl'}/><strong>{value==='boy'?'Boy':'Girl'}</strong><span aria-hidden="true">{gender===value?'Selected':'Choose'}</span></label>)}</fieldset>
  <label className={styles.name} htmlFor="player-nickname">2 · Your nickname<input id="player-nickname" value={name} onChange={event=>setName(event.target.value)} maxLength={32} autoComplete="off" autoCapitalize="words" spellCheck={false} placeholder="Your name" required disabled={saving||blocked} aria-describedby="nickname-help"/></label>
  <p id="nickname-help" className={styles.help}>Chinese or English · Up to 16 letters.<br/>A nickname is great. No real name needed.</p>
  <p className={styles.keep}>{isAccountGame()?'Your adventure':slot==='test'?'Parent Test':`Slot ${slot}`} · Your progress stays safe.</p>
  {error&&<p className={styles.error} role="alert">{error}</p>}
  <button className={styles.play} disabled={saving||blocked||!gender||!validPlayerName(name)} type="submit">{saving?'Saving…':'Save & play →'}</button>
 </form>;
}
function HeroChoicePortrait({girl}:{girl:boolean}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{const canvas=ref.current;if(!canvas)return;const ctx=canvas.getContext('2d');if(!ctx)return;const rig=createAdventureRig();let timer=0,active=true,attempts=0;
  const paint=()=>{if(!active)return;ctx.clearRect(0,0,224,224);rig(ctx,{x:112,y:475},520,{outfit:'forest-explorer',heroGender:girl?'girl':'boy'},'',false,1,0,0,0,0,false,{facing:'front',running:false});if(canvas.dataset.rigReady!=='true'&&attempts++<800)timer=window.setTimeout(paint,25);};paint();return()=>{active=false;clearTimeout(timer);};
 },[girl]);
 return <span className={styles.portrait} aria-hidden="true"><HeroPortrait girl={girl}/><canvas ref={ref} width={224} height={224}/></span>;
}
function HeroPortrait({girl}:{girl:boolean}){
 return <svg viewBox="0 0 180 180" width="160" height="160" aria-hidden="true"><defs><radialGradient id={girl?'girl-glow':'boy-glow'}><stop stopColor="#d5c299" stopOpacity=".3"/><stop offset="1" stopColor="#d5c299" stopOpacity="0"/></radialGradient></defs><circle cx="90" cy="90" r="85" fill={`url(#${girl?'girl-glow':'boy-glow'})`}/>{girl&&<path d="M45 83Q28 126 52 148L65 112M134 83Q153 125 130 148L116 112" fill="#48382f" stroke="#c6a36c" strokeWidth="2"/>}<path d="M35 171Q40 128 90 128Q140 128 145 171" fill={girl?'#697c8c':'#708379'} stroke="#c6ae7c" strokeWidth="3"/><path d="M70 131L90 159L110 131M90 160V179" fill="none" stroke="#e8d4a5" strokeWidth="5"/><path d="M78 117V135Q90 147 102 135V117" fill="#e9b58b"/><ellipse cx="90" cy="83" rx="43" ry="48" fill="#f2c59c"/><path d={girl?'M46 86Q37 29 90 25Q142 25 134 87L120 64Q89 71 74 50Q63 69 46 86':'M46 84L41 61L51 57L46 42L63 40L65 25L87 32L105 22L115 36L133 37L129 52L141 64L133 86L115 59L96 67L79 54L64 73Z'} fill="#48382f" stroke="#b28b5d" strokeWidth="2"/><ellipse cx="73" cy="88" rx="6" ry="8" fill="#302b28"/><ellipse cx="108" cy="88" rx="6" ry="8" fill="#302b28"/><circle cx="75" cy="85" r="2" fill="#fff7e5"/><circle cx="110" cy="85" r="2" fill="#fff7e5"/><path d="M79 108Q90 118 102 108" fill="none" stroke="#a45e4a" strokeWidth="3" strokeLinecap="round"/>{girl&&<><path d="M58 44L47 29L39 47L57 52L67 38L76 51L61 54" fill="#c5ac7c"/><circle cx="59" cy="49" r="5" fill="#d5e0c8"/></>}<path d="M20 144Q29 137 36 144M143 31Q151 23 160 31" fill="none" stroke="#b79d67" strokeWidth="2"/></svg>;
}
