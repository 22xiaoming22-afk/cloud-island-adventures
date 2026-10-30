// Schedule only routine saves. Explicit saves/pagehide remain synchronous.
// A bounded deadline prevents continuous movement from starving progress.
export function createQuietAutosave({save,busy,now=()=>performance.now(),schedule=(fn,delay)=>setTimeout(fn,delay),cancel=clearTimeout,maxWait=5000}){
 let timer=null,requestedAt=null;
 function clear(){if(timer!==null)cancel(timer);timer=null;requestedAt=null;}
 function attempt(){timer=null;if(requestedAt===null)return;
  if(busy()&&now()-requestedAt<maxWait){timer=schedule(attempt,200);return;}
  requestedAt=null;save();
 }
 return{request(){if(requestedAt!==null)return;requestedAt=now();timer=schedule(attempt,0);},cancel:clear,pending:()=>requestedAt!==null};
}
