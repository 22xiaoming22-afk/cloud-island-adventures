import 'server-only';
import {createParentServerClient,type ParentEnvironment} from '@/modules/ParentAccess/server';
import type {InsightReport} from './insightTypes';

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type Overview={
 totals:{registered:number;registeredToday:number;activeToday:number|null;returningToday:number|null;online:number|null};
 visits:{email:string|null;area:string;lastSeenAt:string}[];
 speakers:string[];
 speechSecondsToday:number|null;
 backup:{state:'verified'|'failed';reportedAt:string;objectCheckedAt:string|null}|null;
};
export type OperationsDirectory={
 players:{email:string|null;createdAt:string;verified:boolean;lastSeenAt:string|null;area:string|null}[];
 periods:{start:string;end:string;registered:number;active:number|null;returning:number|null;speechSeconds:number|null}[];
 activitySince:string|null;
};
export async function readOperations(env:ParentEnvironment=process.env,report={page_no:1,days:30,bucket:1}):Promise<{status:404|503}|{status:200;overview:Overview;directory:OperationsDirectory|null;usageLimitMinutes:number|null;insights?:InsightReport|null}>{
 try{
  const owner=env.SKYSPRIG_OPERATOR_USER_ID?.trim().toLowerCase();
  if(env.SKYSPRIG_OPERATOR_ENABLED!=='1'||!owner||!uuid.test(owner))return {status:404};
  const client=await createParentServerClient(undefined,env);
  if(!client)return {status:503};
  const {data:{user},error}=await client.auth.getUser();
  if(error||!user||user.id.toLowerCase()!==owner||!user.email_confirmed_at||user.is_anonymous)return {status:404};
  const legacy=[...new Set((env.SPEAKING_ALLOWED_USER_IDS||'').split(',').map(x=>x.trim().toLowerCase()).filter(x=>uuid.test(x)))];
  if(legacy.length>100)return {status:503};
  const [{data,error:queryError},directory]=await Promise.all([client.rpc('ops_read_overview',{legacy_speakers:legacy}),client.rpc('ops_read_directory',report)]);
  if(queryError)return {status:queryError.code==='42501'?404:503};
  if(!data||typeof data.totals?.registered!=='number'||!Array.isArray(data.speakers)||!Array.isArray(data.visits))return {status:503};
  const limit=Number(env.SKYSPRIG_OPERATOR_SPEECH_DAILY_MINUTES);
  let insights:InsightReport|null|undefined;
  if(env.SKYSPRIG_OPERATIONS_INSIGHTS_ENABLED==='1'){
   insights=null;
   try{
    const {data:insight,error:insightError}=await client.rpc('ops_read_insights').abortSignal(AbortSignal.timeout(2500));
    if(!insightError&&insight?.journey&&insight.coins&&Array.isArray(insight.top)&&Array.isArray(insight.trail)&&Array.isArray(insight.health))insights=insight;
   }catch{/* An unavailable optional report must not take down operations. */}
  }
  return {status:200,overview:data,directory:directory.error||!Array.isArray(directory.data?.players)||!Array.isArray(directory.data?.periods)?null:directory.data,usageLimitMinutes:Number.isSafeInteger(limit)&&limit>0?limit:null,insights};
 }catch{return {status:503};}
}
