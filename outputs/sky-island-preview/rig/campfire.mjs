// Small, layered fire; deterministic motion keeps separate hearths out of sync.
export function drawCampfire(ctx,x,y,scale,time,seed=0,reduced=false){
 const t=reduced?0:time,phase=seed*1.73;
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 const oval=(x,y,rx,ry,fill)=>{ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();};
 const glow=(x,y,r,inner,outer)=>{const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,inner);g.addColorStop(1,outer);return g;};
 oval(0,3,29,13,'#17251d50');
 oval(0,0,49,25,glow(0,0,49,'#ffac473b','#ff9a3200'));
 oval(0,0,22,10,'#38332b');
 // Rounded stone rim with shaded faces and small broken highlights.
 const stone=i=>{const a=i*Math.PI*2/11,sx=Math.cos(a)*24,sy=Math.sin(a)*11;
  oval(sx,sy+1,5.7,4.4,'#514d40');
  const g=ctx.createLinearGradient(sx,sy-5,sx+2,sy+4);g.addColorStop(0,'#b3aa8d');g.addColorStop(.5,'#827e68');g.addColorStop(1,'#595d4d');
  oval(sx,sy-1,5.5,3.8,g);
  ctx.strokeStyle='#d1c6a04d';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(sx-3,sy-2);ctx.lineTo(sx,sy-3);ctx.stroke();
 };
 for(let i=6;i<11;i++)stone(i);
 // Charred logs: rounded ends, bark grain and glowing cracks.
 for(const angle of [-.36,.44]){ctx.save();ctx.rotate(angle);
  ctx.lineCap='round';ctx.lineWidth=7;ctx.strokeStyle='#3d2c21';ctx.beginPath();ctx.moveTo(-18,0);ctx.lineTo(18,0);ctx.stroke();
  ctx.lineWidth=1;ctx.strokeStyle='#8c5b35';for(let j=0;j<3;j++){ctx.beginPath();ctx.moveTo(-16,-2+j*2);ctx.lineTo(16,-1+j*1.5);ctx.stroke();}
  oval(18,0,2.1,3.5,'#876041');oval(18,0,1,2,'#4e382a');ctx.restore();
 }
 oval(0,-2,16,6,glow(0,-2,17,'#ffa52cb0','#f2571000'));
 // Overlapping translucent tongues, not three nested solid teardrops.
 ctx.globalCompositeOperation='screen';
 for(let i=0;i<7;i++){
  const q=t*(2.3+i*.13)+phase+i*2.1,bx=(i-3)*3.1;
  const h=18+(3-Math.abs(i-3))*4+Math.sin(q)*3;
  const tip=bx+Math.sin(q*.83)*4,w=3.5+Math.sin(q+1)*.7;
  const g=ctx.createLinearGradient(0,-2,0,-h);g.addColorStop(0,'#fff2bbd9');g.addColorStop(.25,'#ffc555ba');g.addColorStop(.65,'#f9842599');g.addColorStop(1,'#e9511000');
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(bx-w,0);ctx.bezierCurveTo(bx-w*1.6,-h*.35,tip-4,-h*.55,tip,-h);ctx.bezierCurveTo(tip+3,-h*.65,bx+w*1.4,-h*.28,bx+w,0);ctx.closePath();ctx.fill();
 }
 for(let i=0;i<5;i++){const life=((t*.34+i*.21+seed*.07)%1+1)%1;
  ctx.globalAlpha=(1-life)*.55;oval(Math.sin(i*3+life*5+phase)*(3+life*8),-10-life*35,.65*(1-life)+.2,1.15*(1-life)+.2,'#ffce77');
 }
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 // Wisps stay subtle so the landscape remains readable.
 if(!reduced)for(let i=0;i<3;i++){const life=(t*.16+i/3+seed*.11)%1;
  oval(Math.sin(life*4+phase)*8,-25-life*30,4+life*6,3+life*4,glow(Math.sin(life*4+phase)*8,-25-life*30,11,`rgba(163,158,143,${Math.sin(life*Math.PI)*.08})`,'#9c988b00'));
 }
 for(let i=0;i<6;i++)stone(i);
 ctx.restore();
}
