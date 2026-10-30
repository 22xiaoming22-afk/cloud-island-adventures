/** Approved preview animation; complete sprites avoid alpha-slice shimmer. */
export function startPalaceMotion(canvas: HTMLCanvasElement, isPlaying: () => boolean): () => void {
 const context = canvas.getContext('2d');
 if (!context) return () => {};
 const ctx: CanvasRenderingContext2D = context;
 const settings = { mist: .65, riders: true, speed: .8 };
 const images = ['/assets/cultivation/palace-rider-jade.png', '/assets/cultivation/palace-rider-silk.png'].map(src => { const image = new Image(); image.src = src; return image; });
 let stopped = false, frame = 0;
 const seed=(n: number)=>{const q=Math.sin(n*127.1+311.7)*43758.5453;return q-Math.floor(q)};
 let time=9,last=0;
 function size(){const box=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(box.width*dpr);canvas.height=Math.round(box.height*dpr);ctx.setTransform(canvas.width/2048,0,0,canvas.height/1056,0,-112*canvas.height/1056);ctx.imageSmoothingQuality='high'}
 function haze(x: number, y: number, rx: number, ry: number, a: number){ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(235,244,229,${a})`);g.addColorStop(.38,`rgba(225,240,229,${a*.6})`);g.addColorStop(1,'rgba(225,242,232,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore()}
 function clouds(t: number,front: boolean){for(let i=0;i<15;i++){const speed=front?.028:.016;const x=1260+seed(i+40)*800+Math.sin(t*speed+i)*110,y=(front?820:475)+seed(i+90)*(front?300:285);haze(x,y,100+seed(i)*200,15+seed(i+1)*(front?42:25),(front?.12:.07)*settings.mist)}}
 function waterfalls(t: number){const falls=[[1400,698,16,140],[1559,682,19,128],[1664,675,16,120],[1258,865,17,285],[1670,1070,24,98]];ctx.save();ctx.globalCompositeOperation='screen';for(const [x,y,w,h] of falls){for(let i=0;i<26;i++){const p=(seed(i+x)+t*(.19+seed(i+2)*.13))%1;const xx=x+(seed(i+101)-.5)*w+p*p*3;const gr=ctx.createLinearGradient(xx,y+p*h-14,xx,y+p*h+17);gr.addColorStop(0,'rgba(225,252,249,0)');gr.addColorStop(.55,'rgba(225,252,249,.16)');gr.addColorStop(1,'rgba(225,252,249,0)');ctx.strokeStyle=gr;ctx.lineWidth=.7+seed(i+4)*1.5;ctx.beginPath();ctx.moveTo(xx,y+p*h-14);ctx.quadraticCurveTo(xx+2,y+p*h,xx-1,y+p*h+17);ctx.stroke()}haze(x,y+h,w*4,22,.10+Math.sin(t*.6)*.01)}ctx.restore()}
 const smooth=(x: number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 function flight(t: number, i: number){const u=((t/[36,44,52][i]+[0,.37,.68][i])%1);return {x:1190+u*990,y:[590,440,690][i]-Math.sin(u*Math.PI)*[145,115,180][i]-u*55,u,size:[208,126,93][i]*(1-u*.18),a:smooth(u/.14)*smooth((1-u)/.13)*[1,.9,.76][i]}}
 function drawRider(t: number, i: number){const f=flight(t,i),img=images[i%2];if(!img.complete||!img.naturalWidth)return;ctx.save();ctx.translate(f.x,f.y);const angle=-.055-Math.cos(f.u*Math.PI)*.065;ctx.rotate(angle);ctx.globalAlpha=f.a;
  const trail=ctx.createLinearGradient(-f.size*1.45,0,-f.size*.1,0);trail.addColorStop(0,'rgba(211,235,221,0)');trail.addColorStop(.75,'rgba(231,242,221,.13)');trail.addColorStop(1,'rgba(255,239,191,.42)');ctx.strokeStyle=trail;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-f.size*1.45,6);ctx.bezierCurveTo(-f.size,Math.sin(t*.8+i)*5,-f.size*.45,-1,0,0);ctx.stroke();
  const h=f.size*img.naturalHeight/img.naturalWidth;
  // One continuous alpha-composited image avoids shimmering slice seams.
  ctx.drawImage(img,-f.size*.52,-h*.88,f.size,h);
  ctx.restore()}
 function paint(t: number){ctx.clearRect(0,0,2048,1168);ctx.save();ctx.beginPath();ctx.rect(1148,112,900,1056);ctx.clip();clouds(t,false);waterfalls(t);if(settings.riders){drawRider(t,2);drawRider(t,1);drawRider(t,0)}clouds(t,true);
  for(let i=0;i<27;i++){const x=1210+seed(i+200)*815+Math.sin(t*.11+i)*9,y=180+((seed(i+300)*920-t*(2+seed(i)*4))%920+920)%920;const a=.1+seed(i+400)*.1;ctx.fillStyle=`rgba(255,223,148,${a})`;ctx.shadowColor='#ffe3a3';ctx.shadowBlur=5;ctx.beginPath();ctx.arc(x,y,.7+seed(i+50)*1.1,0,Math.PI*2);ctx.fill()}ctx.shadowBlur=0;ctx.restore()}

 const observer = new ResizeObserver(() => { size(); paint(time); });
 observer.observe(canvas);
 function tick(now: number) {
   if (stopped) return;
   if (last && isPlaying() && !document.hidden) time += Math.min((now-last)/1000,.05)*settings.speed;
   last = now;
   if (isPlaying() && !document.hidden) paint(time);
   frame = requestAnimationFrame(tick);
 }
 const loaded = () => { if (!stopped) paint(time); };
 images.forEach(image => image.addEventListener('load', loaded));
 size(); paint(time); frame = requestAnimationFrame(tick);
 return () => {
   stopped = true;
   cancelAnimationFrame(frame);
   observer.disconnect();
   images.forEach(image => image.removeEventListener('load', loaded));
 };
}
