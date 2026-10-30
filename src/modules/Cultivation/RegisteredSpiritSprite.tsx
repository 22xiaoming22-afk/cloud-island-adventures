'use client';
import {useEffect,useRef} from 'react';
import {drawIsolatedFrame,loadSpriteFrameRegistry} from '@/modules/Room/spriteFrameIsolation';
/** Local illustration only: preserves original pixels and never credits speech. */
export function RegisteredSpiritSprite({url,run,paused,cycle}:{url:string;run:boolean;paused:boolean;cycle:number}){
 const canvas=useRef<HTMLCanvasElement>(null),elapsed=useRef(0),stopped=useRef(paused);
 useEffect(()=>{stopped.current=paused;},[paused]);
 useEffect(()=>{
  let cancelled=false,request=0,last=0;elapsed.current=0;const image=new window.Image();image.src=url;
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  void Promise.all([image.decode(),loadSpriteFrameRegistry('/assets/cultivation/creature-frame-fits-v1.json')]).then(([,registry])=>{
   if(cancelled)return;const ctx=canvas.current?.getContext('2d');if(!ctx)return;
   const tick=(now:number)=>{const dt=last?Math.min(.04,(now-last)/1000):0;last=now;if(run&&!stopped.current&&!document.hidden&&!preference.matches)elapsed.current=Math.min(6.4,elapsed.current+dt);
    const t=elapsed.current,step=run&&!preference.matches&&t>=.8&&t<6.1?Math.floor((t-.8)/cycle*4)%4:0,frame=[0,2,1,3][step],w=image.naturalWidth/2,h=image.naturalHeight/2;
    ctx.clearRect(0,0,768,768);ctx.save();ctx.translate(768,0);ctx.scale(-1,1);
    if(!drawIsolatedFrame(ctx,image,registry[url],frame,{x:frame%2*w,y:Math.floor(frame/2)*h,w,h},{x:128,y:128,w:512,h:512}))ctx.drawImage(image,frame%2*w,Math.floor(frame/2)*h,w,h,128,128,512,512);
    ctx.restore();request=requestAnimationFrame(tick);
   };request=requestAnimationFrame(tick);
  }).catch(()=>{/* The fixed background and existing task help remain available. */});
  return()=>{cancelled=true;cancelAnimationFrame(request);};
 },[url,run,cycle]);
 return <canvas ref={canvas} width={768} height={768} aria-hidden="true" style={{position:'absolute',left:'-25%',top:'-25%',width:'150%',height:'150%',pointerEvents:'none'}}/>;
}
