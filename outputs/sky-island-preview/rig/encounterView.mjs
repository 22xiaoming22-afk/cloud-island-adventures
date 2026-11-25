import {drawSpell,enemySpellStyle,drawEnemyRelease} from './spellArt.mjs';
import {encounters,encounterFor,encounterFrame,encounterShots,encounterPreparation,difficulties} from './encounters.mjs';
import {drawEncounterBody} from './encounterPose.mjs';
import {drawStormhornWarning} from './stormhornView.mjs';
import {drawSummonWarning} from './summonerView.mjs';
import {COASTAL_CREATURES} from './coastalWildlife.mjs';
import {HABITAT_THEMES} from './habitatIdentity.mjs';
export function drawEncounter(ctx,o,p,size,image,sprite,zoom,clock,showName=true){
 const def=encounterFor(o);if(!def)return false;
 if(image||def.flying){
  // One body per actor. Mirage is indicated by floor runes, not ghost copies.
  if(o.intent?.move==='mirage'){ctx.save();ctx.strokeStyle='#d8c6ff';ctx.lineWidth=2*zoom;for(const sign of [-1,1]){ctx.beginPath();ctx.ellipse(p.x+sign*size*.7,p.y,12*zoom,5*zoom,0,0,Math.PI*2);ctx.stroke();}ctx.restore();}
  drawEncounterBody(ctx,image,o,def,p,size,encounterFrame(o),clock);
 }
 if(showName&&o.hp>0&&!def.bossHUD){const labelHeight=def.labelHeight?def.labelHeight*zoom:size,u=Math.max(1,Math.min(1.5,zoom));ctx.save();ctx.font=`700 ${18*u}px Inter, Noto Sans TC, sans-serif`;ctx.textAlign='center';const text=(o.isSummoned?'Summoned · ':def.canSummon?'Summoner · ':def.tier==='Elite'?'Elite · ':'')+def.name,w=ctx.measureText(text).width+20*u;ctx.fillStyle='#191b20f5';ctx.beginPath();ctx.roundRect(p.x-w/2,p.y-labelHeight-48*u,w,30*u,8*u);ctx.fill();ctx.fillStyle=def.tier==='Wild'?'#ffffff':'#ffe4a2';ctx.fillText(text,p.x,p.y-labelHeight-27*u);ctx.restore();}
 return true;
}
export function drawEncounterWarnings(ctx,s,point,zoom,display=null,now=0){
 ctx.save();
 for(const raw of s.objects){const def=encounterFor(raw);if(!def||raw.hp<=0||!raw.intent||raw.windup<=0)continue;
  const o=display?display.actor(raw,now):raw;
  if(drawStormhornWarning(ctx,o,point,zoom))continue;
  if(drawSummonWarning(ctx,o,point,zoom))continue;
  const p=point(o.x,o.y),end=point(o.intent.x,o.intent.y),progress=Math.max(0,Math.min(1,1-o.windup/(o.intent.duration||encounterPreparation(o,def))));ctx.strokeStyle='#ffc577';ctx.fillStyle='#ef9c3c30';ctx.lineWidth=2*zoom;
  if(o.intent.move==='slam'||o.intent.move==='shield'){
   const r=o.intent.move==='slam'?2.65:1.8;ctx.beginPath();ctx.ellipse(p.x,p.y,r*49.5*zoom,r*25.45*zoom,0,0,Math.PI*2);ctx.fill();ctx.stroke();
   ctx.beginPath();ctx.ellipse(p.x,p.y,r*49.5*zoom*progress,r*25.45*zoom*progress,0,0,Math.PI*2);ctx.stroke();
  }else{ctx.lineWidth=14*zoom;ctx.strokeStyle='#ef9c3c38';ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(end.x,end.y);ctx.stroke();ctx.lineWidth=2*zoom;ctx.strokeStyle='#ffe2a0';ctx.setLineDash([6*zoom,5*zoom]);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.ellipse(end.x,end.y,25*zoom,12*zoom,0,0,Math.PI*2);ctx.stroke();}
  ctx.font=`bold ${11*zoom}px Inter, Noto Sans TC, sans-serif`;ctx.textAlign='center';ctx.fillStyle='#fff8d6';ctx.strokeStyle='#453d28';ctx.lineWidth=3;ctx.strokeText(o.intent.move==='shield'?'SHIELD UP':o.intent.move==='slam'?'MOVE OUT!':'STEP ASIDE!',p.x,p.y+22*zoom);ctx.fillText(o.intent.move==='shield'?'SHIELD UP':o.intent.move==='slam'?'MOVE OUT!':'STEP ASIDE!',p.x,p.y+22*zoom);
 }
 for(const raw of s.objects){if(raw.hp>0&&(raw.leap>0||display&&raw.castSerial)&&encounterFor(raw)){const o=display?display.actor(raw,now):raw;if(o.leap>0)drawEnemyRelease(ctx,point(o.x,o.y),zoom,o.kind,o.leap);}}
 for(const shot of display?display.shots(now):encounterShots(s))drawSpell(ctx,point(shot.x,shot.y,25),Math.atan2((shot.dx+shot.dy)*18,(shot.dx-shot.dy)*35),zoom,1.6-shot.life,enemySpellStyle(shot.kind));
 ctx.restore();
}
export function mountFieldGuide(getState,travel,getDefense,retry,{online=false}={}){
 const groundKinds=Object.keys(encounters).filter(id=>!encounters[id].skyOnly);
 const panel=document.createElement('section');panel.className='field-guide';panel.innerHTML='<p class="field-progress" role="status"></p><details open><summary>On land</summary><div class="field-cards"></div></details><details><summary>In the sky</summary><p class="sky-guide-tip">Fly along the shore. Find Sky Ray past the east cliffs.</p><div class="field-cards"></div></details>';
 document.querySelector('main > aside').append(panel);const [cards,sky]=panel.querySelectorAll('.field-cards');
 function creatureCard(kind,def,locations){
  const card=document.createElement('article'),image=document.createElement('img'),copy=document.createElement('div');
  image.className='guide-portrait';image.loading='lazy';image.decoding='async';image.width=image.height=60;image.alt='';image.src=`/assets/cultivation/field-guide-v1/${kind}.webp`;
  copy.className='guide-copy';
  const name=document.createElement('strong');name.textContent=def.name;copy.append(name);
  const meta=[def.tier==='Wild'?'':def.tier,locations].filter(Boolean).join(' · ');
  if(meta){const location=document.createElement('small');location.textContent=meta;copy.append(location);}
  const clue=document.createElement('p');clue.textContent=def.clue;copy.append(clue);
  card.append(image,copy);
  return {card,copy};
 }
 for(const [id,def] of Object.entries(COASTAL_CREATURES))sky.append(creatureCard(id,def,id==='sky-ray'?'East cliffs':'Along the shore').card);
 for(const id of groundKinds){const d=encounters[id];
  const habitats=HABITAT_THEMES.filter(zone=>zone.kinds.includes(id)).map(zone=>zone.name).join(' / ');
  const {card,copy}=creatureCard(id,d,habitats);
  const reward=document.createElement('small');reward.className='guide-reward';reward.textContent=Object.entries(d.reward).map(([k,n])=>`${n} ${k}`).join(' · ')+(d.tier==='Wild'?'':` · ${d.tier==='Boss'?5:3} gems on first win`);copy.append(reward);
  const button=document.createElement('button');button.className='guide-find';button.textContent='Find';button.setAttribute('aria-label','Find '+d.name);button.onclick=()=>{const o=getState().objects.find(o=>o.kind===id&&!o.isSummoned);if(o)travel(o);};if(!online)card.append(button);
  if(!online&&d.tier!=='Wild'){const select=document.createElement('select');select.setAttribute('aria-label',d.name+' challenge level');for(const[k,v]of Object.entries(difficulties)){const option=document.createElement('option');option.value=k;option.textContent=v.name;select.append(option);}select.value='standard';const again=document.createElement('button');again.className='rematch';again.textContent='Try again';again.onclick=()=>retry?.(id,select.value);const note=document.createElement('small');note.textContent=d.tier==='Elite'?'Returns after 5 minutes of daytime play. Rematch: 1 spirit gem, no coins.':`Daily rematch: 2 spirit gems, no coins.`;const actions=document.createElement('div');actions.className='guide-rematch';actions.hidden=true;actions.append(select,again,note);card.append(actions);}
  cards.append(card);
 }
 let last='';return()=>{const s=getState(),d=getDefense?.()||{day:1,phase:'day'},cleared=s.fieldGuide||[],key=JSON.stringify([cleared,s.objects.filter(o=>encounterFor(o)&&!o.isSummoned).map(o=>[o.id,o.hp>0]),s.challenges,d.day,d.phase,d.paused,s.creative]);if(last===key&&panel.dataset.ready)return;last=key;panel.dataset.ready='true';panel.querySelector('.field-progress').textContent=`${cleared.length} / ${groundKinds.length} land creatures found`;
  if(!online)[...cards.children].forEach((card,i)=>{const id=groundKinds[i],o=s.objects.find(o=>o.kind===id&&!o.isSummoned),done=o?.hp===0,elite=encounters[id].tier==='Elite',b=card.querySelector('.guide-find');b.textContent=done?(elite?'Resting':'Cleared'):'Find';b.setAttribute('aria-label',done?encounters[id].name+' · '+b.textContent:'Find '+encounters[id].name);b.disabled=done||!o;const again=card.querySelector('.rematch');if(again){const used=!s.creative&&s.challenges?.lastDay[id]===d.day;card.querySelector('.guide-rematch').hidden=!done;again.disabled=used||d.phase!=='day'||d.paused;again.textContent=used?'Come back tomorrow':'Try again';}});
 };
}
