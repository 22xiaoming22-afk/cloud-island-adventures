'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {useInsights} from '@/modules/Operations/InsightsContext';
import {slowLoadMs} from '../../../outputs/sky-island-preview/rig/opsMetrics.mjs';
import {createParentSessionLifecycle,PARENT_AUTH_CHANGE_KEY} from '@/modules/ParentAccess/parentSession.mjs';
import {DEVICE_OWNER_KEY} from '@/modules/ParentAccess/devicePolicy.mjs';
import {browserProgressClient} from './client.mjs';
import {createOnlineController,type OnlineController,type OnlineStatus} from './controller.mjs';

export function useOnlineProgress(accountId:string,slot:1|2|3){
 const insights=useInsights();
 const [value,setValue]=useState<{key:string;value:OnlineStatus}|null>(null);
 const current=useRef<OnlineController|null>(null),key=`${accountId}:${slot}`;
 useEffect(()=>{
  let controller:OnlineController|null=null,live=true;
  let loaded=false,timer:ReturnType<typeof setTimeout>|undefined;
  const area=window.location.pathname.startsWith('/room')?'room':window.location.pathname.startsWith('/play/sky-palace')?'speaking':'lobby';
  if(insights)timer=setTimeout(()=>{if(!loaded&&document.visibilityState==='visible')insights.issue('load_slow',area);},slowLoadMs);
  try{
   const generation=localStorage.getItem(PARENT_AUTH_CHANGE_KEY);
   controller=createOnlineController({
    guard(){if(document.hidden||localStorage.getItem(DEVICE_OWNER_KEY)!==accountId||localStorage.getItem(PARENT_AUTH_CHANGE_KEY)!==generation)throw Error('session_blocked');},
    makeClient:callbacks=>browserProgressClient({accountId,slot,...callbacks}),
    watchSession:onState=>createParentSessionLifecycle({userId:accountId,onState}),
    onState:next=>{
     if(!live)return;
     if(next.status==='ready'){loaded=true;clearTimeout(timer);}
     else if(next.status==='session'&&next.code==='unavailable')insights?.issue('disconnect',area);
     else if(next.status==='error'&&!loaded){clearTimeout(timer);insights?.issue('load_failed',area);}
     setValue({key,value:next});
    },
   });current.current=controller;
  }catch{queueMicrotask(()=>{if(live)setValue({key,value:{status:'error',code:'storage_unavailable',snapshot:null,readEpoch:0}});});}
  return()=>{live=false;clearTimeout(timer);controller?.destroy();if(current.current===controller)current.current=null;};
 },[accountId,insights,key,slot]);
 const submit=useCallback((command:Record<string,unknown>)=>{
  if(!current.current)throw Error('not_ready');
  return current.current.submit(command).catch((error:unknown)=>{
   const code=(error as {code?:string}|null)?.code;
   if(!['session_blocked','busy','not_ready','invalid_command','wrong_answer'].includes(code||'')){
    const area=window.location.pathname.startsWith('/room')?'room':window.location.pathname.startsWith('/play/sky-palace')?'speaking':'lobby';
    insights?.issue('save_failed',area);
   }
   throw error;
  });
 },[insights]);
 const retry=useCallback(()=>{void current.current?.refresh().catch(()=>{});},[]);
 return{...(value?.key===key?value.value:{status:'loading' as const,code:'',snapshot:null,readEpoch:0}),submit,retry};
}
