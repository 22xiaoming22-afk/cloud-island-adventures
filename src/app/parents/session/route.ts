import {NextRequest,NextResponse} from 'next/server';
import {getParentAccess} from '@/modules/ParentAccess/server';
import {parentRequestContext,privateParentResponse} from '@/modules/ParentAccess/requests';
import {parentConfig} from '@/modules/ParentAccess/policy.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
  const configured=parentConfig(process.env).configured;
  if(!configured)return privateParentResponse(NextResponse.json({configured:false,authenticated:false,active:false,status:'unconfigured'}));
  let finish=privateParentResponse<NextResponse>;
  try{
    const context=await parentRequestContext(request);finish=context.finish;
    const access=await getParentAccess(context.client);
    const result=access.active&&access.userId?{configured:true,authenticated:true,active:true,userId:access.userId}:{configured:access.configured,authenticated:!!access.userId,active:false,status:access.status};
    return context.finish(NextResponse.json(result));
  }catch{return finish(NextResponse.json({configured,authenticated:false,active:false,status:'unavailable'},{status:503}));}
}
