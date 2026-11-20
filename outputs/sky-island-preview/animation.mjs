// Explicit authored poses: guard, anticipation, strike, follow-through,
import {sceneryCell} from './rig/scenerySprites.mjs';
import {HERO_PACE} from './rig/steering.mjs';
export async function prepareCreatureCombatArt(art){
 if(typeof document==='undefined'||!art?.naturalWidth)return;
 const layer=document.createElement('canvas');layer.width=layer.height=256;const brush=layer.getContext('2d');
 if(!brush)return;for(const kind of ['moss','runner','stone'])for(const state of [{windup:1},{leap:.3},{leap:.1},{hitTime:.2}]){drawCreatureCombat(brush,art,{kind,...state},{x:128,y:200},100);try{brush.getImageData?.(0,0,1,1);}catch{}await new Promise(resolve=>setTimeout(resolve,0));}layer.width=layer.height=1;
}
// recovery, hurt, and two alternating running contacts.
// Keep the strike planted; allow movement during its recovery without extra hits.
export function movementAllowed(attack,hurt){return attack<=.34&&hurt<=1.6;}
export const WALK_SPEED=2.8*HERO_PACE;
export function locomotionSpeed(previous,wantsMove,dt,running=false){return wantsMove?Math.min(WALK_SPEED*(running?1.65:1),Math.max(0,previous)+Math.max(0,Math.min(.1,dt))*14*HERO_PACE):0;}
export function gaitContact(before,after){return Math.floor(after/2)>Math.floor(before/2);}
export function stableFacing(dx,dy,previous){return Math.abs(dx-dy)<.001?previous:dx-dy>0?1:-1;}
// A planted neutral pose separates opposite side poses; never squash or
// crossfade the full character, which also distorts worn equipment.
export function turnPose(state,wanted,dt){
 if(state.target!==wanted){state.target=wanted;state.remaining=.06;}
 state.remaining=Math.max(0,state.remaining-Math.max(0,dt));
 if(state.remaining<=.03)state.face=state.target;
 return state.remaining>0;
}
export function occlusionAlpha(prop,hero,width,height){return prop.y>hero.y&&prop.y-height<hero.y-25&&Math.abs(prop.x-hero.x)<width?.32:1;}
export function combatFrame({attackTime=0,hurt=0,moving=false,walk=0}={}){
 if(hurt>1.6)return 5;
 if(attackTime>0){const elapsed=.7-attackTime;return elapsed<.2?1:elapsed<.34?2:elapsed<.5?3:4;}
 return moving?6+Math.floor(walk)%2:0;
}
// Weapon-specific combat sheets contain only two wide-stride poses. Walking
// and resting must use the same complete outfit rig, even with an empty loadout.
export function usesEquipmentRig(){
 // Every weapon keeps the same body, scale, feet and equipment anchors.
 return true;
}
export function atlasRect(width,height,columns,rows,index){
 if(index<0||index>=columns*rows)throw new RangeError('Sprite frame is outside its atlas');
 const x=Math.round(index%columns*width/columns),y=Math.round(Math.floor(index/columns)*height/rows);
 return{x,y,w:Math.round((index%columns+1)*width/columns)-x,h:Math.round((Math.floor(index/columns)+1)*height/rows)-y};
}
// Cache the translucent jade blade once; flight only transforms the texture.
// No per-frame canvas allocation, shadow blur, or particle emitter.
let windBlade;
export function drawWindFlight(ctx,p,angle,zoom,travel=0){
 if(!windBlade){
  windBlade=document.createElement('canvas');windBlade.width=240;windBlade.height=180;
  const c=windBlade.getContext('2d'),glow=c.createRadialGradient(150,90,6,150,90,86);
  glow.addColorStop(0,'#eaffee55');glow.addColorStop(.5,'#73dcc038');glow.addColorStop(1,'#68dbbd00');
  c.fillStyle=glow;c.fillRect(0,0,240,180);
  for(let i=2;i>=0;i--){
   const x=156-i*26,inset=i*9,g=c.createLinearGradient(x-60,0,x+40,0);
   g.addColorStop(0,'#6bcbae00');g.addColorStop(.6,'#76d4b877');g.addColorStop(.93,'#e6ffeecb');g.addColorStop(1,'#fff7cfee');
   c.fillStyle=g;c.beginPath();c.moveTo(x-40,16+inset);c.bezierCurveTo(x+74,44,x+74,136,x-40,164-inset);c.bezierCurveTo(x+29,124,x+29,56,x-40,16+inset);c.fill();
   c.strokeStyle=i?'#d8ffdd66':'#fff6d9dd';c.lineWidth=i?1:1.8;c.beginPath();c.moveTo(x-40,16+inset);c.bezierCurveTo(x+74,44,x+74,136,x-40,164-inset);c.stroke();
  }
  for(let i=0;i<5;i++){c.strokeStyle=`rgba(178,242,219,${.16+i*.055})`;c.lineWidth=.8;c.beginPath();c.moveTo(5+i*9,48+i*20);c.bezierCurveTo(65,20+i*26,78,138-i*15,174,55+i*15);c.stroke();}
 }
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);ctx.scale(zoom,zoom);
 ctx.globalAlpha=.88;ctx.drawImage(windBlade,-87,-39,112,78);
 for(let i=0;i<5;i++){const t=(travel*.75+i*.19)%1,x=-18-t*54,y=Math.sin(t*6+i*2)*19;ctx.globalAlpha=(1-t)*.6;ctx.fillStyle=i%2?'#f6e5a6':'#d5fff0';ctx.beginPath();ctx.ellipse(x,y,1.5,.7,-.4,0,Math.PI*2);ctx.fill();}
 ctx.restore();
}
export const creatureKinds={moss:{row:0,size:76,name:'Moss Imp'},runner:{row:1,size:88,name:'Ember Runner'},stone:{row:2,size:96,name:'Stone Guardian'}};
export function creatureCombatFrame(o){
 if(o.hitTime>0)return 3;
 if(o.windup>0)return 0;
 if(o.leap>0)return o.leap>.12?1:2;
 if(o.rest>1.15||o.raidCooldown>.85)return 2;
 return null;
}
export function drawCreatureCombat(ctx,art,o,p,size){
 const frame=creatureCombatFrame(o);if(frame===null||!art?.naturalWidth)return false;
 const row=(creatureKinds[o.kind]||creatureKinds.moss).row,bounds=[0,374/1086,687/1086,1],columns=[[0,375,760,1110,1448],[0,371,739,1110,1448],[0,363,738,1114,1448]][row],x=columns[frame]/1448*art.naturalWidth,w=(columns[frame+1]-columns[frame])/1448*art.naturalWidth,y=bounds[row]*art.naturalHeight,h=(bounds[row+1]-bounds[row])*art.naturalHeight;
 const cell=typeof document!=='undefined'?sceneryCell(art,{x,y,w,h},100):null;
 ctx.save();ctx.translate(p.x,p.y);ctx.scale((o.facing||1)<0?-1:1,1);if(cell)ctx.drawImage(cell,-size/2,-size*.98,size,size);else ctx.drawImage(art,x,y,w,h,-size/2,-size*.98,size,size);ctx.restore();return true;
}

let iceArt;
function iceImage(){if(!iceArt&&typeof Image!=='undefined'){iceArt=new Image();iceArt.src='/assets/room/accessories/ice-projectile-v2.png';}return iceArt;}
// Local painted crystal, with a canvas fallback while the image loads.
export function drawIceCrystal(ctx,scale=1){
 ctx.save();ctx.scale(scale,scale);
 const art=iceImage();if(art?.complete&&art.naturalWidth){const h=58*art.naturalHeight/art.naturalWidth;ctx.drawImage(art,-29,-h/2,58,h);ctx.restore();return;}
 const face=(points,color)=>{ctx.beginPath();points.forEach(([x,y],i)=>{if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.closePath();ctx.fillStyle=color;ctx.fill();};
 const glow=ctx.createRadialGradient(0,0,1,0,0,26);glow.addColorStop(0,'#b6eeff70');glow.addColorStop(1,'#7bdfff00');ctx.fillStyle=glow;ctx.fillRect(-28,-28,56,56);
 const glass=ctx.createLinearGradient(0,-7,0,7);glass.addColorStop(0,'#eafaffeb');glass.addColorStop(.35,'#a1d9f0d9');glass.addColorStop(.55,'#f4fffff2');glass.addColorStop(1,'#438bbbc9');
 face([[27,0],[8,-5],[-9,-6],[-17,-1],[-12,5],[7,4]],glass);
 face([[27,0],[8,-5],[7,-1]],'#efffffad');
 face([[27,0],[7,-1],[7,4]],'#7fbbde8c');
 face([[-17,-1],[-9,-6],[-5,-2],[7,-1]],'#d1f5ffab');
 face([[-17,-1],[-12,5],[-5,1],[7,-1]],'#4f95c49c');
 face([[-9,-6],[8,-5],[7,-1],[-5,-2]],'#b8e6f47a');
 face([[-12,5],[7,4],[7,-1],[-5,1]],'#87c4e26b');
 face([[-15,-1],[-21,-6],[-12,-3]],'#c7edffb5');
 ctx.strokeStyle='#f3ffffbb';ctx.lineWidth=.5;ctx.beginPath();ctx.moveTo(-15,-1);ctx.lineTo(7,-1);ctx.lineTo(25,0);ctx.moveTo(-5,-2);ctx.lineTo(-2,1);ctx.lineTo(-4,4);ctx.moveTo(3,-4);ctx.lineTo(1,-1);ctx.stroke();
 ctx.restore();
}
export function drawIceFlight(ctx,p,angle,zoom,travel){
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);ctx.scale(zoom,zoom);
 const mist=ctx.createLinearGradient(-65,0,5,0);mist.addColorStop(0,'#b9e9ff00');mist.addColorStop(.75,'#c3eeff38');mist.addColorStop(1,'#ecfbff88');
 ctx.fillStyle=mist;ctx.beginPath();ctx.moveTo(-5,-4);ctx.quadraticCurveTo(-34,-9,-66,0);ctx.quadraticCurveTo(-34,8,-5,4);ctx.closePath();ctx.fill();
 for(let i=0;i<6;i++){const u=(travel*.6+i/6)%1;ctx.globalAlpha=(1-u)*.5;ctx.fillStyle='#e1f5ff';ctx.beginPath();ctx.ellipse(-17-u*43,Math.sin(i*2.4)*u*9,.8+u*.7,.8,0,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
 drawIceCrystal(ctx,.8);ctx.restore();
}
export function drawIceBurst(ctx,p,zoom,life){
 const age=1-Math.max(0,Math.min(.45,life))/.45;ctx.save();ctx.translate(p.x,p.y);ctx.scale(zoom,zoom);ctx.globalAlpha=(1-age)**2;
 for(let i=0;i<7;i++){const a=i*2.399,r=8+age*(24+i*3);ctx.save();ctx.translate(Math.cos(a)*r,Math.sin(a)*r*.62+age*age*18);ctx.rotate(a+age*2);drawIceCrystal(ctx,.12+(i%3)*.025);ctx.restore();}ctx.restore();
}
