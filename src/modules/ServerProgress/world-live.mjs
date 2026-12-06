// Authoritative, account-scoped simulation. Database latency never advances the
// simulation clock or blocks input. An accepted action is NOT a durable save.
// The transport supplies a verified identity and an IO bound to that identity.
import {randomUUID} from 'node:crypto';
import {applyWorldIntent} from './world-engine.mjs';
import {packWorld,unpackWorld,bindWorldRoom,visibleWorldSnapshot} from './world-service.mjs';

const uuid=value=>typeof value==='string'&&/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(value);
const err=code=>Object.assign(Error(code),{code});
const fatal=new Set(['conflict','request_reused','access_required','migration_review','not_enabled']);
const receiptLimit=256;

// Do not silently migrate a legacy save here: the existing reviewed initialization
// path must have created a checkpoint first. Claiming a revision also fences any
// older process: its next CAS fails instead of overwriting this actor's progress.
export async function openLiveWorld({accountId,sessionId,io,clock=Date.now,makeId=randomUUID,onEvent=()=>{},maxUnsavedMs=5000,saveEveryMs=1000}){
 if(!uuid(accountId)||!uuid(sessionId)||!io?.load||!io?.commit)throw err('invalid_scope');
 if(!Number.isSafeInteger(maxUnsavedMs)||maxUnsavedMs<1000||!Number.isSafeInteger(saveEveryMs)||saveEveryMs<250||saveEveryMs>=maxUnsavedMs)throw err('invalid_options');
 const row=await io.load();if(row.error)throw err(row.error);
 if(!row.snapshot||!Number.isSafeInteger(row.revision)||row.revision<1)throw err('not_initialized');
 let world;
 try{world=unpackWorld(row.snapshot);bindWorldRoom(world.state,row.room);}catch{throw err('migration_review');}
 let now=clock();if(!Number.isSafeInteger(now)||now<world.last)throw err('invalid_clock');
 // Offline time and previously held buttons must never become unattended combat.
 world.last=now;clearControls(world);
 const epoch=makeId();if(!uuid(epoch))throw err('invalid_scope');
 let revision=row.revision,sequence=0,durableSequence=0,lastIntent=0;
 let phase='active',active=true,background=false,lastInput=now,lastPulse=now,lastSaved=now,dirtySince=null;
 let inFlight=null,pending=null,reward=null,lastError=null,closing=false,retryAt=0;
 const receipts=new Map(),requestIds=new Map();
 const publish=value=>{try{onEvent(value);}catch{/* A failed consumer cannot corrupt persistence. */}};
 const checkpoint=()=>({...packWorld(world),live:{version:1,epoch,sequence,lastIntent}});
 const claim=await io.commit(makeId(),revision,row.roomRevision,{kind:'live_claim',epoch},checkpoint());
 if(!claim?.ok||claim.replayed!==false||claim.revision!==revision+1)throw err(claim?.error||'unavailable');
 revision=claim.revision;
 function envelope(){const snapshot=visibleWorldSnapshot(checkpoint());
  return {accountId,epoch,sequence,revision,durableSequence,saved:sequence===durableSequence,phase,snapshot:structuredClone(snapshot)};
 }
 function stop(code){phase='stopped';active=false;clearControls(world);lastError=code;publish({type:'stopped',error:code});}
 function checkClock(){const value=clock();if(!Number.isSafeInteger(value)||value<now){stop('invalid_clock');throw err('invalid_clock');}now=value;return value;}
 function pauseForCheckpoint(){
  if(phase!=='active'||dirtySince===null||now-dirtySince<maxUnsavedMs)return;
  phase='saving';active=false;clearControls(world);
  publish({type:'save_pending',error:'save_timeout'});
 }
 function changed(next){world=next;sequence++;dirtySince??=now;publish({type:'state',value:envelope()});}
 async function persist(){
  if(inFlight)return inFlight;
  if(phase==='stopped'||(sequence===durableSequence&&!pending))return;
  checkClock();if(now<retryAt)return;
  // Freeze the exact bytes + request ID until the result is known. A timeout may
  // mean the DB DID commit; a later retry must reuse the receipt, not mint a save.
  pending??={requestId:makeId(),base:revision,...(reward||{sequence,capturedAt:now,snapshot:checkpoint(),command:{kind:'live_checkpoint',epoch,sequence}})};
  const write=pending;
  inFlight=(async()=>{
   try{
    const result=await io.commit(write.requestId,write.base,row.roomRevision,write.command,write.snapshot);
    if(!result?.ok){const code=result?.error||'unavailable';if(fatal.has(code))stop(code);else{lastError=code;retryAt=clock()+500;publish({type:'save_pending',error:code});}return;}
    if(result.revision!==write.base+1||typeof result.replayed!=='boolean'){stop('invalid_response');return;}
    if(result.coinRoomRevision!==undefined){
     const maximum=row.roomRevision+(write.command.kind==='cave_phrase_rescue'?2:1);
     if(!Number.isSafeInteger(result.coinRoomRevision)||result.coinRoomRevision<=row.roomRevision||result.coinRoomRevision>maximum){stop('conflict');return;}
     row.roomRevision=result.coinRoomRevision;
    }
    if(write.command.kind==='cave_phrase_rescue'){
     // The existing SQL receipt trigger grants the companion and increments the
     // room revision atomically. Keep this semantic receipt, then refresh its
     // anchor before acknowledging durability or accepting another action.
     const confirmed=await io.load();
     if(confirmed.error){if(fatal.has(confirmed.error))stop(confirmed.error);else throw err('unavailable');return;}
     if(confirmed.revision!==result.revision||confirmed.snapshot?.live?.epoch!==epoch||confirmed.snapshot.live.sequence!==write.sequence||![row.roomRevision,row.roomRevision+1].includes(confirmed.roomRevision)){stop('conflict');return;}
     row.roomRevision=confirmed.roomRevision;reward=null;
    }
    revision=result.revision;durableSequence=write.sequence;pending=null;lastSaved=write.capturedAt;retryAt=0;lastError=null;
    dirtySince=sequence===durableSequence?null:write.capturedAt;
    // If play had to pause, checkpoint the remaining accepted actions before
    // resuming. Do not reset the unsaved deadline on a partially caught-up save.
    if(phase==='saving'&&sequence===durableSequence&&!closing){phase='active';active=false;world.last=clock();}
    publish({type:'saved',revision,durableSequence,sequence});
   }catch{lastError='unavailable';retryAt=clock()+500;publish({type:'save_pending',error:'unavailable'});}
   finally{inFlight=null;}
  })();
  return inFlight;
 }
 function accept(packet){
  checkClock();if(closing||phase==='stopped')throw err(lastError||'closed');
  pauseForCheckpoint();
  if(!packet||Object.keys(packet).length!==3||!uuid(packet.requestId)||!Number.isSafeInteger(packet.intent)||packet.intent<1||!packet.command||typeof packet.command!=='object'||Array.isArray(packet.command)||Buffer.byteLength(JSON.stringify(packet))>1024)throw err('invalid_command');
  const previous=receipts.get(packet.intent),signature=JSON.stringify(packet);
  if(previous){if(previous.signature!==signature)throw err('request_reused');return {...previous.result,replayed:true};}
  if(packet.intent!==lastIntent+1)throw err('intent_out_of_order');
  if(requestIds.has(packet.requestId))throw err('request_reused');
  // Snow can pipeline turns alongside an attack. Reject each in-flight input
  // by intent so the stream stays ordered across a slow checkpoint.
  const waiting=phase==='saving'&&world.cave?.snow;
  if(!waiting&&phase!=='active')throw err('save_pending');
  const idleSnow=world.cave?.snow&&!active&&!background;
  if(!waiting&&!idleSnow&&(!active||background))throw err('world_paused');
  // Continuous movement/control has its own deadline; an attack packet does not
  // renew a stale held direction after a tab switch or lost connection.
  let result;
  if(waiting)result={ok:false,reason:'checkpoint_wait'};
  else if(idleSnow)result={ok:false,reason:'world_paused'};
  else result=applyWorldIntent(world,packet.command,now,{liveClock:true});
  lastIntent=packet.intent;
  let answer;
  if(result.ok){if(['cave_input','flight_input'].includes(packet.command.kind))lastInput=now;changed(result.next);
   if(packet.command.kind==='cave_phrase_rescue'){
    // Freeze this exact scene until its trigger has run. A later cave exit must
    // not erase the friend/scene needed by the transaction's reward validation.
    phase='saving';active=false;clearControls(world);
    reward={sequence,capturedAt:now,snapshot:checkpoint(),command:structuredClone(packet.command)};
   }
   answer={ok:true,intent:lastIntent,sequence,durable:false};}
  else answer={ok:false,intent:lastIntent,error:result.reason};
  receipts.set(lastIntent,{signature,result:answer});
  requestIds.set(packet.requestId,lastIntent);
  while(receipts.size>receiptLimit){const first=receipts.keys().next().value;receipts.delete(first);for(const [id,n] of requestIds)if(n===first)requestIds.delete(id);}
  return answer;
 }
 function presence(value,away=false){
  checkClock();if(closing||phase==='stopped')return;
  if(typeof value!=='boolean'||typeof away!=='boolean'||away&&!value)throw err('invalid_command');
  const wasActive=active;
  // Only the outdoor island keeps simulating. An away socket cannot start
  // an adventure or send gameplay commands; the native socket heartbeat
  // and expiry check, not a throttled browser timer, establish liveness.
  background=away&&wasActive&&!world.cave&&!world.flight?.active;
  active=value&&phase==='active'&&(!away||background);lastPulse=now;
  if(background)clearControls(world);
  if(!active){clearControls(world);world.last=now;}else if(!wasActive)world.last=now;
 }
 function tick(){
  checkClock();if(closing||phase==='stopped')return;
  pauseForCheckpoint();
  if(!background&&now-lastPulse>3000){active=false;clearControls(world);}
  if(active&&phase==='active'&&now-world.last>=200){
   // Snow and flight can hold a direction through a delayed command receipt.
   // An explicitly requested snow route is already managed by the server.
   if(now-lastInput>(world.flight?.active||world.cave?.snow?1600:800)){
    if(world.cave?.snow)world.cave.input=null;
    else clearControls(world);
   }
   const command=world.cave?{kind:'cave_input',x:world.cave.input?.x||0,y:world.cave.input?.y||0}:world.flight?.active?{kind:'flight_input',x:world.flight.input?.x||0,y:world.flight.input?.y||0}:{kind:'outdoor_tick'};
   const result=applyWorldIntent(world,command,now,{trailActive:!background});if(result.ok)changed(result.next);
  }
  if(pending||(sequence>durableSequence&&(now-lastSaved>=saveEveryMs||phase==='saving')))void persist();
 }
 return {accept,tick,presence,flush:persist,current:envelope,
  status:()=>({phase,revision,sequence,durableSequence,lastError,pending:!!pending,writing:!!inFlight}),
  async close(){closing=true;active=false;clearControls(world);if(inFlight)await inFlight;
   // A receipt retry can confirm an older checkpoint. Drain the newer accepted
   // actions too, with a bounded retry count and the caller's shutdown deadline.
   for(let attempt=0;attempt<3&&phase!=='stopped'&&sequence!==durableSequence;attempt++){retryAt=0;await persist();}
   phase='stopped';return sequence===durableSequence;
  }};
}

function clearControls(world){
 if(world.cave){world.cave.input=null;world.cave.run.path=[];world.cave.run.target=null;world.cave.run.moving=false;}
 if(world.flight){world.flight.input={x:0,y:0};world.flight.target=null;world.flight.goal=null;}
}
