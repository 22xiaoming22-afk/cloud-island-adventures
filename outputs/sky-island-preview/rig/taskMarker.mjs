// Visual only: callers select one current objective and enforce visibility.
export function hitTaskMarker(mx,my,p,z){
 if(![mx,my,p?.x,p?.y,z].every(Number.isFinite)||z<=0)return false;
 return Math.hypot(mx-p.x,my-(p.y-100*z))<=25*z||((mx-p.x)/(44*z))**2+((my-p.y-5*z)/(24*z))**2<=1;
}
export function drawTaskMarker(c,p,z,{label='',ready=false,near=false,time=0,reduced=false}={}){
 if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y)||!Number.isFinite(z)||z<=0)return false;
 const pulse=reduced?0:Math.sin(time*3)*2;
 c.save();c.textAlign='center';c.lineWidth=3*z;c.fillStyle='#ffdc692b';c.strokeStyle='#ffe39a';
 c.beginPath();c.ellipse(p.x,p.y+5*z,(38+pulse)*z,17*z,0,0,Math.PI*2);c.fill();c.stroke();
 const talk=!ready&&/^talk\b/i.test(label);
 c.fillStyle=talk?'#175471':'#284637';c.beginPath();c.arc(p.x,p.y-100*z,18*z,0,Math.PI*2);c.fill();c.stroke();
 c.fillStyle=talk?'#e5f7ff':'#ffe39a';
 if(talk){c.beginPath();c.roundRect(p.x-10*z,p.y-107*z,20*z,13*z,4*z);c.fill();c.beginPath();c.moveTo(p.x-5*z,p.y-95*z);c.lineTo(p.x-6*z,p.y-90*z);c.lineTo(p.x+1*z,p.y-95*z);c.fill();}
 else{c.font=`bold ${25*z}px Inter, Noto Sans TC, sans-serif`;c.fillText(ready?'✓':'!',p.x,p.y-91*z);}
 if(near&&label){c.font=`bold ${16*z}px Inter, Noto Sans TC, sans-serif`;c.lineWidth=5*z;c.strokeStyle='#173c34';c.strokeText(label,p.x,p.y-46*z);c.fillStyle='#fff3c6';c.fillText(label,p.x,p.y-46*z);}
 c.restore();return true;
}
