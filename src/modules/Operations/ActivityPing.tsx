'use client';
import {createContext,useCallback,useContext,useEffect,useRef,type ReactNode} from 'react';
import {createActivityReporter,type ActivityArea} from '../../../outputs/sky-island-preview/rig/activityReporter.mjs';

const SetArea=createContext<((area:ActivityArea)=>()=>void)|null>(null);

export function ActivityScope({enabled,area,children}:{enabled:boolean;area:ActivityArea|null;children:ReactNode}){
 const override=useRef<{area:ActivityArea}|null>(null);
 const enter=useCallback((area:ActivityArea)=>{
  const scene={area};override.current=scene;
  return ()=>{if(override.current===scene)override.current=null;};
 },[]);
 useEffect(()=>{
  if(!enabled)return;
  const reporter=createActivityReporter(window,()=>override.current?.area??area);
  return ()=>reporter.destroy();
 },[enabled,area]);
 return <SetArea.Provider value={enabled?enter:null}>{children}</SetArea.Provider>;
}

export function useActivityArea(area:ActivityArea){
 const enter=useContext(SetArea);
 useEffect(()=>enter?.(area),[enter,area]);
}
