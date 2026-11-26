import {NextRequest,NextResponse} from 'next/server';
import {parentRequestContext,privateParentResponse} from '@/modules/ParentAccess/requests';
import {validOpsMetric} from '../../../../../outputs/sky-island-preview/rig/opsMetrics.mjs';
import {emptyBody} from '@/modules/Operations/emptyBody';
export const runtime='nodejs';
export async function POST(request:NextRequest){
 const reject=(status:number)=>privateParentResponse(NextResponse.json({ok:false},{status}));
 if(process.env.SKYSPRIG_OPERATOR_ENABLED!=='1'||process.env.SKYSPRIG_OPERATIONS_INSIGHTS_ENABLED!=='1')return reject(404);
 try{
  const {client,config,finish}=await parentRequestContext(request);
  if(!client||!config.configured||request.headers.get('origin')!==new URL(config.siteUrl).origin)return reject(403);
  const fields=request.headers.get('x-skysprig-event')?.split(':')??[];
  if(fields.length!==3||!validOpsMetric(fields[0],fields[1],fields[2])||!await emptyBody(request))return reject(400);
  const {data,error,status}=await client.rpc('ops_record_insight',{event_kind:fields[0],subject:fields[1],device_class:fields[2]});
  const ok=data===true&&!error;
  return finish(NextResponse.json({ok},{status:ok?200:status===401||status===403||error?.code==='42501'?403:503}));
 }catch{return reject(503);}
}
