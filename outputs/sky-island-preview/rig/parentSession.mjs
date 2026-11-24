// This module carries no email, token, child data or saved progress.
export const PARENT_AUTH_CHANGE_KEY='cloud-island-parent-auth-change-v1';
export const PARENT_AUTH_CHANNEL='cloud-island-parent-auth-lifecycle-v1';
const uuid=value=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export async function readParentSession(fetcher=globalThis.fetch,expectedUserId,{signal,timeoutMs=8000}={}){
 const controller=new AbortController();let timeout;
 const abort=()=>controller.abort();
 if(signal?.aborted)controller.abort();else signal?.addEventListener('abort',abort,{once:true});
 try{
  const expired=new Promise(resolve=>{timeout=setTimeout(()=>{controller.abort();resolve({status:'unavailable'});},timeoutMs);});
  const work=(async()=>{
   const response=await fetcher('/parents/session',{method:'GET',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{Accept:'application/json'},signal:controller.signal});
   if(!response.ok)return {status:'unavailable'};
   const access=await response.json();
   // The session route may return a valid JSON envelope when Auth or the
   // access lookup is temporarily unavailable. This is not a signed-out user.
   if(access?.status==='unavailable')return {status:'unavailable'};
   if(access?.status==='replaced')return {status:'replaced'};
   if(access?.configured!==true||access?.authenticated!==true)return {status:'signed-out'};
   if(access.active!==true)return {status:'inactive'};
   if(!uuid(access.userId))return {status:'unavailable'};
   if(expectedUserId&&access.userId!==expectedUserId)return {status:'different-user'};
   return {status:'allowed',userId:access.userId};
  })().catch(()=>({status:'unavailable'}));
  return await Promise.race([work,expired]);
 }finally{clearTimeout(timeout);signal?.removeEventListener('abort',abort);}
}

/** Recheck before resumed interaction; an auth-change signal blocks until reload. */
export function createParentSessionLifecycle({userId,fetcher=globalThis.fetch,window:win=globalThis.window,document:doc=globalThis.document,onState,recoverGame=false,serverAccount=false,initiallyVerified=false,timeoutMs=8000,channelFactory=name=>typeof BroadcastChannel==='function'?new BroadcastChannel(name):null}={}){
 let live=true,generation=0,request=null,changed=false,suspended=!!doc?.hidden,channel;
 let last='';const publish=(status,reason)=>{if(live){last=status;onState?.(status,reason);}};
 const cancel=()=>{generation++;request?.abort();request=null;};
 let pending='',terminal=false,reloading=false,recoveryTimer=null,startedAt=0,nextCheck=0;
 const stopTimer=()=>{win?.clearInterval?.(recoveryTimer);recoveryTimer=null;};
 const matches=id=>{try{return uuid(id)&&win.localStorage.getItem(PARENT_AUTH_CHANGE_KEY)===id&&(serverAccount||win.localStorage.getItem('cloud-island-parent-device-owner-v1')===userId)&&doc.cookie.split(';').some(v=>v.trim()==='skysprig_auth_done='+id);}catch{return false;}};
 async function recover(){
  const id=pending;
  if(!live||!recoverGame||terminal||reloading||doc?.hidden||request)return;
  const now=Date.now();
  if(!matches(id)){if(now-startedAt>8000&&last==='checking')publish('auth-change');if(now-startedAt>120000)stopTimer();return;}
  if(now<nextCheck)return;
  const version=generation;request=new AbortController();
  const result=await readParentSession(fetcher,userId,{signal:request.signal,timeoutMs});
  if(!live||generation!==version)return;
  request=null;if(doc?.hidden||!matches(id))return;
  if(result.status==='allowed'){reloading=true;stopTimer();win.location.reload();return;}
  publish(result.status);
  if(result.status!=='unavailable'){terminal=true;stopTimer();}else{nextCheck=Date.now()+15000;}
 }
 const suspend=()=>{if(!live)return;if(changed){cancel();return;}suspended=true;cancel();publish('suspended');};
 const verify=async(silent=false)=>{
  const heartbeat=silent===true;if(heartbeat&&(suspended||request||doc?.hidden))return;
  if(!live)return;if(changed){if(!heartbeat)void recover();return;}
  if(doc?.hidden){suspend();return;}
  // Returning to a tab can emit visibilitychange, focus and pageshow together.
  // Keep the first bounded verification instead of repeatedly aborting it.
  if(request&&!suspended)return;
  suspended=false;cancel();const version=generation;
  request=new AbortController();if(!heartbeat)publish('checking');
  const result=await readParentSession(fetcher,userId,{signal:request.signal,timeoutMs});
  if(!live||changed||suspended||generation!==version)return;
  request=null;if(result.status==='replaced'){changed=true;terminal=true;}if(!heartbeat||last!==result.status)publish(result.status);
 };
 const authChanged=id=>{if(!live||terminal||reloading)return;
  if(changed&&id&&pending===id)return;
  const overlap=changed&&pending&&pending!==id;
  changed=true;cancel();stopTimer();startedAt=Date.now();nextCheck=0;
  publish(recoverGame&&uuid(id)&&!overlap?'checking':'auth-change','auth-change');
  // Multiple overlapping submissions may finish out of order. Never auto-resume those.
  if(overlap){terminal=true;return;}pending=uuid(id)?id:'';
  if(recoverGame&&pending){recoveryTimer=win?.setInterval?.(recover,1500);void recover();}
 };
 const visible=()=>doc?.hidden?suspend():void verify();
 const offline=()=>{if(!live||changed)return;cancel();publish('unavailable');};
 const online=()=>{if(!live)return;if(!changed)cancel();void verify();};
 const recheck=()=>void verify();
 const storage=event=>{if(event.key===PARENT_AUTH_CHANGE_KEY||event.key===null)authChanged(event.newValue);else if(!serverAccount&&event.key==='cloud-island-parent-device-owner-v1')void verify();};
 const signal=event=>{if(event.data?.type==='parent-auth-change')authChanged(event.data.transition);};
 win?.addEventListener?.('blur',suspend);win?.addEventListener?.('pagehide',suspend);
 win?.addEventListener?.('focus',verify);win?.addEventListener?.('pageshow',verify);win?.addEventListener?.('storage',storage);
 doc?.addEventListener?.('visibilitychange',visible);
 win?.addEventListener?.('offline',offline);win?.addEventListener?.('online',online);
 doc?.addEventListener?.('parent-session-recheck',recheck);
 try{channel=channelFactory(PARENT_AUTH_CHANNEL);if(channel)channel.onmessage=signal;}catch{/* Storage/focus still enforce the boundary. */}
 if(suspended)publish('suspended');else if(initiallyVerified)publish('allowed');else void verify();
 const timer=win?.setInterval?.(()=>void verify(true),15000);
 return {verify,suspend,destroy(){if(!live)return;live=false;stopTimer();win?.clearInterval?.(timer);cancel();channel?.close?.();win?.removeEventListener?.('blur',suspend);win?.removeEventListener?.('pagehide',suspend);win?.removeEventListener?.('focus',verify);win?.removeEventListener?.('pageshow',verify);win?.removeEventListener?.('storage',storage);doc?.removeEventListener?.('visibilitychange',visible);win?.removeEventListener?.('offline',offline);win?.removeEventListener?.('online',online);doc?.removeEventListener?.('parent-session-recheck',recheck);}};
}

// Reconnect must first recheck the existing identity through the lifecycle.
// Never clear the pause flag locally or trust navigator.onLine as authority.
export function confirmParentSession({document:doc=globalThis.document,timeoutMs=10000}={}){
 return new Promise((resolve,reject)=>{
  const cleanup=()=>{clearTimeout(timer);doc.removeEventListener('parent-session-state',update);};
  const update=event=>{const status=event.detail?.status;if(!status||status==='checking'||status==='suspended')return;
   cleanup();if(status==='allowed')resolve();else reject(Object.assign(Error('session_blocked'),{code:'session_blocked',status}));};
  const timer=setTimeout(()=>{cleanup();reject(Object.assign(Error('session_unavailable'),{code:'session_unavailable'}));},timeoutMs);
  doc.addEventListener('parent-session-state',update);
  doc.dispatchEvent(new Event('parent-session-recheck'));
 });
}

/** Signal only a generic auth transition, before submitting a parent form. */
export function signalParentAuthChange({storage=()=>globalThis.localStorage,channelFactory=name=>typeof BroadcastChannel==='function'?new BroadcastChannel(name):null,nonce=()=>globalThis.crypto?.randomUUID?.()||String(Date.now())}={}){
 const transition=nonce();
 try{storage()?.setItem(PARENT_AUTH_CHANGE_KEY,transition);}catch{/* BroadcastChannel is an independent fallback. */}
 try{const channel=channelFactory(PARENT_AUTH_CHANNEL);channel?.postMessage({type:'parent-auth-change',transition});channel?.close?.();}catch{/* Focus/visibility revalidation remains active. */}
 return transition;
}
