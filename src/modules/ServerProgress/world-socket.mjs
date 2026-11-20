// Transport only: authenticate the HTTP upgrade before creating an actor. Never
// accept account/session identity, snapshots, clocks or rewards from WS messages.
import {WebSocketServer,WebSocket} from 'ws';
import {makeWorldDelta} from '../../../outputs/sky-island-preview/rig/worldDelta.mjs';

const uuid=value=>typeof value==='string'&&/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(value);
const allowedErrors=new Set(['access_required','not_initialized','migration_review','conflict','request_reused','invalid_command','intent_out_of_order','world_paused','save_pending','cooldown','blocked','out_of_range','protected','unknown_target','wrong_scene','wrong_answer','invalid_construction','not_alive']);
const safeError=e=>allowedErrors.has(e?.code)?e.code:'unavailable';
const reject=(socket,status)=>{socket.end(`HTTP/1.1 ${status} Rejected\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);};

export function attachWorldSocket(server,{origin,authorize,createActor,responseHeaders=()=>[],clock=Date.now,tickMs=100,maxActors=100,path='/api/game-world/live'}={}){
 const parsed=new URL(origin);
 if(parsed.origin!==origin||!['https:','http:'].includes(parsed.protocol)||typeof authorize!=='function'||typeof createActor!=='function')throw Error('invalid_socket_config');
 const wss=new WebSocketServer({noServer:true,maxPayload:1024,perMessageDeflate:false,clientTracking:true});
 wss.on('headers',(headers,req)=>{for(const header of responseHeaders(req))if(typeof header==='string'&&!/[\r\n]/.test(header)&&header.startsWith('Set-Cookie: '))headers.push(header);});
 const actors=new Map(),lanes=new Map(),pendingUpgrades=new Set();let stopping=false,drainFailed=false;
 function send(ws,data){
  if(ws.readyState!==WebSocket.OPEN)return false;
  if(ws.bufferedAmount>1024*1024){ws.close(1013,'Connection too slow');return false;}
  ws.send(JSON.stringify(data));return true;
 }
 function exclusive(key,fn){const previous=lanes.get(key)||Promise.resolve();const next=previous.catch(()=>{}).then(fn);lanes.set(key,next);
  void next.finally(()=>{if(lanes.get(key)===next)lanes.delete(key);}).catch(()=>{});return next;
 }
 async function release(record){
  if(record.release)return record.release;
  record.release=(async()=>{record.actor?.presence(false);const saved=record.actor?await record.actor.close():true;
   if(!saved)drainFailed=true;
   if(actors.get(record.identity.accountId)===record)actors.delete(record.identity.accountId);return saved;
  })();return record.release;
 }
 async function connected(ws,identity){
  const record={ws,identity,actor:null,frame:null,release:null,alive:true,messages:0,window:clock()};
  ws.on('error',()=>{});
  ws.on('pong',()=>{record.alive=true;});
  ws.on('close',()=>{void exclusive(identity.accountId,()=>release(record)).catch(()=>{});});
  ws.on('message',(bytes,binary)=>{
   if(!record.actor||record.release||stopping){ws.close(1013,'Not ready');return;}
   if(clock()>=identity.expiresAt){ws.close(1008,'Sign in again');return;}
   if(clock()-record.window>=1000){record.window=clock();record.messages=0;}
   if(++record.messages>32||binary){ws.close(1008,'Invalid request');return;}
   let message;try{message=JSON.parse(bytes.toString());}catch{ws.close(1008,'Invalid request');return;}
   try{
    if(message?.type==='presence'){
     const fields=Object.keys(message);
     if(fields.length===2&&Object.hasOwn(message,'active')){record.actor.presence(message.active);return;}
     if(fields.length===3&&message.active===true&&message.background===true){record.actor.presence(true,true);return;}
     throw Object.assign(Error(),{code:'invalid_command'});
    }
    if(message?.type!=='command'||Object.keys(message).length!==2)throw Object.assign(Error(),{code:'invalid_command'});
    const result=record.actor.accept(message.value);send(ws,{type:'ack',...result});
   }catch(error){send(ws,{type:'error',error:safeError(error)});}
  });
  try{await exclusive(identity.accountId,async()=>{
   const previous=actors.get(identity.accountId);
   if(previous){previous.ws.close(4001,'Another connection opened');const saved=await release(previous);if(!saved)throw Error('save_pending');}
   if(ws.readyState!==WebSocket.OPEN||stopping)return;
   if(actors.size>=maxActors)throw Error('busy');actors.set(identity.accountId,record);
   record.actor=await createActor(identity,event=>{
    if(record.release||ws.readyState!==WebSocket.OPEN)return;
    if(event.type==='state'){
     const value=event.value;
     const patch=record.frame?makeWorldDelta(record.frame.snapshot,value.snapshot,record.frame.sequence):null;
     const {snapshot,...meta}=value;
     if(send(ws,{type:'state',value:patch?{...meta,delta:patch}:{...meta,snapshot}}))record.frame=value;
    }else{send(ws,event);if(event.type==='stopped')ws.close(4002,'Progress needs reconnecting');}
   });
   if(ws.readyState!==WebSocket.OPEN||stopping){await release(record);return;}
   record.actor.presence(false); // No unattended combat while artwork is loading.
   record.frame=record.actor.current();send(ws,{type:'ready',backgroundPresence:true,value:record.frame});
  });}catch{send(ws,{type:'error',error:'unavailable'});ws.close(1013,'Try again');await release(record);}
 }
 function upgrade(req,socket,head){
  let requested;try{requested=new URL(req.url,'http://upgrade.invalid');}catch{return;}
  if(requested.pathname!==path)return;
  if(stopping||requested.search||req.headers.origin!==origin||req.headers['sec-websocket-protocol']||pendingUpgrades.size>=16){reject(socket,403);return;}
  pendingUpgrades.add(socket);socket.on('error',()=>{});
  const timeout=setTimeout(()=>socket.destroy(),8000);timeout.unref?.();
  Promise.resolve().then(()=>authorize(req)).then(identity=>{
   if(socket.destroyed||stopping)return;
   if(!uuid(identity?.accountId)||!uuid(identity?.sessionId)||!Number.isSafeInteger(identity.expiresAt)||identity.expiresAt<=clock()){reject(socket,401);return;}
   wss.handleUpgrade(req,socket,head,ws=>{void connected(ws,identity);});
  }).catch(()=>{if(!socket.destroyed)reject(socket,401);}).finally(()=>{clearTimeout(timeout);pendingUpgrades.delete(socket);});
 }
 server.on('upgrade',upgrade);
 const timer=setInterval(()=>{for(const record of actors.values()){
  if(record.release||!record.actor||record.ws.readyState!==WebSocket.OPEN)continue;
  if(clock()>=record.identity.expiresAt){record.ws.close(1008,'Sign in again');continue;}
  try{record.actor.tick();}catch{record.ws.close(1011,'Reconnect');}
 }},tickMs);timer.unref?.();
 const heartbeat=setInterval(()=>{for(const record of actors.values()){
  if(!record.alive){record.ws.terminate();continue;}record.alive=false;record.ws.ping();
 }},15000);heartbeat.unref?.();
 return {size:()=>actors.size,async close(){
  stopping=true;clearInterval(timer);clearInterval(heartbeat);server.removeListener('upgrade',upgrade);
  for(const socket of pendingUpgrades)socket.destroy();
  for(const ws of wss.clients)ws.close(1001,'Server restarting');
  // A claim may still be awaiting the database. Let its serialized startup
  // finish and close the actor before taking the final drain snapshot.
  await Promise.allSettled([...lanes.values()]);
  const results=await Promise.all([...actors.values()].map(release));
  for(const ws of wss.clients)ws.terminate();wss.close();return !drainFailed&&results.every(Boolean);
 }};
}
