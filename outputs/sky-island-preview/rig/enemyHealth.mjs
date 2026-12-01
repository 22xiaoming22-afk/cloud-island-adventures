export function drawEnemyHealth(ctx,p,size,scale,hp,maxHp=3,hero=null){
 if(!(hp>0&&maxHp>0))return;
 const ui=Math.max(1,Math.min(1.5,scale));
 const width=76*ui,height=10*ui,y=p.y-size-12*ui;
 const clearance=hero?hero.size*.33+width/2+16*ui:0;
 let center=p.x;
 if(hero&&Math.abs(p.x-hero.x)<clearance&&y>hero.y-hero.size*.86&&y<hero.y+6*ui){
  const direction=p.x>=hero.x?1:-1;
  const beside=hero.x+direction*clearance;
  const margin=width/2+18*ui;
  center=beside>=margin&&beside<=hero.viewportWidth-margin?beside:hero.x-direction*clearance;
 }
 const x=center-width/2;
 scale=ui;
 ctx.save();ctx.fillStyle='#b49a65';ctx.fillRect(x-2*scale,y-2*scale,width+4*scale,height+4*scale);ctx.fillStyle='#281b20e8';ctx.fillRect(x-1*scale,y-1*scale,width+2*scale,height+2*scale);
 ctx.fillStyle='#ef5350';ctx.fillRect(x,y,width*Math.max(0,Math.min(1,hp/maxHp)),height);
 ctx.fillStyle='#ffaaa466';ctx.fillRect(x,y,width*Math.max(0,Math.min(1,hp/maxHp)),1.5*scale);
 ctx.restore();
 // Shape plus colour: hostile creatures never share the round chat badge.
 ctx.save();ctx.translate(x-9*scale,y+3*scale);ctx.fillStyle='#a92f3b';ctx.strokeStyle='#fff5df';ctx.lineWidth=1.5*scale;ctx.beginPath();ctx.moveTo(0,-7*scale);ctx.lineTo(7*scale,0);ctx.lineTo(0,7*scale);ctx.lineTo(-7*scale,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#fff5df';ctx.font=`bold ${9*scale}px Inter, Noto Sans TC, sans-serif`;ctx.textAlign='center';ctx.fillText('×',0,3*scale);ctx.restore();
}
