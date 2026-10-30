"use client";
import {useSyncExternalStore} from 'react';
const subscribe=()=>()=>{};
// The island sends this one presentation preference, never learning history.
// It does not change completion receipts, rewards or answer validation.
export function useBeginnerSupport(){
 return useSyncExternalStore(subscribe,()=>new URLSearchParams(window.location.search).get('beginner')==='1',()=>false);
}
