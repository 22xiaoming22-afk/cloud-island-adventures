import {NextRequest,NextResponse} from 'next/server';
import {parentRequestContext,privateParentResponse} from '@/modules/ParentAccess/requests';
import {validOpsMetric} from '../../../../../outputs/sky-island-preview/rig/opsMetrics.mjs';
export const runtime='nodejs';
// A production NextRequest can wrap an empty POST in a non-null stream.
// Check that it has ended; never parse or retain request bodies.
async function emptyBody(request:Request){
 const length=request.headers.get('content-length');
 if(length!==null&&length!=='0')return false;
 const reader=request.body?.getReader();
 if(!reader)return true;
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{
  const empty=await Promise.race([reader.read().then(part=>part.done),new Promise<boolean>(resolve=>{timer=setTimeout(()=>resolve(false),1000);})]);
  if(!empty)void reader.cancel().catch(()=>{});
  return empty;
 }finally{clearTimeout(timer);reader.releaseLock();}
}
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
