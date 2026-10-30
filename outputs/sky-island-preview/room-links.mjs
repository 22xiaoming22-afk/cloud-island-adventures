import {randomUUID} from 'node:crypto';
import {normalizeBackpack} from './equipment.mjs';

// Short-lived, single-use local handoff. No database, disk or learning history.
export function createRoomLinks(now=()=>Date.now()){
 const pending=new Map();
 const purge=()=>{for(const[k,v]of pending)if(v.expires<=now())pending.delete(k);};
 return {
  issue(raw){purge();if(pending.size>=16)throw Error('Too many pending links');const payload=normalizeBackpack(raw),ticket=randomUUID();pending.set(ticket,{payload,expires:now()+60000});return ticket;},
  consume(ticket){purge();const entry=pending.get(ticket);pending.delete(ticket);return entry?.payload??null;}
 };
}
