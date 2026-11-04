import {PARENT_AUTH_CHANGE_KEY,PARENT_AUTH_CHANNEL} from './parentSession.mjs';

// Operator-bound Auth UUIDs, never usernames, email or editable profile claims.
// Invalid configuration fails closed as a whole; no partial/implicit grants.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function speakingUserAllowed(userId,raw){
 if(typeof userId!=='string'||!UUID.test(userId)||typeof raw!=='string'||!raw.trim()||raw.length>100)return false;
 const ids=raw.split(',').map(value=>value.trim().toLowerCase());
 if(!ids.length||ids.length>2||ids.some(value=>!UUID.test(value))||new Set(ids).size!==ids.length)return false;
 return ids.includes(userId.toLowerCase());
}

export async function readSpeakingAccess(fetcher=globalThis.fetch,{signal,timeoutMs=8000}={}){
 const controller=new AbortController();let timeout;
 const abort=()=>controller.abort();
 if(signal?.aborted)return false;
 signal?.addEventListener('abort',abort,{once:true});
 try{
  const expired=new Promise(resolve=>{timeout=setTimeout(()=>{controller.abort();resolve(false);},timeoutMs);});
  const work=(async()=>{
   const response=await fetcher('/parents/speaking-access',{method:'GET',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{Accept:'application/json'},signal:controller.signal});
   if(!response.ok)return false;
   const value=await response.json();
   return !controller.signal.aborted&&value!==null&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===1&&value.allowed===true;
  })().catch(()=>false);
  return await Promise.race([work,expired]);
 }finally{clearTimeout(timeout);signal?.removeEventListener('abort',abort);}
}

// Presentation capability only. Server handlers/layouts independently enforce
// the grant. Auth-change revocation stays closed until this page is reloaded.
export function createSpeakingAccessLifecycle({fetcher=globalThis.fetch,window:win=globalThis.window,document:doc=globalThis.document,onAllowed,onPending,timeoutMs=8000,channelFactory=name=>typeof BroadcastChannel==='function'?new BroadcastChannel(name):null}={}){
 let live=true,generation=0,request=null,changed=false,suspended=!!doc?.hidden,channel;
 const publish=value=>{if(live)onAllowed?.(value===true);};
 const cancel=()=>{generation++;request?.abort();request=null;};
 const suspend=()=>{if(!live)return;suspended=true;cancel();publish(false);};
 const verify=async()=>{
  if(!live||changed)return;
  if(doc?.hidden){suspend();return;}
  suspended=false;cancel();const version=generation;
  request=new AbortController();publish(false);onPending?.();
  const allowed=await readSpeakingAccess(fetcher,{signal:request.signal,timeoutMs});
  if(!live||changed||suspended||generation!==version)return;
  request=null;publish(allowed);
 };
 const authChanged=()=>{if(!live)return;changed=true;cancel();publish(false);};
 const visible=()=>doc?.hidden?suspend():void verify();
 const storage=event=>{if(event.key===PARENT_AUTH_CHANGE_KEY||event.key===null)authChanged();};
 const signal=event=>{if(event.data?.type==='parent-auth-change')authChanged();};
 win?.addEventListener?.('blur',suspend);win?.addEventListener?.('pagehide',suspend);
 win?.addEventListener?.('focus',verify);win?.addEventListener?.('pageshow',verify);win?.addEventListener?.('storage',storage);
 doc?.addEventListener?.('visibilitychange',visible);
 try{channel=channelFactory(PARENT_AUTH_CHANNEL);if(channel)channel.onmessage=signal;}catch{/* Focus and visibility still revalidate. */}
 publish(false);if(!suspended)void verify();
 return {verify,suspend,destroy(){if(!live)return;live=false;cancel();channel?.close?.();win?.removeEventListener?.('blur',suspend);win?.removeEventListener?.('pagehide',suspend);win?.removeEventListener?.('focus',verify);win?.removeEventListener?.('pageshow',verify);win?.removeEventListener?.('storage',storage);doc?.removeEventListener?.('visibilitychange',visible);}};
}
