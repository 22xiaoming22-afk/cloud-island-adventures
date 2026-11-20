/** Login identifiers are separate from the child's local character nickname. */
export const PLAYER_USERNAME_POLICY_VERSION='player-account-v1-20261101';
const reserved=new Set(['admin','administrator','root','system','support','staff','moderator','gm']);
export function normalizePlayerUsername(value){
 if(typeof value!=='string'||value.length>64)return null;
 const normalized=value.trim().toLowerCase();
 return /^[a-z][a-z0-9_]{1,23}$/.test(normalized)?normalized:null;
}
export function playerUsernameReserved(value){
 const username=normalizePlayerUsername(value);
 return username!==null&&reserved.has(username);
}
