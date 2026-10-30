const finitePoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const palette=kind=>kind==='mist-bat'?{line:'#c9b7f0',light:'#f2e8ff',fill:'#b5a0df24'}:{line:'#b5d783',light:'#f1efc9',fill:'#aac97524'};
export const summonedRenderSize=(o,size)=>size*(o?.isSummoned===true?.76:1);
function ring(ctx,p,rx,ry,color,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.ellipse(p.x,p.y,rx,ry,0,0,Math.PI*2);ctx.stroke();}

// The game locks spawn targets. Rendering never chooses a position or adds actors.
export function drawSummonWarning(ctx,o,point,zoom,time=0){
 const intent=o?.intent;
 if(o?.hp<=0||intent?.move!=='summon'||!Number.isFinite(o.windup)||o.windup<=0||!finitePoint(intent.origin)||!Number.isFinite(zoom)||zoom<=0)return false;
 const p=point(intent.origin.x,intent.origin.y);if(!finitePoint(p))return false;
 const duration=Number.isFinite(intent.duration)&&intent.duration>0?intent.duration:.8,progress=Math.max(0,Math.min(1,1-o.windup/duration)),color=palette(intent.summonKind);
 const targets=(Array.isArray(intent.targets)?intent.targets:[]).slice(0,2).map(q=>finitePoint(q)?point(q.x,q.y):null).filter(finitePoint);
 ctx.save();ctx.fillStyle=color.fill;ctx.beginPath();ctx.ellipse(p.x,p.y,49*zoom,24*zoom,0,0,Math.PI*2);ctx.fill();
 ring(ctx,p,49*zoom,24*zoom,color.line,1.4*zoom);ring(ctx,p,(30+progress*8)*zoom,(14+progress*4)*zoom,color.light,zoom);
 // Eight separated sigils leave the actual ground art visible beneath the cast.
 for(let i=0;i<8;i++){const a=i*Math.PI/4+(Number.isFinite(time)?time:0)*.18,x=p.x+Math.cos(a)*41*zoom,y=p.y+Math.sin(a)*20*zoom,r=(2+progress)*zoom;ctx.fillStyle=i%2?color.light:color.line;ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();ctx.fill();}
 for(const q of targets){ctx.strokeStyle=color.line;ctx.lineWidth=zoom;ctx.setLineDash([3*zoom,6*zoom]);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.setLineDash([]);ring(ctx,q,(13+progress*7)*zoom,(6+progress*3)*zoom,color.line,1.4*zoom);ctx.globalAlpha=.35+progress*.45;ctx.fillStyle=color.light;ctx.beginPath();ctx.ellipse(q.x,q.y-(5+progress*9)*zoom,3*zoom,(4+progress*3)*zoom,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;}
 ctx.font=`600 ${11*zoom}px Inter, Noto Sans TC, sans-serif`;ctx.textAlign='center';ctx.strokeStyle='#243529';ctx.lineWidth=3*zoom;ctx.fillStyle=color.light;ctx.strokeText('Calling allies!',p.x,p.y+37*zoom);ctx.fillText('Calling allies!',p.x,p.y+37*zoom);ctx.restore();return true;
}

export function drawSummonedArrival(ctx,o,p,zoom){
 if(o?.isSummoned!==true||o.hp<=0||!finitePoint(p)||!Number.isFinite(zoom)||zoom<=0)return false;
 const age=Number.isFinite(o.summonedAge)?Math.max(0,o.summonedAge):1;
 if(age>=1.3)return false;
 const t=age/1.3,color=palette(o.kind);ctx.save();ctx.globalAlpha=(1-t)*.7;
 ring(ctx,p,(15+t*18)*zoom,(7+t*9)*zoom,color.line,1.7*zoom);
 for(let i=0;i<4;i++){const a=i*Math.PI/2+t*2;ctx.fillStyle=color.light;ctx.beginPath();ctx.ellipse(p.x+Math.cos(a)*18*zoom,p.y-(8+t*26)*zoom+Math.sin(a)*7*zoom,1.6*zoom,2.5*zoom,0,0,Math.PI*2);ctx.fill();}
 ctx.restore();return true;
}

export function drawSummonedTag(ctx,o,p,size,zoom){
 if(o?.isSummoned!==true||o.hp<=0||!finitePoint(p)||!Number.isFinite(size)||size<=0||!Number.isFinite(zoom)||zoom<=0)return false;
 ctx.save();ctx.font=`600 ${9*zoom}px Inter, Noto Sans TC, sans-serif`;ctx.textAlign='center';ctx.strokeStyle='#233b31';ctx.lineWidth=3*zoom;ctx.fillStyle='#e3e9ce';ctx.strokeText('Summoned Imp',p.x,p.y-size-10*zoom);ctx.fillText('Summoned Imp',p.x,p.y-size-10*zoom);ctx.restore();return true;
}
