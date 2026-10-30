export function sprintState(){return {energy:100,delay:0,exhausted:false};}
export function stepSprint(s,dt,wantsRun,moving){
 dt=Math.max(0,Math.min(.1,dt));
 const running=wantsRun&&moving&&!s.exhausted&&s.energy>0;
 if(running){s.energy=Math.max(0,s.energy-dt*25);s.delay=1;if(s.energy===0)s.exhausted=true;}
 else {s.delay=Math.max(0,s.delay-dt);if(!s.delay)s.energy=Math.min(100,s.energy+dt*18);if(s.energy>=30)s.exhausted=false;}
 return running;
}
export function mountSprint(){
 const state=sprintState(),box=document.createElement('div');box.className='sprint-control';
 box.innerHTML='<button type="button" aria-pressed="false" title="Run · Hold Shift">Run <kbd>Shift</kbd></button><progress max="100" value="100" aria-label="Running energy"></progress>';
 const toolbar=document.querySelector('.bottom');toolbar.insertBefore(box,toolbar.querySelector('#attack'));const button=box.querySelector('button'),bar=box.querySelector('progress');let selected=false;
 const release=()=>{selected=false;button.setAttribute('aria-pressed','false');};
 button.onclick=()=>{selected=!selected;button.setAttribute('aria-pressed',String(selected));};
 window.addEventListener('blur',release);document.addEventListener('visibilitychange',()=>{if(document.hidden)release();});
 let lastLabel='';return {state,selected:()=>selected,release,update(active,visible){box.hidden=!visible;bar.value=state.energy;const label=state.exhausted?'Resting…':active?'Running':'Run';if(label!==lastLabel){button.innerHTML=`${label} <kbd>Shift</kbd>`;lastLabel=label;}box.dataset.exhausted=String(state.exhausted);}};
}
