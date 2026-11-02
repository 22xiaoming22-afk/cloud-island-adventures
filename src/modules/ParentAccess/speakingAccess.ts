import 'server-only';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {NextRequest} from 'next/server';
import {notFound} from 'next/navigation';
import {getParentAccess,type ParentEnvironment} from './server';
import {parentRequestContext,privateParentResponse} from './requests';
import {speakingUserAllowed} from './speakingPolicy.mjs';

/** A grant is an operator-bound verified Auth UUID, never an editable nickname. */
export async function getSpeakingAccess(client?:SupabaseClient|null,env:ParentEnvironment=process.env):Promise<boolean>{
 const raw=env.SPEAKING_ALLOWED_USER_IDS;
 // No provider client/session work when no usable allowlist is configured.
 if(!speakingUserAllowed(raw?.split(',')[0]?.trim(),raw))return false;
 try{
  const access=await getParentAccess(client,env);
  return access.configured&&access.active&&access.status==='active'&&speakingUserAllowed(access.userId,raw);
 }catch{return false;}
}

export async function requireSpeakingAccess(env:ParentEnvironment=process.env){
 if(!await getSpeakingAccess(undefined,env))notFound();
}

/** Preserve refreshed HttpOnly cookies on capability and API responses. */
export async function speakingRequestContext(request:NextRequest,env:ParentEnvironment=process.env){
 const denied={allowed:false,finish:privateParentResponse};
 if(!speakingUserAllowed(env.SPEAKING_ALLOWED_USER_IDS?.split(',')[0]?.trim(),env.SPEAKING_ALLOWED_USER_IDS))return denied;
 try{
  const context=await parentRequestContext(request,env);
  const allowed=!!context.client&&await getSpeakingAccess(context.client,env);
  return {allowed,finish:context.finish};
 }catch{return denied;}
}
