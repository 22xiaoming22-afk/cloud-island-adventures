import 'server-only';
import type {SupabaseClient} from '@supabase/supabase-js';
import {getParentAccess,type ParentEnvironment} from '@/modules/ParentAccess/server';

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const requestUuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const validBalance=(balance:unknown):balance is number=>typeof balance==='number'&&Number.isInteger(balance)&&balance>=0&&balance<=1000000;

// This is a single explicit UUID; never derive authorization from a display
// name, an email supplied by the browser, or a truthy fallback setting.
export function speakingCoinPilotId(env:ParentEnvironment=process.env):string|null{
 const value=env.SKYSPRIG_SPEAKING_COIN_PILOT_USER_ID?.trim().toLowerCase();
 return env.SKYSPRIG_SPEAKING_COIN_ENABLED==='1'&&value&&uuid.test(value)?value:null;
}
export function isSpeakingCoinPilot(id:string|null|undefined,env:ParentEnvironment=process.env){
 const pilot=speakingCoinPilotId(env);
 return !!pilot&&id?.toLowerCase()===pilot&&env.SKYSPRIG_OPERATOR_ENABLED==='1'&&env.SKYSPRIG_OPERATOR_USER_ID?.trim().toLowerCase()===pilot;
}

export function speakingCoinManagementEnabled(env:ParentEnvironment=process.env){
 return !!speakingCoinPilotId(env)&&env.SKYSPRIG_SPEAKING_COIN_MANAGEMENT_ENABLED==='1';
}

/** The identifier must come from the verified parent session on this request. */
export async function canUseGameSpeakingCoins(client:SupabaseClient,id:string|null|undefined,env:ParentEnvironment=process.env){
 if(!id||!speakingCoinPilotId(env))return false;
 if(!speakingCoinManagementEnabled(env))return isSpeakingCoinPilot(id,env);
 const {data,error}=await client.rpc('speaking_coin_voice_allowed');
 return !error&&data===true;
}

export async function getCoinSpeaker(client:SupabaseClient,env:ParentEnvironment=process.env){
 if(!speakingCoinManagementEnabled(env))return getCoinOperator(client,env);
 const access=await getParentAccess(client,env);
 if(!access.active||!access.userId||!await canUseGameSpeakingCoins(client,access.userId,env))return null;
 return {id:access.userId};
}

export async function getCoinOperator(client:SupabaseClient,env:ParentEnvironment=process.env){
 const pilot=speakingCoinPilotId(env);
 if(!pilot||env.SKYSPRIG_OPERATOR_ENABLED!=='1'||env.SKYSPRIG_OPERATOR_USER_ID?.trim().toLowerCase()!==pilot)return null;
 const access=await getParentAccess(client,env);
 return access.active&&access.userId?.toLowerCase()===pilot&&access.email?{id:pilot,email:access.email}:null;
}

export async function readOwnCoinWallet(client:SupabaseClient){
 const {data,error}=await client.rpc('speaking_coin_status',{p_mission:'wallet-overview'});
 return !error&&validBalance(data?.balance)?data.balance:null;
}

export function parseCoinGrant(form:URLSearchParams){
 const amount=form.get('amount')??'',requestId=form.get('requestId')??'';
 if([...form].length!==2||form.getAll('amount').length!==1||form.getAll('requestId').length!==1||
   !/^[1-9][0-9]{0,3}$/.test(amount)||Number(amount)>1000||!requestUuid.test(requestId))return null;
 return {amount:Number(amount),requestId};
}

export async function grantOwnCoins(client:SupabaseClient,actorId:string,grant:NonNullable<ReturnType<typeof parseCoinGrant>>){
 const {data,error}=await client.rpc('ops_speaking_coin_grant',{target_user:actorId,amount:grant.amount,grant_request:grant.requestId});
 return error?{status:error.code==='42501'?403:error.code==='22023'?400:503} as const:
  validBalance(data?.balance)?{status:200,balance:data.balance} as const:{status:503} as const;
}
