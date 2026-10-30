// Ephemeral UI observers, keyed by the live island object. Nothing is written
// to an actor, save record, reward ledger or browser storage.
const observers=new WeakMap();

export function observeHits(state,{before,after,onError}={}){
 if(!state||typeof state!=='object')throw new TypeError('Choose a live world state.');
 const observer={before,after,onError,active:true};let listeners=observers.get(state);
 if(!listeners){listeners=new Set();observers.set(state,listeners);}listeners.add(observer);
 return ()=>{if(!observer.active)return;observer.active=false;listeners.delete(observer);if(!listeners.size)observers.delete(state);};
}

function report(observer,error,phase){
 // A broken display must not suppress damage or an earned reward. Optional
 // diagnostics are also isolated, while errors in applyHit still propagate.
 try{if(observer.onError)observer.onError(error,phase);else console.warn('A hit display could not update.',error);}catch{}
}

export function runObservedHit(state,object,applyHit){
 const listeners=observers.get(state);
 if(!listeners?.size||!object||!(object.hp>0))return applyHit();
 const notifications=[];
 for(const observer of [...listeners]){
  if(!observer.active)continue;
  try{const snapshot=observer.before?.(object,state);notifications.push({observer,snapshot});}catch(error){report(observer,error,'before');}
 }
 const result=applyHit();
 for(const {observer,snapshot}of notifications){
  if(!observer.active)continue;
  try{observer.after?.(snapshot,object,state,result);}catch(error){report(observer,error,'after');}
 }
 return result;
}
