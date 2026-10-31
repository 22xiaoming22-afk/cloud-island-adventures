import {isAppOrigin} from '../rig/siteRuntime.mjs';
import {normalizeBackpack} from '../equipment.mjs';
import {CAVE_ID,caveDefinition} from './caveContent.mjs';
// A rescue can update only its originating island, from its own local window.
// Preview, stale, cross-slot and untrusted messages are always non-mutating.
export function caveReceipt(event,{popup,nonce,slot,preview=false,cave=CAVE_ID}){
 const CAVE_SPIRIT=caveDefinition(cave).spirit;
 const m=event.data;if(preview||!isAppOrigin(event.origin)||event.source!==popup||!nonce||m?.type!=='cloudhaven-cave-rescued'||m.nonce!==nonce||m.cave!==cave||m.slot!==slot)return null;
 try{const bp=normalizeBackpack(m.payload),friend=bp.spirits.find(f=>f.id===CAVE_SPIRIT.id);return bp.slot===slot&&friend?.name===CAVE_SPIRIT.name&&friend.image===CAVE_SPIRIT.image?bp:null;}catch{return null;}
}
