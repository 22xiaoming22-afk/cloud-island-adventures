export function isSelectedEnemy(enemy,target){return enemy===target&&enemy.type==='slime'&&enemy.hp>0;}

export function drawTargetRing(ctx,p,size,zoom){
 const radius=Math.max(25,Math.min(46,size*.3))*zoom;
 ctx.save();ctx.translate(p.x,p.y+2*zoom);
 ctx.fillStyle='#f9d87b18';ctx.strokeStyle='#163d35cc';ctx.lineWidth=6*zoom;
 ctx.beginPath();ctx.ellipse(0,0,radius,radius*.39,0,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.strokeStyle='#ffe59a';ctx.lineWidth=2.5*zoom;ctx.shadowColor='#f8d77f';ctx.shadowBlur=7*zoom;ctx.stroke();
 ctx.shadowBlur=0;ctx.strokeStyle='#fff8d9';ctx.lineWidth=1.2*zoom;
 ctx.beginPath();ctx.ellipse(0,0,radius+5*zoom,radius*.39+3*zoom,0,.15,Math.PI-.15);ctx.stroke();
 ctx.restore();
}

// Two tapered silk strips follow the flight direction. No random per-frame
// particles, star sprites, or opaque glow disks that obscure the creature.
export function drawRibbonFlight(ctx,p,angle,zoom,travel){
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);ctx.scale(zoom,zoom);
 for(let strand=0;strand<2;strand++){
  const phase=travel*5+strand*Math.PI;
  const center=t=>Math.sin(t*7-phase)*9*Math.sin(t*Math.PI)+(strand?2:-2);
  const width=t=>Math.sin(t*Math.PI)*3.8+.2;
  const gradient=ctx.createLinearGradient(-62,0,3,0);
  gradient.addColorStop(0,'#db788200');gradient.addColorStop(.3,strand?'#f3c19177':'#c8617899');gradient.addColorStop(.8,strand?'#ffe6b9':'#f4a1ae');gradient.addColorStop(1,'#fff3d5');
  ctx.beginPath();for(let i=0;i<=28;i++){const t=i/28,x=-62*(1-t),y=center(t)+width(t);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);}
  for(let i=28;i>=0;i--){const t=i/28;ctx.lineTo(-62*(1-t),center(t)-width(t));}ctx.closePath();ctx.fillStyle=gradient;ctx.fill();
  ctx.beginPath();for(let i=0;i<=28;i++){const t=i/28,x=-62*(1-t),y=center(t)-width(t);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);}ctx.strokeStyle=strand?'#ffeac791':'#ffe0cf77';ctx.lineWidth=.7;ctx.stroke();
 }
 ctx.restore();
}
