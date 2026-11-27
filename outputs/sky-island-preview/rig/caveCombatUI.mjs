import {drawPlayerOverhead} from './playerOverhead.mjs';
export function caveLightSettings(width,scale,dungeon=false){
 return{radius:Math.max(135,Math.min(width*.48,(dungeon?320:270)*scale)),inner:Math.min(85*scale,width*.19),fog:dungeon?'#03080fc7':'#03080fe0'};
}

// Only the first .2s of the one-second immunity window is a visual impact.
// Feed a declining phase to the rig, not a constant 2 on every frame.
export function caveHurtTime(immune){
 return Number.isFinite(immune)&&immune>.8?1.6+Math.min(1,(immune-.8)/.2)*.4:0;
}

// Screen-space HUD stays outside world lighting, rock depth and camera movement.
export function mountCaveHealthHUD(overlay,{dungeon=false,bossName='' }={}){
 const health=overlay.querySelector('.cave-health');
 health.innerHTML='<span class="cave-hp-caption">YOUR HP <b></b></span><span class="cave-hp-track" role="progressbar" aria-label="Your health" aria-valuemin="0" aria-valuemax="5"><i></i></span>';
 const boss=document.createElement('section');boss.className='cave-boss-health';boss.hidden=true;
 boss.setAttribute('aria-label','Boss health');boss.innerHTML='<span class="cave-boss-name"><small>BOSS</small><strong></strong><b></b></span><span class="cave-boss-track" role="progressbar" aria-label="Boss health" aria-valuemin="0"><i></i></span>';
 boss.querySelector('strong').textContent=bossName;overlay.append(boss);
 let revealed=false,lastHP=-1,lastBoss='';
 function reset(){revealed=false;lastHP=-1;lastBoss='';boss.hidden=true;overlay.dataset.bossActive='false';}
 function update(hp,enemy,visible=false,maxHp=5){
  hp=Math.max(0,Math.min(maxHp,hp));
  const key=`${hp}/${maxHp}`;
  if(key!==lastHP){lastHP=key;health.querySelector('b').textContent=`${hp} / ${maxHp}`;health.querySelector('i').style.width=`${hp/maxHp*100}%`;const bar=health.querySelector('[role="progressbar"]');bar.setAttribute('aria-valuenow',String(hp));bar.setAttribute('aria-valuemax',String(maxHp));health.dataset.low=String(hp<=2);}
  if(dungeon&&visible&&enemy?.hp>0)revealed=true;
  const show=!!(dungeon&&revealed&&enemy?.hp>0);
  if(boss.hidden===show){boss.hidden=!show;overlay.dataset.bossActive=String(show);}
  if(show){const key=`${enemy.hp}/${enemy.maxHp}`;if(key!==lastBoss){lastBoss=key;boss.querySelector('b').textContent=`${enemy.hp} / ${enemy.maxHp}`;boss.querySelector('i').style.width=`${Math.max(0,Math.min(1,enemy.hp/enemy.maxHp))*100}%`;const bar=boss.querySelector('[role="progressbar"]');bar.setAttribute('aria-valuenow',String(enemy.hp));bar.setAttribute('aria-valuemax',String(enemy.maxHp));}}
 }
 reset();return{reset,update};
}

export function drawCavePlayerHealth(ctx,p,_scale,hp,maxHp=5,heroName,viewport){
 return drawPlayerOverhead(ctx,p,{name:heroName,hp,maxHp,viewport});
}
