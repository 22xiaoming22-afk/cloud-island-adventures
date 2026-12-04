"use client";
import {useEffect} from 'react';
import {backpackFor,cloudhavenAllowed,cloudhavenOrigin,CLOUDHAVEN_GRANT,validCloudhavenSlot} from '@/modules/Adventure/cloudhavenBackpack';
import {withAdventureWallet} from '@/modules/Save/adventureWallet';
import {creditCloudhaven} from '@/modules/Adventure/cloudhavenCredit';
import {syncIslandArmor} from '@/modules/Adventure/cloudhavenAppearance';
import {saveSpeakingPreference} from '@/modules/Save/speakingPreference';
import {isSpeakingLevel} from '@/modules/Speaking/speakingLevels';

export default function CloudhavenSync(){
 useEffect(()=>{
  if(window.parent===window)return;
  const query=new URLSearchParams(location.hash.slice(1)),nonce=query.get('nonce'),slot=query.get('slot');
  if(!nonce||!/^[a-f0-9-]{36}$/.test(nonce)||!validCloudhavenSlot(slot))return;
  const origin=cloudhavenOrigin();
  const send=(data:Record<string,unknown>)=>window.parent.postMessage({type:'cloudhaven-sync',nonce,slot,...data},origin);
  const authorized=()=>cloudhavenAllowed(slot);
  function refresh(){try{if(!authorized()){send({status:'connect'});return;}send({status:'ready',payload:backpackFor(slot!)});}catch{send({status:'unavailable'});}}
  async function receive(event:MessageEvent){
   if(event.source!==window.parent||event.origin!==origin||event.data?.nonce!==nonce||event.data?.slot!==slot)return;
   if(event.data.type==='cloudhaven-refresh'){
    if(!authorized()){send({status:'connect'});return;}
    try { if(Object.hasOwn(event.data,'armor')) syncIslandArmor(localStorage,slot!,event.data.armor); } catch { send({status:'unavailable'}); return; }
    try{if(isSpeakingLevel(event.data.initialSpeakingLevel))saveSpeakingPreference(slot!,event.data.initialSpeakingLevel,localStorage,true);}catch{send({status:'unavailable'});return;}
    refresh();return;
   }
   if(event.data.type==='cloudhaven-speaking-level'){
    if(!authorized()||!isSpeakingLevel(event.data.level)||typeof event.data.requestId!=='string'||event.data.requestId.length>80)return;
    try{saveSpeakingPreference(slot!,event.data.level);send({status:'level-saved',requestId:event.data.requestId,payload:backpackFor(slot!)});}catch{send({status:'level-error',requestId:event.data.requestId});}
    return;
   }
   if(event.data.type!=='cloudhaven-claim'||typeof event.data.requestId!=='string'||event.data.requestId.length>80)return;
   const requestId=event.data.requestId;
   try{
    if(!authorized()){send({status:'connect',requestId});return;}
    const result=await withAdventureWallet(slot!,()=>creditCloudhaven(localStorage,slot!,event.data.receipts));
    send({status:'claimed',requestId,receiptIds:result.receiptIds,payload:result.payload});
   }catch{send({status:'retry',requestId});}
  }
  const storage=(event:StorageEvent)=>{if(event.key===CLOUDHAVEN_GRANT||event.key===`pokemon-adventure-save-v2-slot-${slot}`)refresh();};
  window.addEventListener('message',receive);window.addEventListener('storage',storage);refresh();
  return()=>{window.removeEventListener('message',receive);window.removeEventListener('storage',storage);};
 },[]);
 return <p>Local backpack connection. No microphone or learning history.</p>;
}
