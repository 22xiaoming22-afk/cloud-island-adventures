import type {RoomProgress} from '@/modules/Save/storage';
import {placeDecoration,switchRoomTheme} from '@/modules/Room/catalog';

const slots=['head','hand','back','aura','shoes'] as const;
const canonical=(value:unknown):unknown=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,canonical(v)])):value;
const same=(a:unknown,b:unknown)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
function normalized(room:RoomProgress):RoomProgress{
 // Gender is a derived rendering prop; it never grants or changes equipment.
 const {heroGender:unused,...value}=room;void unused;
 return {...value,accessories:{...value.accessories,shoes:value.accessories.shoes??null}};
}
/** Translate one existing Room UI action to an intention, never a replacement room. */
export function roomCommand(current:RoomProgress,requested:RoomProgress):Record<string,unknown>|null{
 const before=normalized(current),after=normalized(requested);
 if(same(before,after))return null;
 if(before.avatarId!==after.avatarId&&same({...before,avatarId:after.avatarId},after))return{type:'equip',kind:'avatar',itemId:after.avatarId};
 if(before.theme!==after.theme&&same(normalized(switchRoomTheme(before,after.theme)),after))return{type:'equip',kind:'background',itemId:after.theme};
 if(before.companionId!==after.companionId&&same({...before,companionId:after.companionId},after))return{type:'companion',itemId:after.companionId};
 if(same({...before,accessories:after.accessories},after)){
  const changed=slots.filter(slot=>before.accessories[slot]!==after.accessories[slot]);
  if(changed.length===1){const attachment=changed[0],itemId=after.accessories[attachment]??null;return{type:'equip',kind:'accessory',itemId,...(itemId===null?{attachment}:{})};}
  if(changed.length&&slots.every(slot=>after.accessories[slot]===null))return{type:'clear_accessories'};
 }
 for(let placement=0;placement<14;placement++){
  if(before.decorations[placement]===after.decorations[placement])continue;
  const itemId=after.decorations[placement],placed=placeDecoration(before,itemId,placement);
  if(placed&&same(normalized(placed),after))return{type:'place',itemId,placement};
 }
 throw Error('unsupported_room_change');
}
