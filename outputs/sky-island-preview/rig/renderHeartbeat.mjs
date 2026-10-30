// Retain the existing outdoor renderer's image/GPU working set while an
// expedition is open. Low-frequency redraw only: no movement, combat or saves.
export function createRenderHeartbeat(render,interval=1500){
 let next=0,draws=0;
 return{step(now,away){if(!away){next=now+interval;return false;}if(now<next)return false;next=now+interval;render();draws++;return true;},stats:()=>({draws,interval})};
}
