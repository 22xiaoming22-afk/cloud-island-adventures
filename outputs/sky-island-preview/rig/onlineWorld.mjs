import {syncParty} from '../spirits.mjs';
import {createWorldClient} from './worldCommands.mjs';
import {DEVICE_OWNER_KEY} from './parentDevicePolicy.mjs';
import {PARENT_AUTH_CHANGE_KEY} from './parentSession.mjs';
let active=null;
export const activeOnlineWorld=()=>active;
export async function connectOnlineWorld(accountId){
 const generation=localStorage.getItem(PARENT_AUTH_CHANGE_KEY);
 function guard(){if(document.hidden||document.documentElement.dataset.parentSessionPaused==='true'||localStorage.getItem(DEVICE_OWNER_KEY)!==accountId||localStorage.getItem(PARENT_AUTH_CHANGE_KEY)!==generation)throw Error('session_blocked');}
 const client=createWorldClient({accountId,guard,storage:localStorage,locks:navigator.locks,request:fetch,makeId:()=>crypto.randomUUID()});
 try{const first=await client.refresh();if(!first.revision)await client.submit({kind:'enter_world'});guard();}
 catch(e){client.close();throw e;}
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
 syncParty(w);return {flight:envelope.snapshot.flight,state:w,defense:d,combat:envelope.snapshot.combat,cave:envelope.snapshot.cave};
}
