import {BASE_HERO_HP,maxHeroHp,speakingHealthStatus} from './speakingHealth.mjs';

// Scene runs own current HP, while the selected island owns permanent growth.
// Only a newly increased ceiling grants its difference; repainting or receiving
// an identical summary never heals a wounded hero.
export function syncRunHeroHealth(run,state){
 if(!run)return false;
 const before=Number.isInteger(run.maxHp)?run.maxHp:BASE_HERO_HP,next=maxHeroHp(state);
 run.maxHp=next;
 const gained=Math.max(0,next-before);
 const hp=Number.isFinite(run.hp)?run.hp:BASE_HERO_HP;
 run.hp=Math.max(0,Math.min(next,hp+(hp>0?gained:0)));
 return gained>0;
}

// Persistence must copy the active scene's wounded HP, not the outdoor value
// left behind on entry. This also settles a new ceiling before the next frame.
export function syncRunHealthToWorld(run,state){
 if(!run)return false;
 syncRunHeroHealth(run,state);
 state.hp=run.hp;
 return true;
}

// Controllers expose only a scoped sync operation, never their mutable run.
export function syncActiveSceneHealth(controllers){
 for(const controller of controllers)if(controller?.isOpen()&&controller.syncHealthToWorld?.())return true;
 return false;
}

export function mountLearningHealth(getState){
 const host=document.querySelector('.health')||document.getElementById('health');
 const label=document.createElement('p');label.className='learning-health';label.setAttribute('role','status');
 label.style.cssText='margin:8px 0;padding:10px 12px;border-radius:10px;background:#24272b;font:600 18px/1.5 var(--game-font,sans-serif);color:#f1ede5';
 host?.insertAdjacentElement('afterend',label);
 let last='';
 return()=>{
  const state=getState(),info=speakingHealthStatus(state.speakingHealth,state.speakingLevel);
  const text=`Learning HP +${info.bonus} / 5`+(info.maxed?'':` · ${info.remainingAnswers} more ${info.remainingAnswers===1?'answer':'answers'} for +1 max HP`);
  if(text!==last){last=text;label.textContent=text;}
 };
}
