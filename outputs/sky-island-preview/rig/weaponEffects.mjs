// Explicit catalog assignments: new weapons must choose a visual identity.
const groups={
 blade:['practice','bamboo-sheath-sword','wooden-spirit-sword','moon-practice-sword'],
 earth:['jade-training-axe','cloud-wood-paddle','bamboo-training-mallet','cloud-rake'],
 jade:['cloud-trident','jade-compass-staff','jade-bamboo-staff','mist-flower-sword'],
 wind:['cloud-folding-fan','bamboo-butterfly-net','feather-whisk','cloud-pinwheel'],
 ice:['snow-crystal-wand','crystal-tuning-fork'],
 sound:['dragon-hand-drum','bamboo-rain-stick','moon-tambourine','pearl-maraca','lotus-rattle','jade-flute','pearl-hand-bell','amber-bell-staff'],
 lotus:['lotus-ladle','lotus-sun-disc','lotus-hand-mirror','lotus-wand','sunflower-staff'],
 orbit:['moon-magnifier','moon-telescope','moon-scepter'],
 star:['crane-signal-baton','star-key-scepter','star-wand','sky-seal-sword'],
 pearl:['cloud-scoop','pearl-shell-wand'],
 ribbon:['ribbon-gym-baton'],ink:['cloud-brush'],
 lantern:['silk-lantern-pole','moon-lantern'],prism:['rainbow-cloud-wand'],
};
const palette={blade:['#c8dec8','#fff5d6'],earth:['#b4aa80','#ece5c4'],jade:['#80c8ae','#e3fff0'],wind:['#b2d5b2','#f0ffe4'],ice:['#8dcced','#f1fcff'],sound:['#bdadde','#f2eaff'],lotus:['#e8b5cb','#fff0d8'],orbit:['#adb8e3','#edf0ff'],star:['#e6c886','#fff9d3'],pearl:['#aadbd6','#fffaf0'],ribbon:['#e99d9e','#fff0d5'],ink:['#7aabb4','#d6efed'],lantern:['#dcaf73','#fff1bc'],prism:['#c9aceb','#fff5d5']};
export const weaponEffects=Object.fromEntries(Object.entries(groups).flatMap(([style,ids])=>ids.map((id,index)=>[id,{id,style,tint:palette[style][0],light:palette[style][1],variant:index,rate:.94+index*.025}])));
export function effectFor(weapon){const profile=weaponEffects[weapon?.id];if(!profile)throw Error('Weapon has no effect profile: '+weapon?.id);return profile;}
export function weaponCue(weapon,event){return `weapon:${effectFor(weapon).style}:${event}:${weapon.id}`;}
export function drawWeaponImpact(ctx,p,zoom,weapon,life){
 const profile=effectFor(weapon),t=1-Math.max(0,Math.min(.3,life))/.3;
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(zoom,zoom);ctx.globalAlpha=(1-t)**2;ctx.strokeStyle=profile.light;ctx.lineWidth=1.3;
 for(let i=0;i<6;i++){const a=i*Math.PI/3+profile.variant*.17,r=7+t*23;ctx.beginPath();ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r*.7);ctx.lineTo(Math.cos(a)*(r+6*(1-t)),Math.sin(a)*(r+6*(1-t))*.7);ctx.stroke();}
 // Keep the wooden sword's hit sparks without a second fading cut beside it.
 if(weapon.id==='practice'||weapon.id==='wooden-spirit-sword'||weapon.id==='mist-flower-sword'){ctx.restore();return;}
 // Material-specific contact marks: a cut, stone chips, ice splinters or a spell.
 // Never draw copies of the actor/weapon or a full-screen hit flash.
 ctx.strokeStyle=profile.tint;ctx.lineWidth=1.6;
 if(weapon.id==='cloud-trident'){
  ctx.fillStyle=profile.light;for(let i=0;i<3;i++){const a=-.7+i*.7,r=5+t*15;ctx.beginPath();ctx.arc(Math.cos(a)*r-5,Math.sin(a)*r,2.8*(1-t),0,Math.PI*2);ctx.fill();}
 }else if(profile.style==='blade'||profile.style==='jade'||profile.style==='star'){
  ctx.rotate(-.6+profile.variant*.18);ctx.lineCap='round';ctx.strokeStyle=profile.light;ctx.lineWidth=3*(1-t)+.6;ctx.beginPath();ctx.moveTo(-14-t*8,7+t*4);ctx.quadraticCurveTo(0,-6,15+t*10,-10-t*3);ctx.stroke();
 }else if(profile.style==='earth'||profile.style==='ice'){
  for(let i=0;i<5;i++){const angle=i*2.399+profile.variant*.3,r=5+t*22,x=Math.cos(angle)*r,y=Math.sin(angle)*r*.65-t*(1-t)*16;ctx.fillStyle=i%2?profile.light:profile.tint;ctx.beginPath();ctx.moveTo(x,y-4*(1-t));ctx.lineTo(x+3*(1-t),y+2);ctx.lineTo(x-2*(1-t),y+3);ctx.closePath();ctx.fill();}
 }else{ctx.beginPath();ctx.ellipse(0,0,5+t*16,3+t*9,0,0,Math.PI*2);ctx.stroke();}
 ctx.restore();
}
