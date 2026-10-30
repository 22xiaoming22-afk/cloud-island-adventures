import {createEntryGate} from './entryGate.mjs';
// Explicit, visible return preparation. Loading costs remain in the report,
// while monsters and controls wait until the actual outdoor frames are warm.
export function createSceneReturn(start){
 const gate=createEntryGate(start);let first=true,frames=0,worstCPU=0,worstFrame=0;
 return{get first(){const value=first;first=false;return value;},step(time,frame,cpu){frames++;worstCPU=Math.max(worstCPU,cpu);worstFrame=Math.max(worstFrame,frame);return gate.step({time,frame:Math.max(frame,cpu),ready:true});},report(time){return{milliseconds:+(time-start).toFixed(1),frames,worstCPU:+worstCPU.toFixed(1),worstFrame:+worstFrame.toFixed(1),ready:gate.ready};}};
}
