// No static imports: even a failed engine request can display recovery controls.
const cover=document.createElement('section');cover.className='entry-screen';cover.setAttribute('role','status');
const panel=document.createElement('div'),brand=document.createElement('small');
panel.className='entry-scroll';brand.textContent='SKYSPRIG · 雲島';
const title=document.createElement('strong'),note=document.createElement('span'),again=document.createElement('button');
title.textContent='Opening island…';again.type='button';again.textContent='Try again';again.hidden=true;
again.onclick=()=>location.reload();panel.append(brand,title,note,again);cover.append(panel);document.body.append(cover);
const timer=setTimeout(()=>{note.textContent='Downloading the island. You can wait or try again.';again.hidden=false;},12000);
// Loading as a script separates transport errors from errors in the running
// game. Never replay authentication, gameplay or save operations on a JS error.
function download(url){return new Promise((resolve,reject)=>{
 const script=document.createElement('script');script.src=url;
 script.onload=()=>resolve();script.onerror=()=>{script.remove();reject(Error('download'));};document.head.append(script);
});}
async function open(){
 try{try{await download('/island-client/engine.js');}
 catch{await new Promise(done=>setTimeout(done,600));await download('/island-client/engine.js?retry=1');}
 if(document.documentElement.dataset.islandBoot==='started')cover.remove();
 else{title.textContent='The island could not start.';note.textContent='Your save has not been reset.';again.hidden=false;}}
 catch{title.textContent='The island download was interrupted.';note.textContent='Check your connection and try again. Your save has not been reset.';again.hidden=false;}
 finally{clearTimeout(timer);}
}
if(document.documentElement.dataset.parentAccess==='required')void open();
else{clearTimeout(timer);title.textContent='Please open the island from the game.';again.hidden=false;}
