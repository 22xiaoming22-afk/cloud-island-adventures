import {consumeBrowserTicket,gameUrls} from './siteRuntime.mjs';
import {SAVE_KEY,BACKUP_KEY} from '../persistence.mjs';
export const validSlot=value=>['1','2','3','test'].includes(value);
export const slotKey=slot=>`${SAVE_KEY}.slot-${slot}`;
export function scopedStorage(storage,slot){
 const translate=key=>key===SAVE_KEY?slotKey(slot):key===BACKUP_KEY?`${slotKey(slot)}.backup`:key;
 return {getItem:key=>storage?.getItem(translate(key))??null,setItem:(key,value)=>{if(!storage)throw Error('Storage unavailable');storage.setItem(translate(key),value);},removeItem:key=>storage?.removeItem(translate(key))};
}
// Copy, never remove, the former shared island into its recorded owner only.
export function preserveLegacyIsland(storage,selectedSlot=null){
 const raw=storage?.getItem(SAVE_KEY);if(!raw)return;
 const data=JSON.parse(raw),owner=data.world?.backpack?.slot;
 if(validSlot(owner)&&(!selectedSlot||owner===selectedSlot)&&!storage.getItem(slotKey(owner)))storage.setItem(slotKey(owner),raw);
}
export async function prepareSlot(storage,location,history,fetcher){
 const params=new URLSearchParams(location.hash.slice(1)),query=new URLSearchParams(location.search),ticket=params.get('room-ticket');
 let backpack=null;
 if(ticket){if(!/^[a-f0-9-]{36}$/.test(ticket))throw Error('Invalid link');if(gameUrls(location).legacy){const response=await fetcher('/room-link/'+ticket,{cache:'no-store',credentials:'omit'});if(!response.ok)throw Error('Backpack link expired');backpack=await response.json();}else backpack=await consumeBrowserTicket('room',ticket);if(!backpack)throw Error('Backpack link expired');if(!validSlot(backpack.slot))throw Error('Invalid slot');}
 const account=globalThis.document?.documentElement?.dataset?.parentAccess==='required';
 if(account&&(query.getAll('slot').some(s=>s!=='1')||(backpack&&backpack.slot!=='1')))throw Error('Only your account adventure is available');
 const slot=account?'1':backpack?.slot||(validSlot(query.get('slot'))?query.get('slot'):storage?.getItem('cloudhaven.active-slot'))||'1';
 if(!validSlot(slot))throw Error('Invalid slot');
 preserveLegacyIsland(storage,slot);
 if(!account)storage?.setItem('cloudhaven.active-slot',slot);
 query.set('slot',slot);params.delete('room-ticket');history.replaceState(null,'',location.pathname+'?'+query+(params.size?'#'+params:''));
 return {slot,backpack,storage:scopedStorage(storage,slot),key:slotKey(slot)};
}
export let incomingBackpack=null;
export function setIncomingBackpack(value){incomingBackpack=value;}
