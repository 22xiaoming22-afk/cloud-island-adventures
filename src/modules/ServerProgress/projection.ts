import type {RoomProgress} from '@/modules/Save/storage';
import {normalizePlayerProfile} from '@/modules/Save/playerProfile';
import {normalizePhraseProgress} from '@/modules/PhraseAdventure/content.mjs';
import type {ProgressSnapshot} from './client.mjs';

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const strings=(v:unknown):v is string[]=>Array.isArray(v)&&v.length<=1000&&v.every(s=>typeof s==='string'&&s.length<160);
/** Display-only projection of an acknowledged server state. Never merges disk/learner data. */
export function projectProgress(snapshot:ProgressSnapshot){
 if(!snapshot.initialized||!snapshot.state)throw Error('not_initialized');
 const state=snapshot.state,room=state.room,missions=state.missions;
 if(!object(room)||!object(missions)||!object(missions.inventory)||!object(room.accessories)||typeof room.theme!=='string'||typeof room.avatarId!=='string')throw Error('invalid_response');
 for(const key of ['unlockedThemeIds','unlockedAvatarIds','unlockedAccessoryIds','unlockedDecorationIds','decorations'])if(!strings(room[key]))throw Error('invalid_response');
 if((room.decorations as string[]).length!==14||!object(room.decorationLayouts)||Object.values(room.decorationLayouts).some(v=>!strings(v)||v.length!==14))throw Error('invalid_response');
 if(['head','hand','back','aura','shoes'].some(k=>room.accessories&&object(room.accessories)&&room.accessories[k]!==null&&room.accessories[k]!==undefined&&typeof room.accessories[k]!=='string'))throw Error('invalid_response');
 const coins=missions.inventory['Poké Coin']??0;
 if(typeof coins!=='number'||!Number.isSafeInteger(coins)||coins<0||coins>1000000000)throw Error('invalid_response');
 if(room.companionId!==null&&typeof room.companionId!=='string')throw Error('invalid_response');
 const player=normalizePlayerProfile(state.player);
 if(state.player!=null&&!player)throw Error('invalid_response');
 const cultivation=object(state.cultivation)?state.cultivation:null;
 const completed=object(cultivation?.completed)?Object.fromEntries(Object.entries(cultivation.completed).filter(([,n])=>typeof n==='number'&&Number.isSafeInteger(n)&&n>0)) as Record<string,number>:{};
 const settings=object(state.settings)?state.settings:{};
 return{room:{...structuredClone(room),outfit:typeof room.outfit==='string'?room.outfit:'forest',hat:typeof room.hat==='string'?room.hat:'none',accessories:{...room.accessories,shoes:room.accessories.shoes??null}} as RoomProgress,
  coins,player,completed,caveFriends:strings(state.caveFriends)?state.caveFriends:[],phraseAdventure:normalizePhraseProgress(state.phraseAdventure),settings:{music:settings.music!==false,soundEffects:settings.soundEffects!==false},revision:snapshot.revision,savedAt:snapshot.savedAt};
}
export type OnlineView=ReturnType<typeof projectProgress>;
