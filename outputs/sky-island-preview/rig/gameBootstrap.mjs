import {requireParentDevice} from './parentDevice.mjs';
// Keep one island entrance visible while Auth, the cloud save and art prepare.
const entrance=document.createElement('div');entrance.className='entry-screen';entrance.id='island-opening';entrance.setAttribute('role','status');
entrance.innerHTML='<strong>Opening island…</strong><progress aria-label="Opening island"></progress><span></span><button type="button" hidden>Try again</button>';
document.body.append(entrance);const retryEntrance=entrance.querySelector('button');
document.documentElement.dataset.islandBoot='started';
retryEntrance.onclick=()=>location.reload();
// Module import can finish before the first playable frame. Do not rely on
// the render loop itself to offer recovery if that loop is the part that stalls.
let waitingFor='Checking your game session.';
setTimeout(()=>{
 if(!entrance.isConnected)return;
 entrance.querySelector('span').textContent=waitingFor+' You can wait or try again.';
 retryEntrance.hidden=false;
},12000);
// Keep a failed local module load visible, without resetting any saved island.
function report(error){
 const canvas=document.getElementById('world');if(canvas)canvas.dataset.loadError=String(error?.stack||error?.message||error);
 let panel=document.getElementById('scene-load-error');if(panel)return;
 document.querySelector('.entry-screen')?.remove();panel=document.createElement('section');panel.id='scene-load-error';panel.className='entry-screen';panel.setAttribute('role','alert');
 const title=document.createElement('strong');title.textContent='Your island could not load.';const note=document.createElement('span');note.textContent='Your save has not been reset. Please try reloading.';
 const button=document.createElement('button');button.textContent='Try again';button.onclick=()=>location.reload();const details=document.createElement('details'),summary=document.createElement('summary'),message=document.createElement('p');summary.textContent='For parents';message.textContent=String(error?.message||error);details.append(summary,message);panel.append(title,note,button,details);document.body.append(panel);
}
window.addEventListener('error',event=>{if(event.error&&event.filename?.startsWith(location.origin+'/'))report(event.error);});
requireParentDevice().then(allowed=>{if(!allowed){entrance.remove();return;}waitingFor='Preparing your island.';return import('./jadeBoot.mjs').then(()=>import('../game.mjs'));}).catch(report);
