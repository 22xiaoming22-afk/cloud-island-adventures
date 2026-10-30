// Keep the same outline as waterAt(). Static detail is painted once per lake;
// only a few broken highlights and small ripples move on the live canvas.
const surfaces=new Map();
export function traceLake(c,w,h,seed,scale=1){c.beginPath();for(let i=0;i<=96;i++){const a=i/96*Math.PI*2,r=1+.08*Math.sin(a*3+seed)+.045*Math.cos(a*5-seed),x=Math.cos(a)*w*r*scale,y=Math.sin(a)*h*r*scale;if(i)c.lineTo(x,y);else c.moveTo(x,y);}c.closePath();}
const noise=(i,seed)=>{const n=Math.sin(i*127.1+seed*311.7)*43758.5453;return n-Math.floor(n);};
function base(w,h,seed){const id=[w,h,seed].join(':');if(surfaces.has(id))return surfaces.get(id);const pad=18,canvas=document.createElement('canvas');canvas.width=Math.ceil((w*2.3+pad*2)*2);canvas.height=Math.ceil((h*2.3+pad*2)*2);const c=canvas.getContext('2d'),cx=canvas.width/4,cy=canvas.height/4;c.scale(2,2);c.translate(cx,cy);
 // Thin translucent layers let the grass show through the bank. An opaque
 // olive ring made even the irregular outline read as a pasted-on sticker.
 for(const [size,color]of [[1.035,'#334c3b16'],[1.022,'#64745426'],[1.010,'#a7ad8050']]){traceLake(c,w,h,seed,size);c.fillStyle=color;c.fill();}traceLake(c,w,h,seed);c.fillStyle='#427c79';c.fill();c.save();c.clip();
 // Elliptical depth falloff, not a circular gradient squeezed into a pond.
 c.save();c.scale(w,h);const depth=c.createRadialGradient(-.12,.10,.04,0,0,1.13);depth.addColorStop(0,'#285c66');depth.addColorStop(.40,'#367780');depth.addColorStop(.68,'#568f87');depth.addColorStop(.86,'#87ada0');depth.addColorStop(.96,'#a9bca1');depth.addColorStop(1,'#bec5a4');c.fillStyle=depth;c.fillRect(-1.3,-1.3,2.6,2.6);c.restore();
 const sky=c.createLinearGradient(0,-h,0,h);sky.addColorStop(0,'#dbe9df55');sky.addColorStop(.38,'#b8dad522');sky.addColorStop(.75,'#123f490c');sky.addColorStop(1,'#123f4938');c.fillStyle=sky;c.fillRect(-w*1.2,-h*1.2,w*2.4,h*2.4);
 // Fine submerged stones and uneven sandy shelves are visible near the bank.
 for(let i=0;i<155;i++){const a=noise(i,seed)*Math.PI*2,r=.78+noise(i+300,seed)*.30,x=Math.cos(a)*w*r,y=Math.sin(a)*h*r;c.fillStyle=['#d7d3ac35','#667f7238','#b9c6ac35'][i%3];c.beginPath();c.ellipse(x,y,1.2+noise(i+30,seed)*3,.5+noise(i+80,seed)*1.4,noise(i+500,seed)*.6,0,Math.PI*2);c.fill();}
 // Broken, dim bank reflections: no opaque mirrored scene covering the water.
 for(let i=0;i<44;i++){const x=(noise(i+600,seed)*2-1)*w*.90,y=-h*.78+noise(i+700,seed)*h*.57;c.strokeStyle=i%3?'#234c4524':'#edf1de2b';c.lineWidth=.8+noise(i+900,seed);c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+7,y-2,x+11,y+2,x+18+noise(i+800,seed)*17,y);c.stroke();}c.restore();
 // Irregular shallow coves, reeds and gravel are baked into the static bank.
 for(let i=0;i<18;i++){const a=noise(i+1900,seed)*Math.PI*2,r=1+.08*Math.sin(a*3+seed)+.045*Math.cos(a*5-seed),x=Math.cos(a)*w*r*.98,y=Math.sin(a)*h*r*.98;c.save();traceLake(c,w,h,seed);c.clip();c.translate(x,y);c.scale(1,.42);const shelf=c.createRadialGradient(0,0,1,0,0,12+noise(i+1950,seed)*20);shelf.addColorStop(0,'#c7c49a65');shelf.addColorStop(1,'#b7c9a000');c.fillStyle=shelf;c.fillRect(-34,-34,68,68);c.restore();}
 // Small clusters instead of identical pebbles evenly circling a thick lip.
 for(let i=0;i<30;i++){const a=noise(i+1000,seed)*Math.PI*2,r=1+.08*Math.sin(a*3+seed)+.045*Math.cos(a*5-seed),x=Math.cos(a)*w*r*1.023,y=Math.sin(a)*h*r*1.023;if(i%3===0){c.fillStyle='#526e534b';c.beginPath();c.ellipse(x+1,y+2,7,2.5,.2,0,Math.PI*2);c.fill();c.fillStyle='#858b73';c.beginPath();c.ellipse(x,y,3+i%4,1.5+i%2,.2,0,Math.PI*2);c.fill();c.fillStyle='#c8c8aa';c.beginPath();c.ellipse(x-1,y-.8,2+i%3,.7,0,0,Math.PI*2);c.fill();}else if(i%3===1){c.strokeStyle='#647e49';c.lineWidth=1;for(let j=-1;j<=1;j++){c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+j*3,y-4,x+j*4,y-7-i%5);c.stroke();}}}
 const value={canvas,x:-cx,y:-cy,width:canvas.width/2,height:canvas.height/2};if(surfaces.size>=16)surfaces.delete(surfaces.keys().next().value);surfaces.set(id,value);return value;
}
export function drawLakeSurface(c,p,z,w,h,seed,time=0,reduced=false){const lake=base(w,h,seed);c.save();c.translate(p.x,p.y);c.scale(z,z);c.drawImage(lake.canvas,lake.x,lake.y,lake.width,lake.height);traceLake(c,w,h,seed);c.clip();const t=reduced?0:time;
 for(let i=0;i<22;i++){const x=(noise(i+1200,seed)*2-1)*w*.86+Math.sin(t*.22+i)*2,y=(noise(i+1300,seed)*2-1)*h*.83,alpha=.06+.07*(.5+.5*Math.sin(t*.45+i*1.7));c.strokeStyle=`rgba(225,243,226,${alpha})`;c.lineWidth=.65;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+4,y-1,x+8,y+1,x+10+noise(i+1400,seed)*14,y);c.stroke();}
 for(let i=0;i<2;i++){const phase=((reduced?.35:t*.105)+i*.49)%1;c.strokeStyle=`rgba(209,235,218,${(1-phase)*.15})`;c.lineWidth=.7;c.beginPath();c.ellipse(w*(i?.34:-.22),h*(i?.34:-.18),4+phase*18,1.5+phase*7,0,0,Math.PI*2);c.stroke();}
 for(let i=0;i<3;i++){const x=w*(.38-i*.17),y=h*(.44-i*.26)+Math.sin(t*.3+i)*.35;c.fillStyle='#476e5555';c.beginPath();c.ellipse(x+1,y+1,6,2.5,0,0,Math.PI*2);c.fill();c.fillStyle='#71955f';c.beginPath();c.ellipse(x,y,4.5,2.3,-.15,0.2,Math.PI*2-.2);c.lineTo(x,y);c.fill();c.strokeStyle='#b7c48b';c.lineWidth=.5;c.beginPath();c.moveTo(x-2,y);c.lineTo(x+2,y-1);c.stroke();}c.restore();}
