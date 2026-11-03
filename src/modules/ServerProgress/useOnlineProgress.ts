'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {createParentSessionLifecycle,PARENT_AUTH_CHANGE_KEY} from '@/modules/ParentAccess/parentSession.mjs';
import {DEVICE_OWNER_KEY} from '@/modules/ParentAccess/devicePolicy.mjs';
import {browserProgressClient} from './client.mjs';
import {createOnlineController,type OnlineController,type OnlineStatus} from './controller.mjs';

export function useOnlineProgress(accountId:string,slot:1|2|3){
 const [value,setValue]=useState<{key:string;value:OnlineStatus}|null>(null);
 const current=useRef<OnlineController|null>(null),key=`${accountId}:${slot}`;
 useEffect(()=>{
  let controller:OnlineController|null=null,live=true;
  try{
   const generation=localStorage.getItem(PARENT_AUTH_CHANGE_KEY);
   controller=createOnlineController({
    guard(){if(document.hidden||localStorage.getItem(DEVICE_OWNER_KEY)!==accountId||localStorage.getItem(PARENT_AUTH_CHANGE_KEY)!==generation)throw Error('session_blocked');},
    makeClient:callbacks=>browserProgressClient({accountId,slot,...callbacks}),
    watchSession:onState=>createParentSessionLifecycle({userId:accountId,onState}),
    onState:next=>{if(live)setValue({key,value:next});},
   });current.current=controller;
  }catch{queueMicrotask(()=>{if(live)setValue({key,value:{status:'error',code:'storage_unavailable',snapshot:null,readEpoch:0}});});}
  return()=>{live=false;controller?.destroy();if(current.current===controller)current.current=null;};
 },[accountId,key,slot]);
 const submit=useCallback((command:Record<string,unknown>)=>{
  if(!current.current)throw Error('not_ready');return current.current.submit(command);
 },[]);
 const retry=useCallback(()=>{void current.current?.refresh().catch(()=>{});},[]);
 return{...(value?.key===key?value.value:{status:'loading' as const,code:'',snapshot:null,readEpoch:0}),submit,retry};
}
