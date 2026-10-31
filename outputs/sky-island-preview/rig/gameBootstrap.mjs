import {requireParentDevice} from './parentDevice.mjs';
// Keep a failed local module load visible, without resetting any saved island.
function report(error){
 const canvas=document.getElementById('world');if(canvas)canvas.dataset.loadError=String(error?.stack||error?.message||error);
 let panel=document.getElementById('scene-load-error');if(panel)return;
 document.querySelector('.entry-screen')?.remove();panel=document.createElement('section');panel.id='scene-load-error';panel.className='entry-screen';panel.setAttribute('role','alert');
 const title=document.createElement('strong');title.textContent='Your island could not load.';const note=document.createElement('span');note.textContent='Your save has not been reset. Please try reloading.';
 const button=document.createElement('button');button.textContent='Try again';button.onclick=()=>location.reload();const details=document.createElement('details'),summary=document.createElement('summary'),message=document.createElement('p');summary.textContent='For parents';message.textContent=String(error?.message||error);details.append(summary,message);panel.append(title,note,button,details);document.body.append(panel);
}
window.addEventListener('error',event=>{if(event.error&&event.filename?.startsWith(location.origin+'/'))report(event.error);});
requireParentDevice().then(allowed=>{if(!allowed)return;return import('./jadeBoot.mjs').then(()=>import('../game.mjs'));}).catch(report);
