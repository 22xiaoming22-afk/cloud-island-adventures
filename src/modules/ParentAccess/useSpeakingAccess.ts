'use client';
import {useEffect,useState} from 'react';
import {createSpeakingAccessLifecycle} from './speakingPolicy.mjs';

/** Hidden until a fresh server response; this boolean grants no API access. */
export function useSpeakingAccess(){
 const [allowed,setAllowed]=useState(false);
 useEffect(()=>{
  const lifecycle=createSpeakingAccessLifecycle({onAllowed:setAllowed});
  return()=>lifecycle.destroy();
 },[]);
 return allowed;
}
