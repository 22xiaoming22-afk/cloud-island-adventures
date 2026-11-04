'use client';
import {useEffect,useState} from 'react';
import {createSpeakingAccessLifecycle} from './speakingPolicy.mjs';

/** Hidden until a fresh server response; this boolean grants no API access. */
export function useSpeakingAccess():boolean;
export function useSpeakingAccess(trackPending:boolean):boolean|undefined;
export function useSpeakingAccess(trackPending=false){
 const [allowed,setAllowed]=useState<boolean|undefined>(undefined);
 useEffect(()=>{
  const lifecycle=createSpeakingAccessLifecycle({onAllowed:setAllowed,onPending:()=>setAllowed(undefined)});
  return()=>lifecycle.destroy();
 },[]);
 return trackPending?allowed:allowed===true;
}
