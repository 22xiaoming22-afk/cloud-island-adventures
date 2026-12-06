// Same-origin, authenticated WebSocket. A live acknowledgement and a durable
// checkpoint are distinct. Never retry an uncertain action in a new epoch.
import {applyWorldDelta} from './worldDelta.mjs';
const error=code=>Object.assign(Error(code),{code});
const integer=n=>Number.isSafeInteger(n)&&n>=0;
export function createLiveWorldClient({accountId,url,Socket=WebSocket,guard=()=>{},makeId=()=>crypto.randomUUID(),timeoutMs=12000}){
 let socket=null,value=null,closed=false,intent=0,pending=null,opening=null,heartbeat=null,playing=false,away=false,backgroundPresence=false,lastPresence=-Infinity;
 const snowReceipts=new Map();
 let saveTimer=null;
 const waitingForSave=()=>saveTimer!==null;
 function finishWait(){clearTimeout(saveTimer);saveTimer=null;}
 function waitForSave(ws){
  if(waitingForSave())return;
  saveTimer=setTimeout(()=>disconnect(ws,'unavailable'),timeoutMs*2);
  ws.send(JSON.stringify({type:'presence',active:false}));
  for(const fn of failures)fn(error('checkpoint_wait'));
 }
 const listeners=new Set(),failures=new Set(),durability=new Set();
 function rejectDurability(e){for(const wait of durability)wait.reject(e);durability.clear();}
 function emit(){for(const fn of listeners)fn(structuredClone(value));}
 function clearSnowReceipts(){for(const timer of snowReceipts.values())clearTimeout(timer);snowReceipts.clear();}
 function fail(code){finishWait();clearSnowReceipts();const e=error(code);pending?.reject(e);pending=null;opening?.reject(e);opening=null;rejectDurability(e);clearInterval(heartbeat);heartbeat=null;
  for(const fn of failures)fn(e);
 }
 function disconnect(ws,code){
  if(socket!==ws||closed)return;
  socket=null;fail(code);
  if(ws.readyState<2)ws.close();
 }
 function valid(frame){return frame?.accountId===accountId&&typeof frame.epoch==='string'&&integer(frame.sequence)&&integer(frame.revision)&&integer(frame.durableSequence)&&frame.durableSequence<=frame.sequence;}
 function accept(frame,initial=false){
  if(!valid(frame)||!initial&&(frame.epoch!==value?.epoch||frame.sequence<=value.sequence||frame.revision<value.revision))throw error('invalid_response');
  const next={...frame};
  if(frame.delta){if(initial||!value)throw error('invalid_response');next.snapshot=applyWorldDelta(value.snapshot,frame.delta,value.sequence);delete next.delta;}
  if(next.snapshot?.version!==1||!next.snapshot.island?.world)throw error('invalid_response');value=next;emit();
 }
 const connected=()=>!opening&&socket?.readyState===1&&!!value;
 function presence(active){const changed=away||playing!==!!active;away=false;playing=!!active;
  if(!waitingForSave()&&!opening&&socket?.readyState===1&&(changed||Date.now()-lastPresence>=800)){lastPresence=Date.now();socket.send(JSON.stringify({type:'presence',active:playing}));}
 }
 function background(){
  if(away||!connected()||!playing)return;
  if(!backgroundPresence){presence(false);return;}
  away=true;socket.send(JSON.stringify({type:'presence',active:true,background:true}));
 }
 function connect(){
  guard();if(closed)return Promise.reject(error('closed'));if(opening)return opening.promise;
  if(socket?.readyState===1&&value)return Promise.resolve(structuredClone(value));
  value=null;intent=0;playing=false;away=false;backgroundPresence=false;lastPresence=-Infinity;const ws=new Socket(url);socket=ws;
  let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});
  const timer=setTimeout(()=>disconnect(ws,'unavailable'),timeoutMs);
  opening={promise,resolve:v=>{clearTimeout(timer);resolve(v);},reject:e=>{clearTimeout(timer);reject(e);}};
  ws.addEventListener('message',event=>{
   if(socket!==ws||closed)return;
   try{const message=JSON.parse(event.data);
    if(message.type==='ready'){
     if(!opening||value)throw error('invalid_response');guard();backgroundPresence=message.backgroundPresence===true;accept(message.value,true);
     const done=opening;opening=null;done.resolve(structuredClone(value));
     presence(false);heartbeat=setInterval(()=>{if(away)return;try{guard();presence(playing);}catch{presence(false);}},1000);return;
    }
    if(!value)throw error('invalid_response');
    if(message.type==='state'){accept(message.value);return;}
    if(message.type==='saved'){
     if(!integer(message.revision)||message.revision<value.revision||!integer(message.durableSequence)||message.durableSequence<value.durableSequence||message.durableSequence>value.sequence)throw error('invalid_response');
     value={...value,revision:message.revision,durableSequence:message.durableSequence,saved:message.durableSequence===value.sequence};
     if(waitingForSave()&&value.saved){
      finishWait();lastPresence=-Infinity;
      try{guard();presence(playing&&!away);}catch{presence(false);}
      emit();
     }
     for(const wait of [...durability])if(wait.sequence<=value.durableSequence)wait.resolve(structuredClone(value));return;
    }
    if(message.type==='ack'){
     if(snowReceipts.has(message.intent)){
      clearTimeout(snowReceipts.get(message.intent));snowReceipts.delete(message.intent);
      if(message.ok===true&&integer(message.sequence)&&message.sequence<=value.sequence)return;
      if(message.ok===false&&message.error==='checkpoint_wait'){waitForSave(ws);return;}
      if(message.ok===false&&['wrong_scene','world_paused'].includes(message.error))return;
      throw error(message.error||'invalid_response');
     }
     if(!pending||message.intent!==pending.intent)throw error('invalid_response');
     if(message.ok===true&&(!integer(message.sequence)||message.sequence>value.sequence))throw error('invalid_response');
     const current=pending;pending=null;
     if(message.ok===true){current.resolve(structuredClone(value));}
     else{if(message.error==='checkpoint_wait')waitForSave(ws);current.reject(error(message.error||'invalid_command'));}return;
    }
    if(message.type==='save_pending'){if(value.snapshot.cave?.snow){waitForSave(ws);return;}for(const fn of failures)fn(error('save_pending'));return;}
    if(message.type==='error'||message.type==='stopped'){disconnect(ws,message.error||'unavailable');return;}
    throw error('invalid_response');
   }catch(e){disconnect(ws,e.code||'invalid_response');}
  });
  ws.addEventListener('close',event=>disconnect(ws,event.code===4001?'connection_replaced':'unavailable'));
  ws.addEventListener('error',()=>disconnect(ws,'unavailable'));
  return promise;
 }
  // Direction changes travel in packet order. A late receipt must not hold
  // the stop or turn behind it. State frames still carry the accepted pose.
  function caveDirection(x,y){
   guard();
   const scene=value?.snapshot.cave;
   if(!connected()||waitingForSave()||away||!playing||!scene||scene.realm||(pending&&pending.kind!=='cave_attack')||snowReceipts.size>=8)return false;
   const ws=socket,n=++intent;
   snowReceipts.set(n,setTimeout(()=>disconnect(ws,'unavailable'),timeoutMs));
   try{ws.send(JSON.stringify({type:'command',value:{intent:n,requestId:makeId(),command:{kind:'cave_input',x,y}}}));}
   catch{disconnect(ws,'unavailable');return false;}
   return true;
  }
 return {live:true,connected,waitingForSave,background,current:()=>value?structuredClone(value):null,subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);},onFailure(fn){failures.add(fn);return ()=>failures.delete(fn);},presence,
  caveDirection,snowDirection:(x,y)=>!!value?.snapshot.cave?.snow&&caveDirection(x,y),
  confirm(sequence){
   if(closed||!value||socket?.readyState!==1)return Promise.reject(error('unavailable'));
   if(!integer(sequence)||sequence>value.sequence)return Promise.reject(error('invalid_response'));
   if(value.durableSequence>=sequence)return Promise.resolve(structuredClone(value));
   return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>wait.reject(error('save_pending')),timeoutMs);
    const wait={sequence,resolve:v=>{clearTimeout(timer);durability.delete(wait);resolve(v);},reject:e=>{clearTimeout(timer);durability.delete(wait);reject(e);}};
    durability.add(wait);
   });
  },
  refresh(){if(closed)return Promise.reject(error('closed'));if(opening)return opening.promise;
   if(pending||snowReceipts.size)return Promise.reject(error('busy'));rejectDurability(error('unavailable'));if(socket){const old=socket;socket=null;old.close();}clearInterval(heartbeat);return connect();
  },
  submit(command){try{guard();if(closed||socket?.readyState!==1||!value)throw error('unavailable');if(waitingForSave())throw error('checkpoint_wait');if(away)throw error('world_paused');if(pending)throw error('busy');
   const packet={intent:intent+1,requestId:makeId(),command};if(new TextEncoder().encode(JSON.stringify(packet)).length>1024)throw error('invalid_command');
   intent++;return new Promise((resolve,reject)=>{
    const ws=socket;
    const timer=setTimeout(()=>{if(pending?.intent===packet.intent)disconnect(ws,'unavailable');},timeoutMs);
    pending={intent:packet.intent,kind:command.kind,resolve:v=>{clearTimeout(timer);resolve(v);},reject:e=>{clearTimeout(timer);reject(e);}};
    try{ws.send(JSON.stringify({type:'command',value:packet}));}catch{disconnect(ws,'unavailable');}
   });
  }catch(e){return Promise.reject(e);}},
  close(){finishWait();clearSnowReceipts();closed=true;clearInterval(heartbeat);rejectDurability(error('closed'));pending?.reject(error('closed'));pending=null;opening?.reject(error('closed'));opening=null;socket?.close();socket=null;value=null;listeners.clear();failures.clear();}
 };
}
