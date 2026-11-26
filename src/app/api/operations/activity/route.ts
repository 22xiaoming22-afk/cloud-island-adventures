import {NextRequest,NextResponse} from 'next/server';
import {parentRequestContext,privateParentResponse} from '@/modules/ParentAccess/requests';

import {emptyBody} from '@/modules/Operations/emptyBody';

const areas=new Set(['lobby','story','island','cave','room','speaking']);
export const runtime='nodejs';
export async function POST(request:NextRequest){
 const reject=(status:number)=>privateParentResponse(NextResponse.json({ok:false},{status}));
 if(process.env.SKYSPRIG_OPERATOR_ENABLED!=='1'||process.env.SKYSPRIG_ACTIVITY_ENABLED!=='1')return reject(404);
 try{
  const {client,config,finish}=await parentRequestContext(request);
  const area=request.headers.get('x-skysprig-area');
  if(!client||!config.configured||request.headers.get('origin')!==new URL(config.siteUrl).origin)return reject(403);
  if(!area||!areas.has(area)||!await emptyBody(request))return reject(400);
  const {data,error,status}=await client.rpc('ops_record_presence',{place:area});
  return finish(NextResponse.json({ok:data===true&&!error},{status:error?status===401||status===403||error.code==='42501'?403:503:200}));
 }catch{return reject(503);}
}
