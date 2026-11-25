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
 const panel=document.createElement('section');panel.className='field-guide';panel.innerHTML='<h3>Wild encounters</h3><p>Clear the mist. Help wild creatures feel calm again.</p><p class="field-progress" role="status"></p><details><summary>Meet the creatures</summary><div class="field-cards"></div></details>';
 document.querySelector('main > aside').append(panel);const cards=panel.querySelector('.field-cards');
 const habitats=document.createElement('p');habitats.className='habitat-note';habitats.textContent=HABITAT_THEMES.map(zone=>zone.name+' · '+zone.kinds.map(kind=>encounters[kind].name).join(', ')).join(' / ');panel.querySelector('details').prepend(habitats);
 const sky=document.createElement('details');const summary=document.createElement('summary');summary.textContent='Meet the sky creatures';sky.append(summary);const tip=document.createElement('p');tip.textContent='Ride your sword along the shore. Sky Ray waits beyond the east cliffs. Ordinary sky creatures return in 2 minutes; Sky Ray in 5.';sky.append(tip);
 for(const def of Object.values(COASTAL_CREATURES)){const card=document.createElement('article');card.className='sky-guide-card';const image=document.createElement('img');image.src=def.portrait;image.alt=def.name;image.width=112;image.height=112;image.loading='lazy';const heading=document.createElement('strong');heading.textContent=(def.tier==='Elite'?'★ Elite · ':'')+def.name;const clue=document.createElement('p');clue.textContent=def.clue;card.append(image,heading,clue);sky.append(card);}
 panel.append(sky);
 const groundDetails=cards.closest('details');groundDetails.addEventListener('toggle',()=>{if(groundDetails.open)for(const p of cards.querySelectorAll('[data-guide-image]')){p.style.backgroundImage='url('+p.dataset.guideImage+')';delete p.dataset.guideImage;}});
 for(const id of groundKinds){const d=encounters[id];
  const card=document.createElement('article'),portrait=document.createElement('div');portrait.className='encounter-portrait';portrait.dataset.guideImage=`/assets/cultivation/cloudhaven-${id}-v1.png`;if(d.singleArt){portrait.style.backgroundSize='contain';portrait.style.backgroundPosition='center';portrait.style.backgroundRepeat='no-repeat';}portrait.setAttribute('role','img');portrait.setAttribute('aria-label',d.name);
const name=document.createElement('strong');name.textContent=d.name;const tier=document.createElement('small');tier.textContent=d.canSummon?'Elite · Calls allies':d.tier;const clue=document.createElement('p');clue.textContent=d.clue+(d.canSummon?' Defeat the leader to clear its helpers.':'');const reward=document.createElement('p');reward.textContent=Object.entries(d.reward).map(([k,n])=>`${n} ${k}`).join(' · ')+(d.tier==='Wild'?'':` · ${d.tier==='Boss'?5:3} gems for your first win`);const button=document.createElement('button');button.textContent='Find '+d.name;button.onclick=()=>{const o=getState().objects.find(o=>o.kind===id&&!o.isSummoned);if(o)travel(o);};card.append(portrait,tier,name,clue,reward);if(!online)card.append(button);
  if(!online&&d.tier!=='Wild'){const select=document.createElement('select');select.setAttribute('aria-label',d.name+' challenge level');for(const[k,v]of Object.entries(difficulties)){const option=document.createElement('option');option.value=k;option.textContent=v.name;select.append(option);}select.value='standard';const again=document.createElement('button');again.className='rematch';again.textContent='Try again';again.onclick=()=>retry?.(id,select.value);const note=document.createElement('small');note.textContent=d.tier==='Elite'?'Comes back after 5 minutes of daytime play. One extra try each island day. Win again: 1 spirit gem. No coins.':`One rematch each island day · 2 spirit gems. No coins.`;card.append(select,again,note);}
  cards.append(card);
 }
 let last='';return()=>{const s=getState(),d=getDefense?.()||{day:1,phase:'day'},cleared=s.fieldGuide||[],key=JSON.stringify([cleared,s.objects.filter(o=>encounterFor(o)&&!o.isSummoned).map(o=>[o.id,o.hp>0]),s.challenges,d.day,d.phase,d.paused,s.creative]);if(last===key&&panel.dataset.ready)return;last=key;panel.dataset.ready='true';panel.querySelector('.field-progress').textContent=`${cleared.length} / ${groundKinds.length} creatures found · 🪵 🪨 💎`;
  if(!online)[...cards.children].forEach((card,i)=>{const id=groundKinds[i],o=s.objects.find(o=>o.kind===id&&!o.isSummoned),done=o?.hp===0,elite=encounters[id].tier==='Elite',b=card.querySelector('button');b.textContent=done?(elite?'Resting · comes back soon':'Mist cleared!'):'Find '+encounters[id].name;b.disabled=done||!o;const again=card.querySelector('.rematch');if(again){const used=!s.creative&&s.challenges?.lastDay[id]===d.day;again.hidden=!done;again.disabled=used||d.phase!=='day'||d.paused;again.textContent=used?(elite?'Wait for your next free try':'Come back tomorrow'):'Try again';card.querySelector('select').hidden=!done;}});
 };
}
