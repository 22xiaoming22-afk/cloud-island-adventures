import {NextRequest,NextResponse} from 'next/server';
import {parentRequestContext,privateParentResponse} from '@/modules/ParentAccess/requests';
import {emptyBody} from '@/modules/Operations/emptyBody';

async function respond(request:NextRequest) {
  const deny=(status:number)=>privateParentResponse(NextResponse.json({error:'unavailable'},{status}));
  const {client,config,finish}=await parentRequestContext(request);
  if(!client||!config.configured)return deny(404);
  const choice=request.headers.get('x-playtime-setting');
  const area=request.headers.get('x-playtime-area');
  const seconds=request.headers.get('x-playtime-seconds');
  if(request.method==='POST'){
    if(request.headers.get('origin')!==new URL(config.siteUrl).origin)return deny(403);
    if(!await emptyBody(request))return deny(400);
  }
  let result;
  if(request.method==='GET')result=await client.rpc('playtime_setting');
  else if((choice==='on'||choice==='off')&&area===null&&seconds===null)
    result=await client.rpc('playtime_setting',{choice:choice==='on'});
  else if(choice===null&&area&&['story','room','island','other'].includes(area)&&seconds&&/^(?:[0-9]|1[0-9]|20)$/.test(seconds))
    result=await client.rpc('playtime_tick',{area,seconds:Number(seconds)});
  else return deny(400);
  if(result.error||typeof result.data!=='boolean')return deny(result.error?.code==='42501'?403:503);
  return finish(NextResponse.json({enabled:result.data}));
}
export const GET=respond;
export const POST=respond;
