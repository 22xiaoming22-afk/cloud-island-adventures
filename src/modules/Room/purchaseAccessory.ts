import {ROOM_ACCESSORIES} from './catalog';
import {isReleasedGear} from './archivedGear';
import type {RoomProgress} from '@/modules/Save/storage';

export function purchaseAccessory(room:RoomProgress,coins:number,id:string){
 const item=ROOM_ACCESSORIES.find(i=>i.id===id),owned=room.unlockedAccessoryIds??['leaf-headband'];
 if(!item||!isReleasedGear(id,item.slot)||owned.includes(id)||!Number.isSafeInteger(coins)||coins<item.cost)return null;
 return {coins:coins-item.cost,room:{...room,unlockedAccessoryIds:[...owned,id],accessories:{...room.accessories,[item.slot]:id}}};
}
