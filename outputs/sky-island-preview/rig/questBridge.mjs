// World-space timber bridge: fixed geometry, no per-frame texture allocation.
export function drawQuestBridge(c,point,z,repaired){
 const p=(x,y,h=0)=>{const v=point(x,y);return{x:v.x,y:v.y-h*z};};
 function polygon(v,fill,stroke='#493824'){c.beginPath();v.forEach((a,i)=>i?c.lineTo(a.x,a.y):c.moveTo(a.x,a.y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=.8*z;c.stroke();}}
 function line(a,b,color,width){c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=color;c.lineWidth=width*z;c.stroke();}
 c.save();
 // Two grounded approaches remain when the middle span is broken.
 const spans=repaired?[[12.5,17.5]]:[[12.5,13.7],[16.3,17.5]];
 for(const[a,b]of spans){
  polygon([p(a,24.55,-5),p(b,24.55,-5),p(b,25.45,-5),p(a,25.45,-5)],'#173b3a35',null);
  polygon([p(a,25.43,9),p(b,25.43,9),p(b,25.43,2),p(a,25.43,2)],'#65482e');
  // Narrow planks with staggered weathering, grain, end nails and raised edges.
  let n=0;for(let x=a;x<b-.01;x+=.18,n++){
   const end=Math.min(x+.17,b),edge=!repaired&&((a<14&&end>b-.18)||(a>16&&x<a+.18));
   const corners=[p(x,24.57,9),p(end,24.57,9),p(end,edge?25.34:25.43,9),p(x,25.43,9)];
   polygon(corners,['#af8750','#b99461','#a67d49','#c09b68'][n%4]);
   for(let g=0;g<3;g++)line(p(x+.035+g*.035,24.66,9.3),p(x+.025+g*.035,25.3,9.3),'#70502e60',.55);
   line(corners[0],corners[1],'#e6c58b99',.8);
   for(const y of [24.66,25.33]){const v=p(x+.085,y,9.5);c.fillStyle='#544535';c.beginPath();c.arc(v.x,v.y,1*z,0,Math.PI*2);c.fill();}
  }
  for(const y of [24.56,25.44]){
   line(p(a,y,13),p(b,y,13),'#614329',4);
   line(p(a,y,14),p(b,y,14),'#c09b68',1);
   for(const x of [a+.1,b-.1]){
    line(p(x,y,-10),p(x,y,31),'#65472f',5);
    line(p(x-.025,y,0),p(x-.025,y,30),'#b59761',1.3);
    const cap=p(x,y,32);polygon([{x:cap.x-3*z,y:cap.y},{x:cap.x,y:cap.y-2*z},{x:cap.x+3*z,y:cap.y},{x:cap.x,y:cap.y+2*z}],'#c1a071');
   }
   line(p(a+.1,y,26),p(b-.1,y,26),'#8a704c',2);
  }
 }
 c.restore();
}
