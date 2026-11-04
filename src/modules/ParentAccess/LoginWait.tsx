'use client';
import {useEffect,useRef,useState} from 'react';
import {AdventureLoading} from '@/modules/UI/AdventureLoading';

// Observe the submit event only. Never read credentials or change the native POST.
export function LoginWait(){
 const anchor=useRef<HTMLSpanElement>(null);
 const [pending,setPending]=useState(false);
 useEffect(()=>{
  const form=anchor.current?.closest('form');
  const submit=()=>setPending(true),restore=()=>setPending(false);
  form?.addEventListener('submit',submit);
  window.addEventListener('pageshow',restore);
  return ()=>{form?.removeEventListener('submit',submit);window.removeEventListener('pageshow',restore);};
 },[]);
 return <><span hidden ref={anchor}/>{pending&&<AdventureLoading step="login" inline/>}</>;
}
