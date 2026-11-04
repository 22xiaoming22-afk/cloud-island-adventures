'use client';
import {useEffect,useRef} from 'react';
import {signalParentAuthChange} from './parentSession.mjs';

// No form fields are read. Other open game tabs lock before auth cookies change.
export function ParentAuthSignal(){
 const anchor=useRef<HTMLInputElement>(null);
 useEffect(()=>{
  const form=anchor.current?.closest('form');
  const submit=()=>anchor.current?.setAttribute('value',signalParentAuthChange());
  form?.addEventListener('submit',submit);
  return()=>form?.removeEventListener('submit',submit);
 },[]);
 return <input type="hidden" name="auth_transition" ref={anchor}/>;
}
