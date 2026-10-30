export const SEAL_PICTURES=['Sun','Moon','Star'];
export const SEAL_CLUE='Sun → Moon → Star';
// The painted stone and its word label are one touch target. The label is
// drawn at y + 29, so a centre-only diamond excludes the part children read.
export function pictureSealHit(mx,my,p,z=1){return z>0&&Math.abs(mx-p.x)<=42*z&&my>=p.y-24*z&&my<=p.y+40*z;}
export function sealChoice(progress,index){
 if(progress?.phase!=='work')return{accepted:false,message:'Talk to Jade Pangolin first.'};
 if(index!==progress.step)return{accepted:false,message:index<progress.step?'That stone is already glowing.':'Read the tablet: '+SEAL_CLUE+'. Find '+SEAL_PICTURES[progress.step]+'.'};
 return{accepted:true,message:SEAL_PICTURES[index]+' is glowing!'};
}
function symbol(c,name,x,y,r){
 c.beginPath();if(name==='Sun'){c.arc(x,y,r*.5,0,Math.PI*2);c.fill();for(let i=0;i<8;i++){const a=i*Math.PI/4;c.moveTo(x+Math.cos(a)*r*.7,y+Math.sin(a)*r*.7);c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}c.stroke();}
 else if(name==='Moon'){c.arc(x,y,r*.85,.5,Math.PI*1.6);c.quadraticCurveTo(x-r*.1,y,x+r*.75,y+r*.4);c.fill();}
 else{for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,d=i%2?r*.4:r;const px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;if(!i)c.moveTo(px,py);else c.lineTo(px,py);}c.closePath();c.fill();}
}
export function drawPictureSeal(c,p,z,index,lit){
 c.save();c.translate(p.x,p.y);c.scale(z,z);c.fillStyle='#152c2b55';c.beginPath();c.ellipse(0,5,31,13,0,0,Math.PI*2);c.fill();
 const stone=c.createLinearGradient(0,-14,0,8);stone.addColorStop(0,lit?'#b9b58b':'#69776c');stone.addColorStop(1,'#344e47');c.fillStyle=stone;c.strokeStyle=lit?'#f6d78c':'#91a093';c.lineWidth=2;c.beginPath();c.ellipse(0,-3,28,16,0,0,Math.PI*2);c.fill();c.stroke();
 c.fillStyle=lit?'#ffe6a7':'#ddd8bc';c.strokeStyle=c.fillStyle;c.lineWidth=1.8;symbol(c,SEAL_PICTURES[index],0,-5,10);c.font='600 12px Inter, Noto Sans TC, sans-serif';c.textAlign='center';c.fillStyle='#fff1ce';c.strokeStyle='#152b29';c.lineWidth=3;c.strokeText(SEAL_PICTURES[index],0,29);c.fillText(SEAL_PICTURES[index],0,29);c.restore();
}
export function drawSealTablet(c,p,z){
 c.save();c.translate(p.x,p.y);c.scale(z,z);c.fillStyle='#10272266';c.beginPath();c.ellipse(0,7,75,13,0,0,Math.PI*2);c.fill();const stone=c.createLinearGradient(0,-72,0,0);stone.addColorStop(0,'#a7a68b');stone.addColorStop(1,'#596958');c.fillStyle=stone;c.strokeStyle='#c3b794';c.lineWidth=2;c.beginPath();c.roundRect(-73,-70,146,70,8);c.fill();c.stroke();c.strokeStyle='#596452';c.lineWidth=1;c.strokeRect(-64,-61,128,52);c.fillStyle='#ffe2a0';c.strokeStyle=c.fillStyle;c.lineWidth=1.5;for(let i=0;i<3;i++)symbol(c,SEAL_PICTURES[i],(i-1)*42,-40,11);c.font='bold 10px Inter, Noto Sans TC, sans-serif';c.textAlign='center';c.fillText(SEAL_CLUE,0,-15);c.restore();
}
