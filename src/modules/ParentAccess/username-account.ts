import 'server-only';
import {createParentServerClient} from './server';
import {normalizePlayerUsername} from './username-policy.mjs';

/** Own identity only. The RPC never returns an email, UUID or other account. */
export async function getOwnPlayerUsername():Promise<{available:boolean;username:string|null}>{
 try{
  const client=await createParentServerClient();
  if(!client)return {available:false,username:null};
  const {data,error}=await client.rpc('get_player_username');
  if(error||!data||typeof data!=='object'||Array.isArray(data))return {available:false,username:null};
  const value=(data as {username?:unknown}).username;
  if(value===null)return {available:true,username:null};
  const username=normalizePlayerUsername(value);
  return username&&username===value?{available:true,username}:{available:false,username:null};
 }catch{return {available:false,username:null};}
}
