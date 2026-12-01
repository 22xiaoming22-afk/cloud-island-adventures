import {ONLINE_GROUND_SWING_SECONDS} from './attackRenderMode.mjs';

// Bounded, deterministic trails: no sprite duplication, random flicker or
// full-screen additive flashes. Direction always follows the actual projectile.
export function spellStyle(weapon){return weapon.effectStyle||'spirit';}
export function drawGroundSwingTrace(ctx,p,zoom,face,attackTime,weapon,aim){
 if(weapon.kind==='sword'&&attackTime>0)
  drawMeleeTrace(ctx,p,zoom,face,1-attackTime/ONLINE_GROUND_SWING_SECONDS,weapon.family,aim?.screenAngle,weapon.id);
}
export function drawMeleeTrace(ctx,p,zoom,face,progress,family,angle,weaponId){
 // The wooden chop renders its trail from the actual blade in the shared rig.
 if(weaponId==='cloud-trident'||weaponId==='practice'||weaponId==='wooden-spirit-sword'||weaponId==='mist-flower-sword')return;
 if(progress<.27||progress>.65)return;
 const t=(progress-.27)/.38;ctx.save();ctx.translate(p.x,p.y-48*zoom);if(Number.isFinite(angle)){ctx.rotate(angle);ctx.scale(zoom,zoom);}else ctx.scale(face*zoom,zoom);ctx.globalAlpha=Math.sin(t*Math.PI)*.48;
 ctx.lineCap='round';ctx.strokeStyle='#f5e7bf';ctx.lineWidth=family==='heavy'?3:1.8;ctx.beginPath();
 if(family==='staff'){ctx.moveTo(12,3);ctx.quadraticCurveTo(30,1,52+t*12,1);}
 else{ctx.moveTo(15,-38);ctx.bezierCurveTo(50,-24,60,6,32+t*8,28);}
 ctx.stroke();ctx.strokeStyle='#faffee';ctx.lineWidth=.65;ctx.stroke();ctx.restore();
}
export function enemySpellStyle(kind){return kind==='stormhorn-guardian'?'storm':kind==='reed-toad'?'water':kind==='lantern-moth'?'ember':'earth';}
const colors={spirit:['#9ad8c9','#f8efd1'],prism:['#baa6ea','#ffeac7'],sound:['#d3bbec','#fff1d9'],water:['#70c5cc','#d8f6ed'],ember:['#e3a068','#ffedba'],earth:['#b6c28e','#f4dfad']};
Object.assign(colors,{storm:['#92dae6','#eafbff'],lotus:['#e8b5cb','#fff0d8'],star:['#e6c886','#fff9d3'],orbit:['#adb8e3','#edf0ff'],pearl:['#aadbd6','#fffaf0'],lantern:['#dcaf73','#fff1bc'],ink:['#7aabb4','#d6efed'],jade:['#80c8ae','#e3fff0'],ice:['#8dcced','#f1fcff']});
export function drawSpell(ctx,p,angle,zoom,age=0,style='spirit',variant=0){
 const [tint,light]=colors[style]||colors.spirit;
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);ctx.scale(zoom,zoom);
 const trail=ctx.createLinearGradient(-58,0,8,0);trail.addColorStop(0,tint+'00');trail.addColorStop(.65,tint+'40');trail.addColorStop(1,light+'b0');
 ctx.fillStyle=trail;ctx.beginPath();ctx.moveTo(9,0);ctx.bezierCurveTo(-8,-10,-30,-8,-60,0);ctx.bezierCurveTo(-28,7,-8,9,9,0);ctx.fill();
 for(let j=0;j<3;j++){ctx.beginPath();for(let i=0;i<=20;i++){const t=i/20,x=-54+t*60,y=Math.sin(t*5-age*3+j*2)*5*(1-t);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);}ctx.strokeStyle=j===0?light+'b0':tint+'65';ctx.lineWidth=j===0?1.1:.6;ctx.stroke();}
 if(style==='storm'){
  ctx.strokeStyle=light;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(12,0);ctx.lineTo(2,-4);ctx.lineTo(0,1);ctx.lineTo(-10,-3);ctx.lineTo(-8,3);ctx.lineTo(-23,0);ctx.stroke();ctx.fillStyle=light;ctx.beginPath();ctx.ellipse(3,0,4,2,0,0,Math.PI*2);ctx.fill();
 }else if(['lotus','star','orbit','pearl','lantern','ink','jade','prism','ice'].includes(style)){
  ctx.strokeStyle=light+'b0';ctx.fillStyle=tint+'85';ctx.lineWidth=.9;
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5+age*.3+variant*.2;ctx.save();ctx.rotate(a);ctx.beginPath();if(style==='lotus'){ctx.ellipse(6,0,7,2.4,0,0,Math.PI*2);}else if(style==='star'||style==='prism'||style==='ice'){ctx.moveTo(12,0);ctx.lineTo(3,-2);ctx.lineTo(0,0);ctx.lineTo(3,2);ctx.closePath();}else if(style==='ink'){ctx.moveTo(7,0);ctx.bezierCurveTo(-5,-4,-18,-3,-30,0);ctx.bezierCurveTo(-15,5,-3,6,7,0);}else{ctx.ellipse(0,0,style==='orbit'?12:7,style==='lantern'?10:4,0,-1.7,1.7);}ctx.fill();ctx.stroke();ctx.restore();}
 }else if(style==='sound'){for(let i=0;i<3;i++){ctx.strokeStyle=i? tint+'80':light+'d0';ctx.lineWidth=1.1;ctx.beginPath();ctx.ellipse(-i*11,0,7+i*2,12+i*3,0,-1.1,1.1);ctx.stroke();}}
 else if(style==='earth'){for(let i=0;i<3;i++){ctx.save();ctx.translate(-i*11,(i%2?1:-1)*4);ctx.rotate(i*.7);ctx.fillStyle='#798b70';ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(1,-5);ctx.lineTo(-5,-2);ctx.lineTo(-6,3);ctx.lineTo(0,5);ctx.closePath();ctx.fill();ctx.fillStyle='#d8d6ad';ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(1,-5);ctx.lineTo(-5,-2);ctx.lineTo(0,1);ctx.closePath();ctx.fill();ctx.strokeStyle='#e9dbaa';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(-3,-1);ctx.lineTo(0,1);ctx.lineTo(-1,4);ctx.stroke();ctx.restore();}}
 else if(style==='water'){const water=ctx.createLinearGradient(0,-6,0,6);water.addColorStop(0,'#d9f8ef');water.addColorStop(.4,'#86d5d6bb');water.addColorStop(1,'#36898d66');ctx.fillStyle=water;ctx.beginPath();ctx.moveTo(-18,0);ctx.bezierCurveTo(-4,-2,4,-11,10,-4);ctx.bezierCurveTo(17,7,1,10,-18,0);ctx.fill();ctx.strokeStyle='#e9fff2c0';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(1,-4);ctx.quadraticCurveTo(7,-7,10,-1);ctx.stroke();for(let i=0;i<3;i++){ctx.fillStyle='#b2eeea8f';ctx.beginPath();ctx.ellipse(-23-i*10,Math.sin(age*3+i)*4,2-i*.4,1,0,0,Math.PI*2);ctx.fill();}}
 else if(style==='ember'){for(let i=3;i>=0;i--){ctx.fillStyle=i%2?'#e9a05960':'#f8d3828f';ctx.beginPath();ctx.moveTo(7,0);ctx.bezierCurveTo(-3,-9+i,-15,-5,-28-i*6,Math.sin(age*6+i)*5);ctx.quadraticCurveTo(-9,10-i*2,7,0);ctx.fill();}ctx.fillStyle='#fff1c9';ctx.beginPath();ctx.ellipse(3,0,4,1.6,0,0,Math.PI*2);ctx.fill();}
 else {const glow=ctx.createRadialGradient(0,0,0,0,0,13);glow.addColorStop(0,light+'bf');glow.addColorStop(.3,tint+'65');glow.addColorStop(1,tint+'00');ctx.fillStyle=glow;ctx.fillRect(-13,-13,26,26);ctx.fillStyle=light+'df';ctx.beginPath();ctx.ellipse(2,0,style==='water'?7:4,2.2,0,0,Math.PI*2);ctx.fill();}
 for(let i=0;i<5;i++){const u=(age*.45+i*.19)%1;ctx.globalAlpha=(1-u)*.55;ctx.fillStyle=light;ctx.beginPath();ctx.ellipse(-10-u*45,Math.sin(i*2.4)*u*12,.6+u*.4,.6,0,0,Math.PI*2);ctx.fill();}
 ctx.restore();
}
export function drawEnemyRelease(ctx,p,zoom,kind,life){
 const t=1-Math.max(0,Math.min(.45,life))/.45;if(t<0||t>=1)return;
 const [tint]=colors[enemySpellStyle(kind)];ctx.save();ctx.translate(p.x,p.y);ctx.scale(zoom,zoom);ctx.globalAlpha=(1-t)**2;
 ctx.strokeStyle=tint;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(0,0,14+t*58,5+t*21,0,0,Math.PI*2);ctx.stroke();
 for(let i=0;i<9;i++){const a=i*2.399,r=12+t*(20+i*3);ctx.fillStyle=i%2?tint:'#eae3c1';ctx.beginPath();ctx.ellipse(Math.cos(a)*r,Math.sin(a)*r*.4-t*(1-t)*18,1.4,1, a,0,Math.PI*2);ctx.fill();}ctx.restore();
}
