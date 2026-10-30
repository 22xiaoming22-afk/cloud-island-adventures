export const villageDecor={stonepath:{name:'Stone path',cost:{stone:1}},smallbridge:{name:'Little bridge',cost:{wood:4}},pavilion:{name:'Tea pavilion',cost:{wood:8,stone:2}},spirithut:{name:'Spirit home',cost:{wood:6}},flowerbed:{name:'Flower bed',cost:{wood:2,stone:1}},fruittree:{name:'Fruit tree',cost:{wood:3}}};
export const decorNames=Object.keys(villageDecor);
// Shared map/catalogue artwork: isometric timber, stone and planted decorations.
export function drawVillageDecor(c,at,z,id){
 c.save();c.translate(at.x,at.y);c.scale(z,z);
 const poly=(pts,color)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();c.strokeStyle='#473e3055';c.lineWidth=.7;c.stroke();};
 const line=(x,y,a,b,color,width=1)=>{c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke();};
 const oval=(x,y,w,h,color)=>{c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill();};
 const deck=()=>{poly([[-34,0],[0,-17],[34,0],[0,17]],'#ab8453');poly([[-34,0],[0,17],[34,0],[34,5],[0,22],[-34,5]],'#6c4e32');for(let i=-24;i<28;i+=8)line(i,(-34-i)/2,i+30,(-34-i)/2+15,'#60462e88');};
 oval(0,5,32,12,'#26382f24');
 if(id==='stonepath'){for(const[x,y,w,h]of [[-15,0,14,8],[7,-8,13,7],[14,8,14,8],[-8,12,10,5]]){oval(x,y+2,w,h,'#777968');oval(x,y,w,h,'#b5b6a1');line(x-w*.5,y-h*.4,x+w*.4,y-h*.4,'#e0dfc655');}}
 if(id==='smallbridge'){deck();for(const side of [-1,1]){const x=side*26;line(x,-1,x,-30,'#68482e',4);line(x+side*7,4,x+side*7,-24,'#68482e',4);line(x,-28,x+side*7,-22,'#c7a678',3);line(-26,-28,26,-28,'#9c7a4c',2);oval(x,-31,3,2,'#d1b482');}for(let i=-22;i<23;i+=8){oval(i,2,1,1,'#57442e');}}
 if(id==='flowerbed'){poly([[-31,1],[0,-15],[31,1],[0,17]],'#71543b');poly([[-31,1],[0,17],[31,1],[31,6],[0,22],[-31,6]],'#8f7857');for(let i=0;i<10;i++){const x=Math.sin(i*2.4)*24,y=Math.cos(i*1.7)*9;line(x,y,x,y-12,'#517048',2);oval(x-3,y-5,4,2,'#688b50');for(let j=0;j<5;j++)oval(x+Math.cos(j*1.26)*3,y-13+Math.sin(j*1.26)*3,2.8,2.4,['#e1a5ad','#eacb7b','#c6b8e5'][i%3]);oval(x,y-13,1.5,1.5,'#f5df98');}}
 if(id==='fruittree'){line(0,3,0,-48,'#765539',9);line(0,-25,-16,-50,'#765539',5);line(0,-30,18,-53,'#765539',4);for(let i=0;i<14;i++){const x=Math.sin(i*2.4)*24,y=-56+Math.cos(i*1.8)*16;oval(x,y,13,10,['#476945','#62864e','#769555'][i%3]);oval(x-3,y-3,8,5,'#92ab5c44');}for(const[x,y]of [[-18,-57],[12,-65],[21,-49],[-3,-42],[-7,-69]]){oval(x,y,4,4.5,'#c97a46');oval(x-1,y-1,1.2,1.5,'#efb875');line(x,y-4,x+2,y-7,'#536339');}}
 if(id==='pavilion'||id==='spirithut'){
  deck();const hut=id==='spirithut';
  if(hut){poly([[-25,-4],[0,9],[0,-30],[-25,-42]],'#b28d58');poly([[0,9],[25,-4],[25,-42],[0,-30]],'#917349');poly([[7,5],[20,-2],[20,-24],[7,-17]],'#3c392b');for(let i=0;i<3;i++)line(-22,-9-i*9,-3,0-i*9,'#dbc28d88');oval(13,0,6,2,'#d5bc82');}
  else{for(const[x,y]of [[-26,-3],[0,10],[26,-3],[0,-16]]){line(x,y,x,y-47,'#705033',5);line(x-1,y-1,x-1,y-45,'#c1a477',1.2);}line(-22,-3,0,8,'#9f804e',5);line(0,8,22,-3,'#9f804e',5);oval(0,-7,12,6,'#b09060');line(0,-6,0,3,'#71583d',3);}
  const h=hut?42:62;poly([[-39,-h+10],[0,-h-14],[39,-h+10],[0,-h+28]],'#486f63');poly([[-39,-h+10],[0,-h+28],[39,-h+10],[35,-h+16],[0,-h+34],[-35,-h+16]],'#2e5049');for(let i=-28;i<29;i+=7){line(i,-h+10-Math.abs(i)*.22,i+13,-h+21-Math.abs(i)*.22,'#a6c0a080',1.5);}line(-39,-h+9,0,-h+27,'#c3a36a',2);line(0,-h+27,39,-h+9,'#c3a36a',2);oval(0,-h-14,3,3,'#d3b876');
 }
 c.restore();
}
