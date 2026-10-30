import {COASTAL_CREATURES} from './coastalWildlife.mjs';
import {HABITAT_THEMES} from './habitatIdentity.mjs';
import {encounters} from './encounters.mjs';
import {prepareFlyingCreatures,drawFlyingCreature} from './flyingAnimation.mjs';
const cards=document.querySelector('#cards'),status=document.querySelector('#status'),scenes=[];
let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,time=.2,facing=-1,frame=0,last=performance.now(),samples=[];
for(const[kind,def]of Object.entries(COASTAL_CREATURES)){
 const card=document.createElement('article'),canvas=document.createElement('canvas'),copy=document.createElement('div');
 canvas.width=560;canvas.height=440;canvas.setAttribute('aria-label',def.name+' flying animation');
 copy.className='copy';copy.innerHTML='<span class="tag">'+def.tier+' · '+def.hp+' HP</span><h2>'+def.name+'</h2><p>'+def.clue+'</p>';
 card.append(canvas,copy);cards.append(card);scenes.push({kind,ctx:canvas.getContext('2d')});
}
document.querySelector('#regions').innerHTML=HABITAT_THEMES.map(r=>'<li><strong>'+r.name+'</strong><small>'+r.kinds.map(k=>encounters[k].name).join(' · ')+'</small></li>').join('');
const play=document.querySelector('#play');play.textContent=playing?'Pause':'Play';
play.onclick=()=>{playing=!playing;play.textContent=playing?'Pause':'Play';};
document.querySelector('#turn').onclick=()=>{facing*=-1;};
document.querySelector('#pose').onclick=()=>{playing=false;play.textContent='Play';frame=(frame+1)%4;};
const cadences={'cloud-owl':7,'leaf-ray':5.5,'sun-moth':10,'sky-ray':4.8},cycleSlots=[0,1,2,4];
try{
 await prepareFlyingCreatures();
 function tick(ms){
  const dt=Math.min(.05,(ms-last)/1000);last=ms;
  if(document.hidden){requestAnimationFrame(tick);return;}
  if(playing)time+=dt;const begin=performance.now();
  for(const {kind,ctx}of scenes){
   ctx.clearRect(0,0,560,440);ctx.save();ctx.scale(2,2);
   ctx.strokeStyle='#91b5a570';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(140,200,80,8,0,0,Math.PI*2);ctx.stroke();
   drawFlyingCreature(ctx,{kind,facing,phase:0},{x:facing>0?175:135,y:230},155,playing?time:(cycleSlots[frame]+.1)/cadences[kind]);ctx.restore();
  }
  samples.push(performance.now()-begin);if(samples.length>180)samples.shift();
  if(Math.floor(ms/1000)!==Math.floor((ms-dt*1000)/1000))status.textContent=playing?'Playing · 4 original wing poses · renderer '+(samples.reduce((a,b)=>a+b,0)/samples.length).toFixed(2)+' ms / frame':'Pose '+(frame+1)+' of 4 · paused';
  requestAnimationFrame(tick);
 }
 requestAnimationFrame(tick);
}catch(error){status.textContent='Artwork could not load: '+error.message;}
