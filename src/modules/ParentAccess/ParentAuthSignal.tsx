'use client';
import {useEffect,useRef} from 'react';
import {signalParentAuthChange} from './parentSession.mjs';

// No form fields are read. Other open game tabs lock before auth cookies change.
export function ParentAuthSignal(){
 const anchor=useRef<HTMLSpanElement>(null);
 useEffect(()=>{
  const form=anchor.current?.closest('form');
  const submit=()=>signalParentAuthChange();
  form?.addEventListener('submit',submit);
  return()=>form?.removeEventListener('submit',submit);
 },[]);
 return <span ref={anchor} hidden aria-hidden="true"/>;
}
