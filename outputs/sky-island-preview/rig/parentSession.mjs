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
export function createParentSessionLifecycle({userId,fetcher=globalThis.fetch,window:win=globalThis.window,document:doc=globalThis.document,onState,initiallyVerified=false,timeoutMs=8000,channelFactory=name=>typeof BroadcastChannel==='function'?new BroadcastChannel(name):null}={}){
 let live=true,generation=0,request=null,changed=false,suspended=!!doc?.hidden,channel;
 let last='';const publish=status=>{if(live){last=status;onState?.(status);}};
 const cancel=()=>{generation++;request?.abort();request=null;};
 const suspend=()=>{if(!live||changed)return;suspended=true;cancel();publish('suspended');};
 const verify=async(silent=false)=>{
  const heartbeat=silent===true;if(heartbeat&&(suspended||request||doc?.hidden))return;
  if(!live||changed)return;
  if(doc?.hidden){suspend();return;}
  suspended=false;cancel();const version=generation;
  request=new AbortController();if(!heartbeat)publish('checking');
  const result=await readParentSession(fetcher,userId,{signal:request.signal,timeoutMs});
  if(!live||changed||suspended||generation!==version)return;
  request=null;if(result.status==='replaced')changed=true;if(!heartbeat||last!==result.status)publish(result.status);
 };
 const authChanged=()=>{if(!live)return;changed=true;cancel();publish('auth-change');};
 const visible=()=>doc?.hidden?suspend():void verify();
 const storage=event=>{if(event.key===PARENT_AUTH_CHANGE_KEY||event.key===null)authChanged();else if(event.key==='cloud-island-parent-device-owner-v1')void verify();};
 const signal=event=>{if(event.data?.type==='parent-auth-change')authChanged();};
 win?.addEventListener?.('blur',suspend);win?.addEventListener?.('pagehide',suspend);
 win?.addEventListener?.('focus',verify);win?.addEventListener?.('pageshow',verify);win?.addEventListener?.('storage',storage);
 doc?.addEventListener?.('visibilitychange',visible);
 try{channel=channelFactory(PARENT_AUTH_CHANNEL);if(channel)channel.onmessage=signal;}catch{/* Storage/focus still enforce the boundary. */}
 if(suspended)publish('suspended');else if(initiallyVerified)publish('allowed');else void verify();
 const timer=win?.setInterval?.(()=>void verify(true),15000);
 return {verify,suspend,destroy(){if(!live)return;live=false;win?.clearInterval?.(timer);cancel();channel?.close?.();win?.removeEventListener?.('blur',suspend);win?.removeEventListener?.('pagehide',suspend);win?.removeEventListener?.('focus',verify);win?.removeEventListener?.('pageshow',verify);win?.removeEventListener?.('storage',storage);doc?.removeEventListener?.('visibilitychange',visible);}};
}

/** Signal only a generic auth transition, before submitting a parent form. */
export function signalParentAuthChange({storage=()=>globalThis.localStorage,channelFactory=name=>typeof BroadcastChannel==='function'?new BroadcastChannel(name):null,nonce=()=>globalThis.crypto?.randomUUID?.()||String(Date.now())}={}){
 try{storage()?.setItem(PARENT_AUTH_CHANGE_KEY,nonce());}catch{/* BroadcastChannel is an independent fallback. */}
 try{const channel=channelFactory(PARENT_AUTH_CHANNEL);channel?.postMessage({type:'parent-auth-change'});channel?.close?.();}catch{/* Focus/visibility revalidation remains active. */}
}
