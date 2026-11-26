import {checkDeviceAccount,isParentUserId} from './parentDevicePolicy.mjs';
import {readParentSession,createParentSessionLifecycle,PARENT_AUTH_CHANGE_KEY} from './parentSession.mjs';
import {setIslandPracticeAccount} from './practiceMode.mjs';

function ownIslandPath(location){
 const value=location?.pathname;
 if(typeof value!=='string'||!/^\/island(?:\/|$)/.test(value)||/[\\?#\u0000-\u001f]/.test(value)||/%(?:0a|0d|5c)/i.test(value))return '/island/';
 // Preserve only the opaque save-slot selector. Names, tickets and every other
 // query field must not pass through login/device redirect URLs.
 let slots=[];
 try{if(typeof location?.search==='string'&&location.search.length<=2048)slots=new URLSearchParams(location.search).getAll('slot');}catch{}
 return value+(slots.length===1&&['1','2','3','test'].includes(slots[0])?'?slot='+slots[0]:'');
}

// Authentication is checked before touching local progress or opening island
// IndexedDB. Only the opaque parent UID is used for the local owner marker.
export async function requireParentDevice({document=globalThis.document,window=globalThis.window,location=globalThis.location,fetcher=globalThis.fetch,storage=()=>globalThis.localStorage}={}){
 if(document?.documentElement?.dataset?.parentAccess!=='required')return true;
 const next=encodeURIComponent(ownIslandPath(location));
 const leave=path=>{try{location.replace(path+'?next='+next);}catch{}return false;};
 const access=await readParentSession(fetcher);
 if(access.status!=='allowed')return leave(access.status==='inactive'?'/parents/game-access':'/login');
 if(!isParentUserId(access.userId))return leave('/login');
 const browser=window?.addEventListener&&document?.createElement;
 // Resolve server authority before consulting the legacy device owner. An
 // online account must not read, claim or initialize any local save slot.
 let mode;
 if(browser){
  const generation=storage().getItem(PARENT_AUTH_CHANGE_KEY);
  const {readProgressMode}=await import('/cloud-sync/authority.mjs');
  mode=await readProgressMode(access.userId,fetcher);
  if(storage().getItem(PARENT_AUTH_CHANGE_KEY)!==generation)throw Error('session_blocked');
  if(mode==='world'){
   if(!['/island/','/island/index.html'].includes(location.pathname)||location.search||location.hash){
    location.replace('/island/');return false;
   }
   mountParentIslandLifecycle({document,window,location,fetcher,storage,userId:access.userId,worldMode:true});
   const {connectOnlineWorld}=await import('./onlineWorld.mjs');
   await connectOnlineWorld(access.userId,generation);setIslandPracticeAccount(access.userId);return true;
  }
  if(mode==='online'){location.replace('/play');return false;}
 }
 let result;try{result=checkDeviceAccount(storage(),access.userId);}catch{return leave('/parents/device');}
 if(result.status!=='allowed')return leave('/parents/device');
 if(browser){
  const {mountCloudSync}=await import('/cloud-sync/browser.mjs');
  if(!await mountCloudSync({accountId:access.userId}))return false;
 }
 if(browser)mountParentIslandLifecycle({document,window,location,fetcher,storage,userId:access.userId});
 return true;
}

/** A top-layer curtain plus transient simulation flag; never writes a save. */
export function mountParentIslandLifecycle({document:doc=globalThis.document,window:win=globalThis.window,location=globalThis.location,fetcher=globalThis.fetch,storage=()=>globalThis.localStorage,userId,channelFactory,worldMode=false}={}){
 const curtain=doc.createElement('dialog');curtain.lang='zh-Hant';curtain.setAttribute('aria-label','確認家長登入');
 curtain.style.cssText='position:fixed;inset:0;margin:0;width:100vw;max-width:none;height:100dvh;max-height:none;box-sizing:border-box;border:0;padding:24px;background:#17191b;color:#f4f0e7;z-index:2147483647;place-items:center;font:500 20px/1.65 Inter,"Noto Sans TC",sans-serif;';
 const panel=doc.createElement('section');panel.style.cssText='max-width:36rem;padding:28px;border:1px solid #9a8759;border-radius:20px;background:#222528;';
 const heading=doc.createElement('h1');heading.textContent='確認家長登入';heading.style.cssText='font-size:30px;margin:0 0 20px;';
 const note=doc.createElement('p');note.setAttribute('role','status');
 const retry=doc.createElement('button');retry.type='button';retry.textContent='重新載入並確認';retry.style.cssText='font:inherit;padding:14px 22px;min-height:56px;border:1px solid #a99260;border-radius:14px;background:#30343a;color:#fff;cursor:pointer;';retry.onclick=()=>location.reload();
 const center=doc.createElement('a');center.href='/parents/device?next='+encodeURIComponent(ownIslandPath(location));center.textContent='回家長中心';center.style.cssText='display:block;color:#f4f0e7;margin-top:18px;';
 panel.append(heading,note,retry,center);curtain.append(panel);doc.body.append(curtain);let blocked=true,currentStatus='checking';
 retry.onclick=()=>{if(currentStatus==='unavailable')void lifecycle.verify();else location.reload();};
 const inputEvents=['keydown','keyup','keypress','pointerdown','pointerup','click','dblclick','wheel','touchstart','touchmove','submit'];
 const prevent=event=>{
  if(!blocked)return;
  if(worldMode&&!curtain.open&&event.target?.closest?.('.world-connection-notice'))return;
  if(curtain.contains(event.target)){
   // Preserve native Tab/Enter/Space control defaults, but never let dialog
   // keystrokes reach the global cave/realm/snow gameplay handlers.
   if(['keydown','keyup','keypress'].includes(event.type)){event.stopImmediatePropagation();if(event.key==='Escape')event.preventDefault();}
   return;
  }
  event.preventDefault();event.stopImmediatePropagation();
 };
 const cancel=event=>event.preventDefault();curtain.addEventListener('cancel',cancel);
 for(const type of inputEvents)win.addEventListener(type,prevent,{capture:true,passive:false});
 const setPaused=(paused,status,reason)=>{
  blocked=paused;doc.documentElement.dataset.parentSessionPaused=String(paused);
  if(paused&&status!=='checking'&&status!=='suspended'&&!(worldMode&&status==='unavailable')){curtain.hidden=false;curtain.style.display='grid';if(!curtain.open){try{curtain.showModal();}catch{curtain.setAttribute('open','');}}}
  else{if(curtain.open)curtain.close();curtain.hidden=true;curtain.style.display='none';}
  const EventClass=win.CustomEvent??globalThis.CustomEvent;
  if(EventClass)doc.dispatchEvent(new EventClass('parent-session-state',{detail:{paused,status,reason}}));
 };
 const lifecycle=createParentSessionLifecycle({userId,fetcher,window:win,document:doc,initiallyVerified:true,recoverGame:true,serverAccount:worldMode,...(channelFactory?{channelFactory}:{}),onState(status,reason){
  if(reason==='auth-change')status='auth-change';
  currentStatus=status;
  if(status==='allowed'&&!worldMode){
   let owner;try{owner=checkDeviceAccount(storage(),userId);}catch{owner={status:'storage-unavailable'};}
   if(owner.status!=='allowed'){note.textContent='無法確認這個家長的本機進度歸屬。請回家長中心確認；原有進度沒有被清除。';retry.hidden=false;center.hidden=false;setPaused(true,'device-blocked');return;}
  }
  const waiting=status==='checking'||status==='suspended';
  const offline=status==='unavailable';
  heading.textContent=offline?'網路連線中斷':'確認家長登入';
  retry.textContent=offline?'重新連線':'重新載入並確認';
  curtain.style.background=offline?'rgba(23,25,27,.35)':'#17191b';
  note.textContent=status==='replaced'?'帳號已在另一台裝置登入，此處遊戲已停止。請重新登入才能換回這台。':waiting?'正在確認原本的家長登入。確認完成前，遊戲已暫停，不能操作。':status==='auth-change'?'另一個頁面正在進行家長帳號操作。請完成後重新載入；原有進度沒有被清除。':'原本的家長登入或遊戲資格已改變，或目前無法確認。請重新載入或回家長中心，原有進度沒有被清除。';
  if(offline)note.textContent='遊戲已暫停，進度沒有重設。網路恢復後會重新確認連線，也可以按「重新連線」。';
  retry.hidden=waiting;center.hidden=waiting||offline;setPaused(status!=='allowed',status,reason);
 }});
 return {verify:lifecycle.verify,destroy(){lifecycle.destroy();for(const type of inputEvents)win.removeEventListener(type,prevent,{capture:true});curtain.removeEventListener('cancel',cancel);curtain.remove();}};
}
