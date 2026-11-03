import {isAccountGame} from '@/modules/Save/accountGame';
import { rescuedSpirits, rescuedSpiritReturnVisits } from './rescuedSpirits';
import { ROOM_ACCESSORIES, ROOM_AVATARS } from '@/modules/Room/catalog';
import {isSpeakingLevel} from '@/modules/Speaking/speakingLevels';
import {DEFAULT_SAVE} from '@/modules/Save/storage';
import {normalizePlayerProfile} from '@/modules/Save/playerProfile';
import {speakingHealthSummary} from '@/modules/Save/speakingHealth';
import {gameUrls,isIslandOrigin} from '@/modules/Network/siteRuntime.mjs';

export function cloudhavenOrigin(){return gameUrls().islandOrigin;}
export const CLOUDHAVEN_GRANT='cloudhaven-auto-link-v1';
export const validCloudhavenSlot=(slot:unknown):slot is string=>typeof slot==='string'&&(isAccountGame()?slot==='1':['1','2','3','test'].includes(slot));
// An explicit connection permits only this slot's owned gear, rescued roster,
// and wallet, plus shared difficulty and a bounded aggregate health summary.
// An explicitly linked slot also shares its validated display nickname with
// the same-device island only. No name enters a URL or speech/API request.
// Question IDs, credit ledgers, learning history, transcripts, microphone
// settings and other private settings never leave this page.
export function backpackFor(slot:string,storage:Storage=localStorage){
 if(!validCloudhavenSlot(slot))throw Error('Invalid slot');
 const raw=storage.getItem(`pokemon-adventure-save-v2-slot-${slot}`);if(!raw)throw Error('Empty slot');
 const data=JSON.parse(raw),room=data?.room??(data&&data.room===undefined&&Array.isArray(data.captures)?DEFAULT_SAVE.room:null);
 if(!room||typeof room!=='object'||Array.isArray(room))throw Error('No room inventory');
 const owned=(items:{id:string;name:string;image:string;slot?:string}[],ids:unknown)=>items.filter(item=>Array.isArray(ids)&&ids.includes(item.id)).map(({id,name,image,slot})=>({id,name,image,...(slot?{slot}:{})}));
 const hand=room.accessories?.hand;
 const equippedWeapon=typeof hand==='string'&&Array.isArray(room.unlockedAccessoryIds)&&room.unlockedAccessoryIds.includes(hand)&&ROOM_ACCESSORIES.some(item=>item.id===hand&&item.slot==='hand')?hand:null;
 const profile=normalizePlayerProfile(data.player);
 return {format:'cloudhaven-room-link',version:1,slot,heroGender:profile?.gender||'boy',...(profile?{heroName:profile.name}:{}),updatedAt:new Date().toISOString(),...(isSpeakingLevel(data.settings?.speakingLevel)?{speakingLevel:data.settings.speakingLevel}:{}),speakingHealth:speakingHealthSummary(data.cultivation?.speakingHealth),...(data.room===undefined?{}:{equippedWeapon}),speakingReturnVisits:rescuedSpiritReturnVisits(data.cultivation?.completed),coins:Math.max(0,Number(data.missions?.inventory?.['Poké Coin'])||0),accessories:owned(ROOM_ACCESSORIES,room.unlockedAccessoryIds),avatars:owned(ROOM_AVATARS,room.unlockedAvatarIds),spirits:rescuedSpirits(data.cultivation?.completed)};
}
export function cloudhavenAllowed(slot:string,storage:Storage=localStorage){
 if(!validCloudhavenSlot(slot))return false;
 try{const grant=JSON.parse(storage.getItem(CLOUDHAVEN_GRANT)||'null');return isIslandOrigin(grant?.origin)&&(grant.slot===slot||Array.isArray(grant.slots)&&grant.slots.includes(slot));}catch{return false;}
}
export function allowCloudhaven(slot:string,storage:Storage=localStorage){
 if(!validCloudhavenSlot(slot))throw Error('Invalid slot');
 const slots=['1','2','3','test'].filter(id=>cloudhavenAllowed(id,storage));
 if(!slots.includes(slot))slots.push(slot);
 storage.setItem(CLOUDHAVEN_GRANT,JSON.stringify({version:2,slots,origin:cloudhavenOrigin()}));
}
