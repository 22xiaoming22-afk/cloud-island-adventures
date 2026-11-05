// Durable intent journal only. Never persist a world snapshot on the device or
// optimistically credit rewards. All sessions reload the same server checkpoint.
import {applyWorldDelta} from './worldDelta.mjs';
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(v);
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const rev=n=>Number.isSafeInteger(n)&&n>=0;
const error=code=>Object.assign(Error(code),{code});
const rejected=new Set(['wrong_answer','invalid_command','conflict','request_reused','already_initialized','not_initialized','wrong_scene','unknown_target','blocked','out_of_range','protected','cooldown','invalid_construction','world_paused','not_alive','migration_review','live_required']);
export function createWorldClient({accountId,storage,locks,request,makeId,guard=()=>{}}){
 if(!uuid(accountId)||!locks?.request)throw error('invalid_scope');
 const key='skysprig-world-intent-v1:'+accountId;let value=null,closed=false,busy=false;
 function check(){if(closed)throw error('closed');guard();}
 function pending(){const raw=storage.getItem(key);if(raw===null)return null;let p;
  try{p=JSON.parse(raw);}catch{throw error('journal_damaged');}
  if(p?.accountId!==accountId||!uuid(p.requestId)||!rev(p.revision)||!obj(p.command))throw error('journal_damaged');
  return p;
 }
 async function remote(body){
  check();const r=await request('/api/game-world',{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000),headers:{Accept:'application/json',...(body?{'Content-Type':'application/json','X-Skysprig-World-Delta':'1'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const data=await r.json();check();if(!r.ok)throw error(typeof data.error==='string'?data.error:'unavailable');
  if(data.accountId!==accountId||!rev(data.revision))throw error('invalid_response');return data;
 }
 async function read(floor=0){const next=await remote(null);
  if(next.revision<Math.max(value?.revision??0,floor)||(next.revision===0?next.snapshot!==null:!obj(next.snapshot?.island?.world)||next.snapshot.version!==1))throw error('invalid_response');
  value=next;return structuredClone(value);
 }
 async function apply(p){
  let saved;
  try{const receipt=await remote(p);
   if(receipt.ok!==true||receipt.revision!==p.revision+1)throw error('invalid_response');
   if(receipt.replayed===false&&receipt.delta){
    try{
     if(value?.revision!==p.revision)throw error('invalid_response');
     receipt.snapshot=applyWorldDelta(value.snapshot,receipt.delta,p.revision);
    }catch{receipt.snapshot=null;}
   }
   if(receipt.replayed===false&&receipt.snapshot?.version===1&&obj(receipt.snapshot?.island?.world)){
    check();value={accountId,revision:receipt.revision,snapshot:receipt.snapshot};saved=structuredClone(value);
   }else saved=await read(receipt.revision);
  }catch(e){
   if(!rejected.has(e.code))throw e;
   // Only a definitive rejection can clear before read-back, and never rebase.
   check();if(pending()?.requestId!==p.requestId)throw error('journal_changed');
   storage.removeItem(key);value=null;await read();throw e;
  }
  check();if(pending()?.requestId!==p.requestId)throw error('journal_changed');
  storage.removeItem(key);return saved;
 }
 async function locked(fn){check();if(busy)throw error('busy');busy=true;try{return await locks.request(key,{mode:'exclusive',ifAvailable:true},async lock=>{if(!lock)throw error('busy');check();return fn();});}finally{busy=false;}}
 return {refresh:()=>locked(async()=>{const p=pending();return p?apply(p):read();}),
  submit:c=>locked(async()=>{if(!value)throw error('not_loaded');if(pending())throw error('pending');if(!obj(c))throw error('invalid_command');
   const p={accountId,revision:value.revision,requestId:makeId(),command:c};const bytes=JSON.stringify(p);if(new TextEncoder().encode(bytes).length>1024)throw error('invalid_command');check();storage.setItem(key,bytes);return apply(p);
  }),current:()=>value?structuredClone(value):null,close(){closed=true;value=null;}};
}
