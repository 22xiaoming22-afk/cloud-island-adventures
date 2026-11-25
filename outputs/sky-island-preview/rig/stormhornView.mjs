import {STORMHORN_BOSS,bossMoveHint} from './stormhornBoss.mjs';

export const stormhornKind='stormhorn-guardian';
export function bossPhase(o){return o?.hp>0&&o.hp<=(o.maxHp||STORMHORN_BOSS.hp)/2?'Storm phase':'Guardian phase';}
const finite=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
const clamp=n=>Math.max(0,Math.min(1,n));
function ring(ctx,p,r,z,progress){ctx.beginPath();ctx.ellipse(p.x,p.y,r*49.5*z,r*25.45*z,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.beginPath();ctx.ellipse(p.x,p.y,r*49.5*z*progress,r*25.45*z*progress,0,0,Math.PI*2);ctx.stroke();}
function line(ctx,from,to,project,z,radius=.4){
 const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy)||1,px=-dy/length*radius,py=dx/length*radius;
 const corners=[[from.x+px,from.y+py],[to.x+px,to.y+py],[to.x-px,to.y-py],[from.x-px,from.y-py]].map(([x,y])=>project(x,y));
 ctx.beginPath();corners.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fill();ctx.stroke();
 const a=project(from.x,from.y),b=project(to.x,to.y);ctx.setLineDash([5*z,5*z]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.setLineDash([]);
}
export function drawStormhornWarning(ctx,o,project,z){
 const intent=o?.intent;if(o?.kind!==stormhornKind||o.hp<=0||!(o.windup>0)||!intent||!finite(intent))return false;
 const origin=finite(intent.origin)?intent.origin:o,p=project(origin.x,origin.y),duration=Number.isFinite(intent.duration)&&intent.duration>0?intent.duration:STORMHORN_BOSS.windup,progress=clamp(1-o.windup/duration);
 ctx.save();ctx.fillStyle='#e5ae4138';ctx.strokeStyle='#ffdb86';ctx.lineWidth=2*z;
 if(intent.move==='boss-stomp')ring(ctx,project(intent.x,intent.y),intent.radius||3,z,progress);
 else if(intent.move==='boss-charge'){const radius=intent.radius||.85;line(ctx,origin,intent,project,z,radius);for(const cap of [origin,intent]){const end=project(cap.x,cap.y);ctx.beginPath();ctx.ellipse(end.x,end.y,radius*49.5*z,radius*25.45*z,0,0,Math.PI*2);ctx.fill();ctx.stroke();}}
 else if(intent.move==='boss-thunder'){ctx.fillStyle='#83dce82b';ctx.strokeStyle='#a9eef6';for(const target of intent.targets||[])if(finite(target)){line(ctx,origin,target,project,z,.25);ring(ctx,project(target.x,target.y),intent.radius||.65,z,progress);}}
 else{ctx.restore();return false;}
 ctx.font=`750 ${12*z}px Inter, Noto Sans TC, sans-serif`;ctx.textAlign='center';ctx.fillStyle='#fff7d8';ctx.strokeStyle='#3e443a';ctx.lineWidth=3*z;
 const hint=intent.move==='boss-stomp'?'MOVE OUT!':intent.move==='boss-charge'?'STEP ASIDE!':'DODGE THE SPARKS!';ctx.strokeText(hint,p.x,p.y+26*z);ctx.fillText(hint,p.x,p.y+26*z);ctx.restore();return true;
}

export function mountStormhornHud({getState,getContext,travel,challenge=()=>{},showLocator=true}){
 const locator=document.createElement('button');locator.className='stormhorn-locator';locator.type='button';locator.setAttribute('aria-label','Find Storm Bull Boss');
 locator.innerHTML='<span class="stormhorn-thumb" role="img" aria-label="Storm Bull"></span><span><strong>Big Boss</strong><small>Storm Bull</small></span>';
 if(showLocator)document.querySelector('.travel').append(locator);
 const hud=document.createElement('section');hud.className='stormhorn-hud';hud.id='stormhorn-health';hud.hidden=true;hud.setAttribute('aria-label','Storm Bull health');
 hud.innerHTML='<div><strong>Storm Bull</strong><span></span></div><div class="stormhorn-health-track" role="progressbar" aria-label="Boss health"><i></i></div><p></p>';
 document.querySelector('.stage').append(hud);
 const label=locator.querySelector('strong'),bar=hud.querySelector('[role=progressbar]'),fill=hud.querySelector('i');let last='';
 const find=()=>getState().objects.find(o=>o.kind===stormhornKind);
 locator.onclick=()=>{const o=find();if(o?.hp>0)travel(o);else if(o)challenge(o);};
 return{update(){const s=getState(),context=getContext(),o=find();locator.disabled=!o;label.textContent=!o?'Boss trail':o.hp<=0?'Boss cleared ✓':'Big Boss';locator.setAttribute('aria-label',o?.hp<=0?'Choose a Storm Bull rematch':'Find Storm Bull Boss');
  const nearby=!!o&&o.hp>0&&context.outside&&Math.hypot(s.hero.x-o.x,s.hero.y-o.y)<=9.5;document.querySelector('.game-sidebar')?.toggleAttribute('data-boss-battle',nearby&&!context.creative);hud.hidden=!nearby;if(!nearby){last='';return;}
  const max=Math.max(1,o.maxHp||STORMHORN_BOSS.hp),hp=Math.max(0,Math.min(max,o.hp)),phase=bossPhase(o),hint=context.paused?'Paused':context.creative?'Free Build · no attacks':o.intent?bossMoveHint(o.intent):phase==='Storm phase'?'Stay calm. Dodge, then strike.':'Watch the glow. Dodge, then strike.',key=[hp,max,phase,hint].join('|');if(key===last)return;last=key;
  hud.querySelector('span').textContent=`${hp} / ${max}`;bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax',String(max));bar.setAttribute('aria-valuenow',String(hp));fill.style.width=(hp/max*100)+'%';hud.dataset.phase=phase;hud.querySelector('p').textContent=hint;
 },locator,hud};
}
