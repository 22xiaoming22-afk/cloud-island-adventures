import {practiceMode,selectPracticeMode,subscribePracticeMode} from './practiceMode.mjs';
import {appURL} from './siteRuntime.mjs';
// Presentation only: server layouts and API independently verify Auth UUIDs.
export function createSpeakingAccess({read=globalThis.fetch,origin=globalThis.location?.origin,paused=()=>false,changed=()=>{},timeout=2000,now=()=>Date.now()}={}){
 let allowed=false,checked=-Infinity,generation=0,pending=null,controller=null;
 const current=()=>allowed&&!paused()&&now()-checked<30000;
 function publish(value){allowed=value===true;checked=allowed?now():-Infinity;changed(current());}
 function invalidate(){generation++;controller?.abort();controller=null;pending=null;publish(false);}
 function refresh(){
  if(paused()){invalidate();return Promise.resolve(false);}if(pending)return pending;
  let endpoint;try{endpoint=new URL('/parents/speaking-access',origin);if(!['http:','https:'].includes(endpoint.protocol))throw Error();}catch{invalidate();return Promise.resolve(false);}
  const version=generation,requestController=new AbortController();controller=requestController;const signal=requestController.signal;let timer;
  const job=Promise.race([
   Promise.resolve().then(()=>read(endpoint.href,{method:'GET',mode:'same-origin',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{Accept:'application/json'},signal})).then(async response=>{
    if(!response?.ok||response.redirected)return false;
    if(response.url){const final=new URL(response.url);if(final.origin!==endpoint.origin||final.pathname!==endpoint.pathname)return false;}
    const body=await response.json();return body!==null&&typeof body==='object'&&!Array.isArray(body)&&Object.keys(body).length===1&&body.allowed===true;
   }),
   new Promise(resolve=>{timer=setTimeout(()=>{requestController.abort();resolve(false);},timeout);}),
  ]).catch(()=>false).then(value=>{if(version!==generation)return false;publish(value===true&&!paused());return current();}).finally(()=>{clearTimeout(timer);if(version===generation){pending=null;controller=null;}});
  pending=job;return job;
 }
 return{current,refresh,invalidate};
}
let browserAccess=null;
function access(){
 if(browserAccess)return browserAccess;if(typeof window==='undefined'||typeof document==='undefined')return null;
 let away=false,authChanged=false;
 const paused=()=>away||authChanged||document.hidden||document.documentElement.dataset.parentSessionPaused==='true';
 const update=allowed=>{document.documentElement.dataset.speakingAccess=String(practiceMode(allowed)==='speaking');document.dispatchEvent(new Event('speaking-access-state'));};
 browserAccess=createSpeakingAccess({paused,changed:update});
 subscribePracticeMode(()=>update(browserAccess.current()));
 const style=document.createElement('style');style.textContent=':root:not([data-speaking-access="true"]) :is([data-speaking-only],.guided-launch,.guided-settings,.buddy-request,.speaking-invitation,.speaking-check-settings,.starter-island-bar [data-guide],.cave-talk){display:none!important}';document.head.append(style);
 const recheck=()=>{browserAccess.invalidate();if(!paused())void browserAccess.refresh();};
 const revoke=()=>{authChanged=true;browserAccess.invalidate();};
 window.addEventListener('blur',()=>browserAccess.invalidate());window.addEventListener('focus',recheck);
 document.addEventListener('visibilitychange',recheck);document.addEventListener('parent-session-state',recheck);
 window.addEventListener('storage',event=>{if(event.key==='cloud-island-parent-auth-change-v1'||event.key===null)revoke();});
 try{const channel=new BroadcastChannel('cloud-island-parent-auth-lifecycle-v1');channel.onmessage=event=>{if(event.data?.type==='parent-auth-change')revoke();};window.addEventListener('pagehide',()=>channel.close(),{once:true});}catch{/* Focus still revalidates. */}
 window.addEventListener('pagehide',()=>{away=true;browserAccess.invalidate();});window.addEventListener('pageshow',()=>{away=false;recheck();});
 setInterval(()=>{if(!paused())recheck();},25000);recheck();return browserAccess;
}
export const speakingAllowed=()=>practiceMode(access()?.current()===true)==='speaking';
export const verifySpeakingAccess=async()=>practiceMode((await access()?.refresh())===true)==='speaking';
export function mountPracticeModes(panel){
 if(!panel)return;
 const box=document.createElement('section'),toggle=document.createElement('button'),link=document.createElement('a');
 box.className='beginner-settings';toggle.type='button';toggle.hidden=true;toggle.setAttribute('role','switch');toggle.setAttribute('aria-label','Speaking Adventure / 口說冒險');
 toggle.style.cssText='font:inherit;font-weight:700;min-height:48px;margin:6px 12px 6px 0;padding:6px 14px;border:1px solid #978662;border-radius:12px;background:#24282a;color:#fff5df;cursor:pointer';
 link.textContent='Play Phrase Adventure · 情境片語';link.href=appURL('/play?practice=phrases');link.style.cssText='display:inline-flex;align-items:center;min-height:48px;color:#f0dfb8;text-decoration:underline';
 link.addEventListener('click',()=>selectPracticeMode('phrases',false));
 function render(){const eligible=access()?.current()===true,oral=practiceMode(eligible)==='speaking';toggle.hidden=!eligible;toggle.setAttribute('aria-checked',String(oral));toggle.textContent='選擇模式 · '+(oral?'口說冒險':'情境片語');}
 toggle.onclick=()=>{if(access()?.current()===true)selectPracticeMode(speakingAllowed()?'phrases':'speaking',true);render();};
 box.append(toggle,link);panel.prepend(box);document.addEventListener('speaking-access-state',render);render();
}
if(typeof document!=='undefined')access();
