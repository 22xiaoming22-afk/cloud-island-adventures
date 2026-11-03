"use client";
import {isAccountGame} from '@/modules/Save/accountGame';


import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import styles from "./welcome.module.css";
import { backpackFor, allowCloudhaven } from "@/modules/Adventure/cloudhavenBackpack";
import {cloudhavenEntrySlots,entrySaveSlot,type EntrySlot} from '@/modules/Adventure/cloudhavenEntry';
import {initializeEmptySaveSlot,selectSaveSlot,readPlayerProfile} from '@/modules/Save/storage';
import {PlayerSetup} from '@/modules/Adventure/PlayerSetup';
import {gameUrls,islandURL,isIslandOrigin,issueBrowserTicket} from '@/modules/Network/siteRuntime.mjs';

// Existing slots are read raw: loadSave can perform a migration write. Only an
// explicit entry confirmation may initialize a genuinely empty selected slot.
// Never include learner records, transcripts, settings or captures in the payload.
const subscribe=(notify:()=>void)=>{window.addEventListener('storage',notify);window.addEventListener('focus',notify);return()=>{window.removeEventListener('storage',notify);window.removeEventListener('focus',notify);};};
function activeSlot(){if(isAccountGame())return "1";try{const requested=new URLSearchParams(location.search).get('slot');if(requested&&['1','2','3','test'].includes(requested))return requested;const active=localStorage.getItem("pokemon-adventure-active-slot");return active&&["1","2","3","test"].includes(active)?active:"1";}catch{return "1";}}
const emptySlots=JSON.stringify(['1','2','3','test'].map(slot=>({slot,state:'unavailable'})));
const slotSnapshot=()=>{try{return JSON.stringify(cloudhavenEntrySlots(localStorage));}catch{return emptySlots;}};
export default function CloudhavenLink() {
  const [selectedSlot,setSlot]=useState<string|null>(null);
  const [profileSlot,setProfileSlot]=useState<string|null>(null);
  const savedSlot=useSyncExternalStore(subscribe,activeSlot,()=>"1");
  const account=isAccountGame();const slot=account?'1':selectedSlot??savedSlot;
  const [message,setMessage]=useState(account?"Your adventure is ready.":"Choose the same slot you use in My Room.");
  const launch=useSyncExternalStore(subscribe,()=>new URLSearchParams(location.search).get("launch")==="1",()=>false);
  const pathMode=useSyncExternalStore(subscribe,()=>new URLSearchParams(location.search).get('path')==='start'?'start':'island',()=> 'island');
  const slotRows=JSON.parse(useSyncExternalStore(subscribe,slotSnapshot,()=>emptySlots)) as EntrySlot[];
  const [busy,setBusy]=useState(false);
  const [launchFailed,setLaunchFailed]=useState(false);
  const attemptedLaunch=useRef(false);
  const [connection,setConnection]=useState<{origin:string;nonce:string;slot:string}|null>(null);
  useEffect(()=>{
    if(!connection)return;
    const send=()=>{try{if(window.opener&&!window.opener.closed){window.opener.postMessage({type:'cloudhaven-room-link',nonce:connection.nonce,payload:backpackFor(connection.slot)},connection.origin);}}catch{setMessage('Could not refresh this slot. Your original save is unchanged.');}};
    const storage=(event:StorageEvent)=>{if(event.key===`pokemon-adventure-save-v2-slot-${connection.slot}`)send();};
    const request=(event:MessageEvent)=>{if(event.source===window.opener&&event.origin===connection.origin&&event.data?.type==='cloudhaven-refresh'&&event.data.nonce===connection.nonce)send();};
    window.addEventListener('storage',storage);window.addEventListener('focus',send);window.addEventListener('message',request);
    return()=>{window.removeEventListener('storage',storage);window.removeEventListener('focus',send);window.removeEventListener('message',request);};
  },[connection]);
  const share=useCallback(async (download=false,pathMode:'start'|'island'='island',launchSlot=slot) => {
    if(busy||(account&&launchSlot!=='1'))return;
    try {
      if(launch&&!readPlayerProfile(entrySaveSlot(launchSlot))){setProfileSlot(launchSlot);return;}
      if(launch)initializeEmptySaveSlot(entrySaveSlot(launchSlot));
      const payload=backpackFor(launchSlot);
      if(download){const url=URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download=`my-room-slot-${slot}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setMessage("Backpack exported. No game progress was changed.");return;}
      const query=new URLSearchParams(location.search),target=query.get("origin"),nonce=query.get("nonce");
      if(launch){
        setBusy(true);setLaunchFailed(false);setMessage("Opening Cloudhaven…");
        try{
          let ticket:unknown;
          if(gameUrls().legacy){
            const response=await fetch("http://127.0.0.1:3002/room-link",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),credentials:"omit",signal:AbortSignal.timeout(8000)});
            if(!response.ok)throw Error("link");
            ({ticket}=await response.json());
          }else{
            const response=await fetch(islandURL(''),{method:'HEAD',cache:'no-store',credentials:'same-origin',redirect:'error',signal:AbortSignal.timeout(8000)});
            if(!response.ok)throw Error('link');
            ticket=await issueBrowserTicket('room',payload);
          }
          if(typeof ticket!=="string"||!/^[a-f0-9-]{36}$/.test(ticket))throw Error("ticket");
          selectSaveSlot(entrySaveSlot(launchSlot));
          allowCloudhaven(launchSlot);
          const destination=new URL(islandURL(pathMode==='start'?'starter.html':''));
          destination.searchParams.set('slot',launchSlot);destination.hash='room-ticket='+ticket;
          window.location.assign(destination.href);
        }catch{setLaunchFailed(true);setMessage(gameUrls().legacy?"Cloudhaven could not be reached. Start the local preview and try again. Your save is unchanged.":"Cloudhaven could not connect. Check your connection and try again. Your save is unchanged.");}
        finally{setBusy(false);}
        return;
      }
      if(!window.opener||!target||!isIslandOrigin(target)||!nonce||!/^[a-f0-9-]{36}$/.test(nonce)){setMessage("Open this page from Cloudhaven, or use Export backpack.");return;}
      allowCloudhaven(slot);
      window.opener.postMessage({type:"cloudhaven-room-link",nonce,payload},target);
      setConnection({origin:target,nonce,slot});
      setMessage("Connected. You can close this window. Gear and adventure coins sync in the background.");
    }catch{setLaunchFailed(true);setMessage("Could not read this slot. Your original save is unchanged.");}
  },[account,busy,slot,launch]);
  useEffect(()=>{
    if(!launch||(!account&&pathMode!=='start')||attemptedLaunch.current)return;
    attemptedLaunch.current=true;
    const path=new URLSearchParams(location.search).get('path')==='start'?'start':'island';
    void share(false,path,activeSlot());
  },[account,launch,pathMode,share]);
  if(profileSlot)return <PlayerSetup slot={entrySaveSlot(profileSlot)} showSlots={false} onBack={()=>{setProfileSlot(null);if(pathMode==='start'){setLaunchFailed(true);setMessage('Choose your hero and a nickname before we go.');}}} onComplete={(chosen)=>{setProfileSlot(null);setSlot(String(chosen));void share(false,pathMode==='start'?'start':'island',String(chosen));}}/>;
  if(!account&&launch&&pathMode==='island')return <main className={styles.savePage}>
    <nav className={styles.saveNav}><Link href="/play">← Main menu</Link><span>CLOUDHAVEN</span></nav>
    <section className={styles.savePicker} aria-labelledby="save-title">
      <header><p className={styles.eyebrow}>YOUR OWN ISLAND</p><h1 id="save-title">Who’s playing?</h1><p>Pick your save. Then enter your island.</p></header>
      <div className={styles.saveCards} role="group" aria-label="Choose your save">
        {slotRows.filter(row=>row.slot!=='test').map((row,i)=><button key={row.slot} className={styles.saveCard} type="button" aria-pressed={selectedSlot===row.slot} aria-label={`Slot ${row.slot} · ${row.state==='ready'?'Ready':row.state==='empty'?'New adventure':'Needs help'}`} disabled={busy||row.state==='damaged'||row.state==='unavailable'} onClick={()=>{setSlot(row.slot);setLaunchFailed(false);setMessage('');}}>
          <span className={styles.slotNumber}>SLOT {row.slot}</span><Image src={`/assets/room/companions/${['cloud-fox','moon-bunny','leaf-deer'][i]}-v2.png`} width={160} height={160} alt="" priority/>
          <strong>Slot {row.slot}</strong><small>{row.state==='ready'?'Ready to play':row.state==='empty'?'New adventure':row.state==='damaged'?'Save needs help':'Storage unavailable'}</small><span className={styles.selectedMark} aria-hidden="true">{selectedSlot===row.slot?'✓':'○'}</span>
        </button>)}
      </div>
      <p className={styles.saveNote}>Your island, clothes and friends stay in their own save.</p>
      <button className={styles.enter} disabled={busy||!selectedSlot} onClick={()=>{if(selectedSlot)void share(false,'island',selectedSlot);}}>{busy?'Opening…':selectedSlot?`Enter ${selectedSlot==='test'?'Parent Test':'Slot '+selectedSlot} →`:'Choose a save above'}</button>
      {launchFailed&&<p className={styles.saveError} role="alert">{message}</p>}
      {slotRows.some(row=>row.state==='damaged')&&<p role="status">A save needs help. Ask a grown-up to open Settings → Save &amp; backups. It has not been replaced.</p>}
      <details className={styles.parentTest}><summary>For grown-ups</summary><button disabled={busy||slotRows.find(row=>row.slot==='test')?.state==='unavailable'||slotRows.find(row=>row.slot==='test')?.state==='damaged'} onClick={()=>{setSlot('test');setLaunchFailed(false);}}>Use Parent Test</button><p>Test play stays separate from Slots 1, 2 and 3.</p></details>
    </section>
  </main>;
  if(launch)return <main className={styles.directPage}>
    <section className={styles.directCard} aria-labelledby="opening-title">
      <p className={styles.eyebrow}>CLOUDHAVEN</p>
      <h1 id="opening-title">{launchFailed?'Your adventure':'Let’s go!'}</h1>
      <p role="status" aria-live="polite">{launchFailed?message:'Opening your world…'}</p>
      {!busy&&launchFailed&&<button className={styles.enter} onClick={()=>share(false,new URLSearchParams(location.search).get('path')==='start'?'start':'island',activeSlot())}>Try again →</button>}
      <Link href="/play">← Main menu</Link>
    </section>
  </main>;
  return <main className={styles.page}>
    <nav className={styles.nav}><Link href="/play">← Main menu</Link><span>CLOUDHAVEN <i>EARLY ACCESS</i></span></nav>
    <section className={styles.hero} aria-labelledby="welcome-title">
      <div className={styles.scene} aria-hidden="true"><Image src="/assets/room/backgrounds/mountain-distance-v3.png" alt="" fill priority sizes="100vw" className={styles.landscape}/></div>
      <div className={styles.intro}><p className={styles.eyebrow}>YOUR OWN LITTLE WORLD</p><h1 id="welcome-title">Adventure<br/>starts <em>here.</em></h1><p className={styles.lead}>Build a home in the clouds.<br/>Bring your friends. Make it yours.</p>
        <div className={styles.features}>{[["build","Build a village"],["adventure","Explore the wild"],["spirits","Meet your friends"]].map(([icon,label])=><div key={icon}><Image src={`/assets/room/cloudhaven-ui/${icon}-v1.png`} width={64} height={64} alt=""/><span>{label}</span></div>)}</div>
      </div>
      <div className={styles.friend}><div className={styles.bubble}>Ready, friend?<br/><strong>Let’s go together!</strong></div><Image src="/assets/room/companions/cloud-fox-v2.png" alt="Cloud Fox, your adventure buddy" width={360} height={360} priority className={styles.fox}/><span>CLOUD FOX · YOUR GUIDE</span></div>
    </section>
    <section className={styles.launch} aria-label="Choose your adventure save"><div><p className={styles.eyebrow}>ONE CHILD · ONE SAVE</p><h2>{account?"Your adventure":"Who’s playing?"}</h2><p>Both paths keep the same island and gear.</p></div><div className={styles.controls}>{!account&&<><label htmlFor="adventure-slot">My Room save</label><select id="adventure-slot" value={slot} disabled={busy} onChange={e=>setSlot(e.target.value)}>{["1","2","3","test"].map(id=><option key={id} value={id}>{id==="test"?"Parent Test":`Slot ${id}`}</option>)}</select></>}{!launch&&<button className={styles.enter} disabled={busy} onClick={()=>share()}>{busy?"Opening…":"Connect my backpack →"}</button>}</div><p className={styles.status} role="status">{message}</p></section>
    <footer className={styles.footer}><span>A little courage. A world of possibilities.</span><details><summary>For parents · Saves & backpack</summary><div><p>Owned gear and rescued spirit friends come with you. Furniture and backgrounds stay in My Room.</p><p>Adventure coins return to this slot. Speaking history and rescue progress stay unchanged. Your island has a separate save.</p><p>Some equipment is still being adapted for early access.</p><button disabled={busy} onClick={()=>share(true)}>Export backpack</button>{connection&&<p><a href="/room" target="_blank" rel="noopener noreferrer">Open My Room in another tab →</a></p>}</div></details></footer>
  </main>;
}
