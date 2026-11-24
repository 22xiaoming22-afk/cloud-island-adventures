'use client';
import {createContext,useContext,useEffect,useMemo,useRef,type ReactNode} from 'react';
import {createOpsReporter} from '../../../outputs/sky-island-preview/rig/opsMetrics.mjs';

const Insights=createContext<ReturnType<typeof createOpsReporter>|null>(null);
export function InsightsProvider({enabled,lobby=false,children}:{enabled:boolean;lobby?:boolean;children:ReactNode}){
 const reporter=useRef<ReturnType<typeof createOpsReporter>|null>(null);
 const delegate=useMemo(()=>({
  capture:(kind:string,subject:string,device?:string)=>reporter.current?.capture(kind,subject,device),
  issue:(kind:string,area:string)=>reporter.current?.issue(kind,area),
 }),[]);
 useEffect(()=>{
  const active=enabled?createOpsReporter(window,true):null;
  reporter.current=active;
  if(lobby)active?.capture('journey_lobby','first');
  return()=>{if(reporter.current===active)reporter.current=null;};
 },[enabled,lobby]);
 return <Insights.Provider value={enabled?delegate:null}>{children}</Insights.Provider>;
}
export const useInsights=()=>useContext(Insights);
