// QA-only metrics include freezes, rather than dropping slow frames from FPS.
export function performanceSession(){
 let visibleMs=0,frames=0,slowFrames=0,stalls=0,worstFrame=0,maxCPU=0,over20ms=0,over34ms=0,over50ms=0;
 const histogram=new Uint32Array(10001);
 function percentile(p){if(!frames)return 0;const target=Math.ceil(frames*p);let total=0;for(let i=0;i<histogram.length;i++){total+=histogram[i];if(total>=target)return i/10;}return 1000;}
 return{add(frame,cpu){if(!(frame>0)||!Number.isFinite(frame)||!Number.isFinite(cpu))return;visibleMs+=frame;frames++;histogram[Math.min(10000,Math.round(frame*10))]++;if(frame>20)over20ms++;if(frame>34)over34ms++;if(frame>50)over50ms++;if(frame>=100)slowFrames++;if(frame>=250)stalls++;worstFrame=Math.max(worstFrame,frame);maxCPU=Math.max(maxCPU,cpu);},snapshot(){return{visibleSeconds:+(visibleMs/1000).toFixed(1),frames,slowFrames,stalls,worstFrame:+worstFrame.toFixed(1),maxCPU:+maxCPU.toFixed(1),over20ms,over34ms,over50ms,p95Frame:percentile(.95),p99Frame:percentile(.99),averageFps:visibleMs?+(frames*1000/visibleMs).toFixed(1):0};}};
}
