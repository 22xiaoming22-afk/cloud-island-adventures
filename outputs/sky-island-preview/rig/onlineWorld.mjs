import {syncParty} from '../spirits.mjs';
import {createWorldClient} from './worldCommands.mjs';
import {createLiveWorldClient} from './liveWorldClient.mjs';
import {DEVICE_OWNER_KEY} from './parentDevicePolicy.mjs';
import {PARENT_AUTH_CHANGE_KEY,confirmParentSession} from './parentSession.mjs';
import {compactEntryArt} from './entryAtlas.mjs';
import {adventureArtwork} from './decodedArtwork.mjs';
let active=null;
export const activeOnlineWorld=()=>active;
export async function connectOnlineWorld(accountId){
 const generation=localStorage.getItem(PARENT_AUTH_CHANGE_KEY);
 function guard(){if(document.hidden||document.documentElement.dataset.parentSessionPaused==='true'||localStorage.getItem(DEVICE_OWNER_KEY)!==accountId||localStorage.getItem(PARENT_AUTH_CHANGE_KEY)!==generation)throw Error('session_blocked');}
 let liveOffered=false;
 const request=async(...args)=>{const response=await fetch(...args);if(args[1]?.method==='GET'&&response.ok){const body=await response.clone().json();liveOffered=body.accountId===accountId&&body.transport==='websocket-v1';}return response;};
 let client=createWorldClient({accountId,guard,storage:localStorage,locks:navigator.locks,request,makeId:()=>crypto.randomUUID()});
 // Safari may deliver pageshow/focus during module import. A temporary
 // "checking" pause is not a failed login. Never proceed on a timer alone.
 async function confirmed(operation){
  for(let attempt=0;;attempt++){try{return await operation();}catch(e){
   if(e.message!=='session_blocked'||attempt>=3||localStorage.getItem(DEVICE_OWNER_KEY)!==accountId||localStorage.getItem(PARENT_AUTH_CHANGE_KEY)!==generation)throw e;
   await new Promise((resolve,reject)=>{
    const cleanup=()=>{clearTimeout(timer);document.removeEventListener('parent-session-state',update);};
    const update=event=>{const status=event?.detail?.status;if(status&& !['allowed','checking','suspended'].includes(status)){cleanup();reject(e);return;}
     try{guard();cleanup();resolve();}catch{/* wait for verified foreground session */}};
    const timer=setTimeout(()=>{cleanup();reject(e);},20000);document.addEventListener('parent-session-state',update);update();
   });
  }}
 }
 // Overlap two public terrain downloads with the server checkpoint. Shared
 // decode promises prevent a second download; game.mjs retains PNG fallback.
 if(typeof Image==='function')for(const url of [compactEntryArt.ground,compactEntryArt.skyCliff])void adventureArtwork.load(url,10).catch(()=>{});
 try{await confirmed(async()=>{let first;
   try{first=await client.refresh();}catch(e){if(e.code!=='live_required'||!liveOffered)throw e;first=await client.refresh();}
   if(!first.revision)await client.submit({kind:'enter_world'});guard();});
  if(liveOffered){client.close();const url=new URL('/api/game-world/live',location.href);url.protocol=url.protocol==='https:'?'wss:':'ws:';
   client=createLiveWorldClient({accountId,url:url.href,guard});await confirmed(()=>client.refresh());}
 }
 catch(e){client.close();throw e;}
 // The retry button used to call refresh while the Auth lifecycle was still
 // paused after an offline check. Verify first; never replay pending actions.
 const refresh=client.refresh.bind(client);let reconnect=null;
 client.refresh=({keepConnected=false}={})=>{
  if(reconnect)return reconnect;
  reconnect=(async()=>{await confirmParentSession();guard();
   if(keepConnected&&client.connected?.())return client.current();
   return refresh();
  })().finally(()=>{reconnect=null;});
  return reconnect;
 };
 active=client;return client;
}
// Hydrate display-only data, not an import: legacy save migrations may relocate actors.
export function displayCheckpoint(envelope){
 const packed=envelope.snapshot?.island;if(!packed?.world||!packed.defense)throw Error('invalid_world');
 const w=structuredClone(packed.world),d=structuredClone(packed.defense);
 w.tiles=new Map(w.tiles);w.gardenTimers=new Map(w.gardenTimers);w.freeParts=new Set(w.freeParts);
 d.cooldowns=new Map(d.cooldowns);d.damage=new Map(d.damage);
 const actors=new Map(w.objects.map(o=>[o.id,o]));
 d.shots=d.shots.map(p=>({...p,target:actors.get(p.target)})).filter(p=>p.target);
 if(envelope.snapshot.flight?.active)Object.assign(w.hero,envelope.snapshot.flight.position);
 syncParty(w);return {flight:envelope.snapshot.flight,state:w,defense:d,combat:envelope.snapshot.combat,trailFinds:envelope.snapshot.trailFinds,cave:envelope.snapshot.cave};
}
