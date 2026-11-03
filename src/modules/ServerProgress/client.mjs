/** Immediate, acknowledged commands. Never upload a replacement save or optimistically award items. */
export class ProgressError extends Error {
 constructor(code){super(code);this.code=code;}
}
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const definite=new Set(['conflict','request_reused','not_initialized','deleted_source','migration_review','invalid_command','unknown_item','not_owned','already_owned','not_enough_coins','invalid_placement','unknown_question','previous_question','unsupported_command','reward_not_issued','reward_already_claimed']);

export function createProgressClient(io){
 if(!uuid.test(io.accountId)||![1,2,3].includes(io.slot))throw new ProgressError('invalid_scope');
 let snapshot=null,busy=false,closed=false;
 const copy=value=>structuredClone(value);
 const guard=()=>{if(closed)throw new ProgressError('closed');io.guard();};
 function accept(envelope,write=false){
  guard();
  if(envelope?.accountId!==io.accountId)throw new ProgressError('account_changed');
  const data=envelope.data;
  if(!object(data))throw new ProgressError('invalid_response');
  if(data.enabled===false)throw new ProgressError('not_enabled');
  if(write&&data.ok!==true)throw new ProgressError('invalid_response');
  const initialized=write||data.initialized===true;
  if(!write&&typeof data.initialized!=='boolean')throw new ProgressError('invalid_response');
  const revision=initialized?data.revision:0;
  if(!Number.isSafeInteger(revision)||revision<0||(initialized&&(!revision||!object(data.state)))||(snapshot&&revision<snapshot.revision))throw new ProgressError('invalid_response');
  snapshot={initialized,revision,state:initialized?copy(data.state):null,savedAt:data.savedAt??null};
  io.onState?.(copy(snapshot));
  return copy(data);
 }
 async function exclusive(fn){
  guard();if(busy)throw new ProgressError('busy');busy=true;
  try{return await io.lock(async()=>{guard();return fn();});}finally{busy=false;}
 }
 function pending(){
  const row=io.readPending();
  if(row===null)return null;
  if(!object(row)||row.accountId!==io.accountId||row.slot!==io.slot||!uuid.test(row.requestId)||!Number.isSafeInteger(row.revision)||row.revision<0||!object(row.command))throw new ProgressError('journal_damaged');
  return copy(row);
 }
 async function read(){const data=accept(await io.read());return data;}
 async function transmit(row){
  guard();
  try{
   const data=accept(await io.send(copy(row)),true);
   guard();io.clearPending(row.requestId);return data;
  }catch(error){
   guard();
   if(definite.has(error?.code)){
    // Rejected by the server, not an uncertain timeout. Never silently rebase a purchase.
    io.clearPending(row.requestId);await read();
   }
   // Unknown outcomes, lost acknowledgements and rate limits keep the SAME UUID/revision.
   throw error;
  }
 }
 return {
  load:()=>exclusive(async()=>{const row=pending();if(row)return transmit(row);return read();}),
  submit:command=>exclusive(async()=>{
   if(!snapshot)throw new ProgressError('not_loaded');
   if(pending())throw new ProgressError('pending');
   if(!object(command))throw new ProgressError('invalid_command');
   const row={accountId:io.accountId,slot:io.slot,revision:snapshot.revision,requestId:io.uuid(),command:copy(command)};
   guard();io.writePending(copy(row));guard();
   return transmit(row);
  }),
  snapshot:()=>snapshot?copy(snapshot):null,
  close(){closed=true;snapshot=null;},
 };
}

/** Small same-origin command journal only; the three existing save stores stay untouched. */
export function browserProgressClient({accountId,slot,guard,onState,storage=globalThis.localStorage,locks=globalThis.navigator?.locks,request=globalThis.fetch,uuid:makeId=()=>crypto.randomUUID()}){
 if(!locks?.request)throw new ProgressError('locking_unavailable');
 const key=`skysprig-server-command-v1:${accountId}:${slot}`;
 const readPending=()=>{const raw=storage.getItem(key);if(raw===null)return null;try{return JSON.parse(raw);}catch{throw new ProgressError('journal_damaged');}};
 async function remote(method,body){
  guard();let response;
  try{response=await request(`/api/game-progress${method==='GET'?`?slot=${slot}`:''}`,{method,credentials:'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000),...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});}
  catch{throw new ProgressError('connection');}
  guard();let result;try{result=await response.json();}catch{throw new ProgressError('invalid_response');}
  if(!response.ok){
   const allowed=new Set([...definite,'account_changed','not_enabled','rate_limited','access_required','request_rejected']);
   throw new ProgressError(allowed.has(result?.error)?result.error:'unavailable');
  }
  return result;
 }
 return createProgressClient({accountId,slot,guard,onState,uuid:makeId,readPending,
  lock:fn=>locks.request(key,{mode:'exclusive',ifAvailable:true},lock=>{if(!lock)throw new ProgressError('busy');return fn();}),
  writePending(row){guard();const text=JSON.stringify(row);if(new TextEncoder().encode(text).length>8192)throw new ProgressError('invalid_command');storage.setItem(key,text);},
  clearPending(requestId){guard();if(readPending()?.requestId!==requestId)throw new ProgressError('journal_changed');storage.removeItem(key);},
  read:()=>remote('GET'),send:row=>remote('POST',row),
 });
}
