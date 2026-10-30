// Visual-only decoration: the cave engine remains the authority for movement.
export const CAVE_ART={floor:'/assets/cultivation/cave-ground-v1.png',rock:'/assets/cultivation/cave-rock-v1.png',lamp:'/assets/cultivation/cave-lantern-v1.png'};
const groundPatterns=new WeakMap();
export const caveLampLight=(p,s)=>({x:p.x-23*s,y:p.y-19*s,radius:112*s});
export function clearCaveLampFog(c,p,s){const q=caveLampLight(p,s),g=c.createRadialGradient(q.x,q.y,8*s,q.x,q.y,q.radius);g.addColorStop(0,'#ffffffff');g.addColorStop(.32,'#ffffffed');g.addColorStop(.65,'#ffffff8c');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.beginPath();c.arc(q.x,q.y,q.radius,0,Math.PI*2);c.fill();}
export function drawCaveGround(c,im,p,s,x,y){
 c.save();c.beginPath();c.moveTo(p.x-36*s,p.y);c.lineTo(p.x,p.y-19*s);c.lineTo(p.x+36*s,p.y);c.lineTo(p.x,p.y+19*s);c.closePath();c.clip();
 c.fillStyle='#46504a';c.fillRect(p.x-37*s,p.y-20*s,74*s,40*s);
 if(im?.naturalWidth){let bank=groundPatterns.get(c);if(!bank){bank=new WeakMap();groundPatterns.set(c,bank);}let pattern=bank.get(im);if(!pattern){pattern=c.createPattern(im,'repeat');if(pattern)bank.set(im,pattern);}if(pattern){pattern.setTransform({a:.28*s,b:.14*s,c:-.28*s,d:.14*s,e:p.x-(x-y)*36*s,f:p.y-(x+y)*19*s});c.fillStyle=pattern;c.fillRect(p.x-37*s,p.y-20*s,74*s,40*s);}}
 c.fillStyle='#10191c12';c.fillRect(p.x-37*s,p.y-20*s,74*s,40*s);c.restore();
}
export function drawCaveRock(c,im,p,s,x,y,fade=false){
 c.save();c.globalAlpha=fade?.38:1;
 c.fillStyle='#07101766';c.beginPath();c.ellipse(p.x,p.y+5*s,34*s,13*s,0,0,Math.PI*2);c.fill();
 if(im?.naturalWidth){const width=(80+(x*17+y*13)%17)*s,height=width*im.naturalHeight/im.naturalWidth;c.translate(p.x,p.y+15*s);c.scale((x+y)%2?-1:1,1);c.drawImage(im,-width/2,-height,width,height);}
 else{c.fillStyle='#34434a';c.beginPath();c.ellipse(p.x,p.y-20*s,35*s,34*s,.2,0,Math.PI*2);c.fill();}c.restore();
}
export function drawCaveLamp(c,im,p,s,time){
 p={x:p.x-23*s,y:p.y-3*s};
 c.save();c.fillStyle='#080d10aa';c.beginPath();c.ellipse(p.x,p.y+2*s,14*s,5*s,0,0,Math.PI*2);c.fill();
 if(im?.naturalWidth){const w=42*s,h=w*im.naturalHeight/im.naturalWidth;c.drawImage(im,p.x-w/2,p.y-h+5*s,w,h);}
 const q={x:p.x,y:p.y-16*s},r=(49+Math.sin(time*2.4+p.x*.01)*2)*s,g=c.createRadialGradient(q.x,q.y,2*s,q.x,q.y,r);g.addColorStop(0,'#ffdc9650');g.addColorStop(.4,'#eead4220');g.addColorStop(1,'#eead4200');c.fillStyle=g;c.beginPath();c.arc(q.x,q.y,r,0,Math.PI*2);c.fill();c.restore();
}
