export type PlayerGender = 'boy' | 'girl';
export type PlayerProfile = {version:1;name:string;gender:PlayerGender};
export const PLAYER_NAME_LIMIT=16;
export function playerName(value:unknown){return typeof value==='string'?value.normalize('NFC').trim().replace(/\s+/g,' '):'';}
export function validPlayerName(value:unknown){const name=playerName(value);return [...name].length>0&&[...name].length<=PLAYER_NAME_LIMIT&&/^[\p{L}\p{M}\p{N} .’'·-]+$/u.test(name)&&/[\p{L}\p{N}]/u.test(name);}
/** Display nickname, not identity: never interpolate it into speech/evaluation input. */
export function heroDisplayName(value:unknown){return validPlayerName(value)?playerName(value):'You';}
export function normalizePlayerProfile(value:unknown):PlayerProfile|null{
 if(!value||typeof value!=='object')return null;
 const candidate=value as Partial<PlayerProfile>;
 if(!validPlayerName(candidate.name)||(candidate.gender!=='boy'&&candidate.gender!=='girl'))return null;
 return{version:1,name:playerName(candidate.name),gender:candidate.gender};
}
