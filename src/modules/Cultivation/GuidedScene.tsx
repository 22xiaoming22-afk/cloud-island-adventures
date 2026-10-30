'use client';
import {memo,useEffect,useRef} from 'react';
import type {GuidedLesson} from './guidedAdventure';
import {guidedScene} from './guidedPresentation';
import {mountGuidedMotion} from './guidedMotion';

// Microphone meters and playback buttons must not recreate the animated actor.
export const GuidedScene=memo(function GuidedScene({lesson,phase}:{lesson:GuidedLesson;phase:string}){
 const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(root.current)return mountGuidedMotion(root.current);},[lesson,phase]);
 return <div ref={root} dangerouslySetInnerHTML={{__html:guidedScene(lesson,phase)}}/>;
});
