import {skyProfile} from './coastalWildlife.mjs';
export function drawSkyThreats(ctx,f,point,zoom,display=null,now=0){
 ctx.save();
 for(const raw of f.foes){const o=display?display.actor(raw,now):raw;
  if(o.hp<=0)continue;const p=point(o.x,o.y),intent=o.intent;
  if(intent&&o.windup>0){
   const progress=1-o.windup/intent.duration,color=skyProfile(o).color;
   ctx.strokeStyle=color;ctx.fillStyle=color+'35';ctx.lineWidth=2.5*zoom;
   if(intent.move==='pulse'||intent.move==='peck'){
    const rx=intent.radius*49.5*zoom,ry=intent.radius*25.45*zoom;
    ctx.beginPath();ctx.ellipse(p.x,p.y,rx,ry,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.ellipse(p.x,p.y,rx*Math.max(.05,progress),ry*Math.max(.05,progress),0,0,Math.PI*2);ctx.stroke();
   }else{
    const end=point(intent.x,intent.y);
    ctx.lineWidth=(intent.move==='dash'?22:12)*zoom;ctx.strokeStyle=color+'45';ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(end.x,end.y);ctx.stroke();
    ctx.lineWidth=2*zoom;ctx.strokeStyle=color;ctx.setLineDash([7*zoom,5*zoom]);ctx.stroke();ctx.setLineDash([]);
    ctx.beginPath();ctx.ellipse(end.x,end.y,27*zoom,14*zoom,0,0,Math.PI*2);ctx.stroke();
   }
  }
  if(o.skyPulse>0){const progress=1-o.skyPulse/.36;ctx.globalAlpha=1-progress;ctx.strokeStyle=skyProfile(o).color;ctx.lineWidth=3*zoom;ctx.beginPath();ctx.ellipse(p.x,p.y,skyProfile(o).skyRadius*49.5*zoom*progress,skyProfile(o).skyRadius*25.45*zoom*progress,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}
 }
 for(const shot of display?display.shots(now):f.shots||[]){const p=point(shot.x,shot.y,40);ctx.fillStyle=shot.color;ctx.strokeStyle='#fff9e7';ctx.lineWidth=2*zoom;ctx.beginPath();ctx.ellipse(p.x,p.y,8*zoom,5*zoom,Math.atan2(shot.dx+shot.dy,(shot.dx-shot.dy)*2),0,Math.PI*2);ctx.fill();ctx.stroke();}
 ctx.restore();
}
