import 'server-only';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {NextRequest} from 'next/server';
import {parentConfig} from '@/modules/ParentAccess/policy.mjs';
import type {ParentEnvironment} from '@/modules/ParentAccess/server';
import {readOwnCoinWallet,speakingCoinPilotId} from './speakingCoins';

const gameVoiceDocuments=new Set(['/play','/play/sky-palace','/labs/cave-rescue','/labs/companion-help','/island/starter.html']);
const reviewParameters=new Set(['preview','tour','stress','rig-audit']);

/** The caller must supply the active identity and client returned by the
 * server-side game gate, never identity headers or a value from the URL. */
export async function allowCoinMicrophone(request:NextRequest,verifiedUserId?:string,client?:SupabaseClient,env:ParentEnvironment=process.env){
 const pilot=speakingCoinPilotId(env);
 if(!pilot||verifiedUserId?.toLowerCase()!==pilot||!client||
   env.SKYSPRIG_OPERATOR_ENABLED!=='1'||env.SKYSPRIG_OPERATOR_USER_ID?.trim().toLowerCase()!==pilot||
   env.SKYSPRIG_SPEAKING_COIN_VOICE_ENABLED!=='1'||!env.OPENAI_API_KEY?.trim()||!env.SKYSPRIG_SPEAKING_COIN_DATABASE_URL?.trim())return false;
 const config=parentConfig(env);
 if(!config.configured||!config.secure||
   (request.headers.get('host')||request.nextUrl.host).toLowerCase()!==new URL(config.siteUrl).host||
   !['GET','HEAD'].includes(request.method)||!gameVoiceDocuments.has(request.nextUrl.pathname.replace(/\/$/,'')))return false;
 for(const [key,value] of request.nextUrl.searchParams){
  const name=key.toLowerCase();
  if(reviewParameters.has(name)||name==='slot'&&value!=='1')return false;
 }
 // The wallet-status RPC rechecks the live session, role and private ACL.
 // Zero coins is a valid balance; failed verification never opens the mic.
 try{return await readOwnCoinWallet(client)!==null;}catch{return false;}
}
