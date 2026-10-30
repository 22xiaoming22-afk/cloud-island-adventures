import {performanceSession} from './performanceSession.mjs';

// Read-only QA metrics: raw rendered-frame intervals (before simulation caps),
// at most 120 samples, and one published snapshot per second.
export function frameTelemetry({interval=1000,capacity=120}={}){
 const limit=Math.max(1,Math.min(120,Math.floor(capacity)||120)),period=Math.max(1000,interval||1000);
 let samples=[],session=performanceSession(),publishedAt=0,suspended=false;
 function reset(ms=0){samples=[];session=performanceSession();publishedAt=ms;suspended=false;}
 function suspend(ms=0){samples=[];publishedAt=ms;suspended=true;}
 function add(ms,frame,update,render){
  if(![ms,frame,update,render].every(Number.isFinite)||frame<=0||update<0||render<0)return null;
  if(suspended){suspended=false;publishedAt=ms;return null;}
  const cpu=update+render;session.add(frame,cpu);samples.push({frame,update,render,cpu});if(samples.length>limit)samples.shift();
  if(ms-publishedAt<period)return null;publishedAt=ms;
  const count=samples.length,mean=key=>samples.reduce((sum,sample)=>sum+sample[key],0)/count,sorted=samples.map(sample=>sample.frame).sort((a,b)=>a-b),round=value=>+value.toFixed(2);
  const result={at:Math.round(ms),samples:count,fps:round(1000/mean('frame')),frame:round(mean('frame')),p95:round(sorted[Math.floor((count-1)*.95)]),cpu:round(mean('cpu')),update:round(mean('update')),render:round(mean('render')),session:session.snapshot()};
  samples=[];return result;
 }
 return{add,reset,suspend,size:()=>samples.length};
}
