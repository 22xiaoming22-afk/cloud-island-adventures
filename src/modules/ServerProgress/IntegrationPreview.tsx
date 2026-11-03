'use client';
import {useEffect,useRef,useState} from 'react';
import {createParentSessionLifecycle} from '@/modules/ParentAccess/parentSession.mjs';
import {OnlineGameView} from './OnlineAdventure';
import {browserProgressClient} from './client.mjs';
import {createOnlineController,type OnlineController,type OnlineStatus} from './controller.mjs';
const accountId='10000000-0000-4000-8000-000000000001';

/** Dev-only: the loopback harness supplies a disposable SQL DB, never real Auth/data. */
export function IntegrationPreview(){
 const slot=1;
 const [state,setState]=useState<OnlineStatus>({status:'loading',code:'',snapshot:null,readEpoch:0}),[note,setNote]=useState('');
 const handle=useRef<OnlineController|null>(null);
 useEffect(()=>{
  let live=true;const entries=new Map<string,string>();
  const storage={getItem:(key:string)=>entries.get(key)??null,setItem:(key:string,value:string)=>{entries.set(key,value);},removeItem:(key:string)=>{entries.delete(key);}} as Storage;
  const controller=createOnlineController({guard(){if(!live)throw Error('closed');},
   watchSession:onState=>createParentSessionLifecycle({userId:accountId,onState,fetcher:(_url,init)=>fetch('/__synthetic-session',init)}),
   makeClient:callbacks=>browserProgressClient({accountId,slot,storage,...callbacks,request:(url,options)=>fetch('/__synthetic-progress'+new URL(String(url),location.origin).search,options)}),
   onState:next=>{if(live)setState(next);},
  });handle.current=controller;
  return()=>{live=false;controller.destroy();handle.current=null;};
 },[slot]);
 const session={...state,submit:(command:Record<string,unknown>)=>{if(!handle.current)throw Error('not_ready');return handle.current.submit(command);},retry:()=>{void handle.current?.refresh().catch(()=>{});}};
 async function scenario(action:string){try{const response=await fetch('/__synthetic-scenario',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,slot})});const result=await response.json();setNote(result.message||'Scenario updated.');}catch{setNote('Start the isolated SQL harness to use this page.');}}
 return <><section aria-label="Isolated SQL test controls" style={{padding:16,background:'#111315',color:'#fff',fontSize:18}}><strong>LOCAL SQL INTEGRATION TEST · synthetic account · no player files</strong><p>Real room UI → real command client → disposable SQL database.</p><button onClick={()=>void scenario('lose-next-reply')}>Lose the next reply</button>{' '}<button onClick={()=>void scenario('other-device')}>Sign in on device B</button><p role="status">{note}</p></section><OnlineGameView session={session} initialScreen="room"/></>;
}
