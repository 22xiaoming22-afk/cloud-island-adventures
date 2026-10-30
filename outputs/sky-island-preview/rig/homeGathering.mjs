import {homeStops,homeStage,collectHomeGift,homeGatheringSpot} from './homeAdventure.mjs';
export const giftArt={leaves:'/assets/room/cloudhaven-story/soft-leaves-v1.png',stone:'/assets/room/cloudhaven-story/warm-stone-v1.png'};
export const giftName=k=>k==='leaves'?'Soft leaves':'Warm stone';
export function createHomeGathering(getState,getDefense,walk,found){
 let selected=null,elapsed=0,flight=null;
 const active=()=>{const kind=homeStage(getState());return homeStops[kind]?{...homeStops[kind],kind}:null;};
 function cancel(){selected=null;elapsed=0;}
 function select(kind){if(getDefense().paused||getState().creative||active()?.kind!==kind)return false;const p=active();if(!walk(p))return false;selected=kind;elapsed=0;return true;}
 function step(dt,interrupted=false){
  if(getDefense().paused)return;if(flight){flight.life-=dt;if(flight.life<=0)flight=null;}
  const s=getState(),p=active();if(interrupted||s.creative||s.homestead?.location||!p||p.kind!==selected){cancel();return;}
  if(Math.hypot(s.hero.x-p.x,s.hero.y-p.y)>1.7){elapsed=0;return;}
  elapsed+=dt;if(elapsed<.65)return;
  if(collectHomeGift(s,selected)){flight={...p,life:.6,to:{...s.hero}};found(p);}cancel();
 }
 return {active,select,cancel,step,selected:()=>selected,progress:()=>Math.min(1,elapsed/.65),flight:()=>flight};
}
export function drawHomeGift(ctx,p,point,zoom,image,selected,progress=0){
 const at=point(p.x,p.y),size=86*zoom;ctx.save();
 ctx.fillStyle=selected?'#e7c66842':'#fff3c018';ctx.strokeStyle=selected?'#ffe8a2':'#e8daa377';ctx.lineWidth=(selected?2.5:1)*zoom;ctx.beginPath();ctx.ellipse(at.x,at.y,30*zoom,13*zoom,0,0,Math.PI*2);ctx.fill();ctx.stroke();
 if(image?.complete&&image.naturalWidth)ctx.drawImage(image,at.x-size/2,at.y-size*.78,size,size);
 if(progress>0){ctx.strokeStyle='#fff8d9';ctx.lineWidth=4*zoom;ctx.beginPath();ctx.ellipse(at.x,at.y,32*zoom,14*zoom,-Math.PI/2,0,Math.PI*2*progress);ctx.stroke();}
 ctx.font=`600 ${12*zoom}px Inter, Noto Sans TC, sans-serif`;ctx.textAlign='center';const label=giftName(p.kind)+(selected?(progress>0?' · Picking up':' · Selected'):' · Tap'),w=ctx.measureText(label).width+20*zoom;ctx.fillStyle='#254b40ee';ctx.beginPath();ctx.roundRect(at.x-w/2,at.y-65*zoom,w,23*zoom,9*zoom);ctx.fill();ctx.fillStyle='#fff7d6';ctx.fillText(label,at.x,at.y-49*zoom);ctx.restore();
}
export function hitHomeGift(p,mx,my,point,zoom){if(!p)return false;const a=point(p.x,p.y);return Math.abs(mx-a.x)<=40*zoom&&my>=a.y-70*zoom&&my<=a.y+18*zoom;}
export function drawGatheringCalm(ctx,s,d,point,zoom){const p=homeGatheringSpot(s,d);if(!p)return;const a=point(p.x,p.y);ctx.save();ctx.strokeStyle='#fff6ca70';ctx.lineWidth=1.5*zoom;ctx.setLineDash([5*zoom,7*zoom]);ctx.beginPath();ctx.ellipse(a.x,a.y,110*zoom,55*zoom,0,0,Math.PI*2);ctx.stroke();ctx.restore();}
