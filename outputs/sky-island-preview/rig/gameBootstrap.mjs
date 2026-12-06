import {mountSpeakingCoinBalance} from './speakingCoinBalance.mjs';
import {requireParentDevice} from './parentDevice.mjs';
import {compactEntryArt} from './entryAtlas.mjs';
import {adventureArtwork} from './decodedArtwork.mjs';
import {islandMetrics,slowLoadMs} from './opsMetrics.mjs';
// Keep one island entrance visible while Auth, the cloud save and art prepare.
const entrance=document.createElement('div');entrance.className='entry-screen';entrance.id='island-opening';entrance.setAttribute('role','status');
entrance.innerHTML='<div class="entry-scroll"><small>SKYSPRIG · 雲島</small><strong>Opening island…</strong><progress aria-label="Opening island" max="100" value="20"></progress><b data-entry-percent aria-live="off">20%</b><span></span><button type="button" hidden>Try again</button></div>';
document.body.append(entrance);const retryEntrance=entrance.querySelector('button');
const timedEntry=document.documentElement.dataset.opsInsights==='true'?setTimeout(()=>{
 if(entrance.isConnected&&!document.hidden)islandMetrics().issue('load_slow','island');
},slowLoadMs):undefined;
document.documentElement.dataset.islandBoot='started';
retryEntrance.onclick=()=>location.reload();
// Module import can finish before the first playable frame. Do not rely on
// the render loop itself to offer recovery if that loop is the part that stalls.
let waitingFor='Checking your game session.';
let showStatus=false,slow=false;
const describe=()=>{if(entrance.isConnected&&showStatus)entrance.querySelector('span').textContent=waitingFor+(slow?' You can wait or try again.':'');};
setTimeout(()=>{showStatus=true;describe();},900);
setTimeout(()=>{
 if(!entrance.isConnected)return;
 slow=true;showStatus=true;describe();
 retryEntrance.hidden=false;
},12000);
// Keep a failed local module load visible, without resetting any saved island.
function report(error){
 if(document.documentElement.dataset.opsInsights==='true'){clearTimeout(timedEntry);islandMetrics().issue('load_failed','island');}
 const canvas=document.getElementById('world');if(canvas)canvas.dataset.loadError=String(error?.stack||error?.message||error);
 let panel=document.getElementById('scene-load-error');if(panel)return;
 document.querySelector('.entry-screen')?.remove();panel=document.createElement('section');panel.id='scene-load-error';panel.className='entry-screen';panel.setAttribute('role','alert');
 const title=document.createElement('strong');title.textContent='Your island could not load.';const note=document.createElement('span');note.textContent='Your save has not been reset. Please try reloading.';
 const button=document.createElement('button');button.textContent='Try again';button.onclick=()=>location.reload();const details=document.createElement('details'),summary=document.createElement('summary'),message=document.createElement('p');summary.textContent='For parents';message.textContent=String(error?.message||error);details.append(summary,message);panel.append(title,note,button,details);document.body.append(panel);
}
window.addEventListener('error',event=>{if(event.error&&event.filename?.startsWith(location.origin+'/'))report(event.error);});
// Public scenery can download while the existing device check is in flight.
// Reuse the same decoded entry texture; never read or preload account data.
if(document.documentElement.dataset.parentAccess==='required'&&location.pathname==='/island/'&&!location.search&&!location.hash)
 void adventureArtwork.load(compactEntryArt.ground,10).catch(()=>{});
requireParentDevice().then(allowed=>{if(!allowed){entrance.remove();return;}mountSpeakingCoinBalance();entrance.querySelector('progress').value=35;entrance.querySelector('[data-entry-percent]').textContent='35%';waitingFor='Preparing your island.';describe();return import('./jadeBoot.mjs').then(()=>import('../game.mjs'));}).catch(report);
