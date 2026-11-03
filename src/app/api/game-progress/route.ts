import {NextRequest,NextResponse} from 'next/server';
import {getParentAccess} from '@/modules/ParentAccess/server';
import {parentRequestContext,privateParentResponse} from '@/modules/ParentAccess/requests';
import {readCloudRequest,CloudRequestError} from '@/modules/CloudSave/request';
import {serverProgressEnabled} from '@/modules/ServerProgress/policy';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
async function handle(request:NextRequest,write:boolean){
 let finish=privateParentResponse<NextResponse>;
 try{
  const context=await parentRequestContext(request);finish=context.finish;
  const access=await getParentAccess(context.client);
  if(!context.client||!access.active||!access.userId)return finish(NextResponse.json({error:'access_required'},{status:403}));
  if(!serverProgressEnabled())return finish(NextResponse.json({accountId:access.userId,data:{enabled:false,preserveLegacy:true}}, {status:write?403:200}));
  let args:Record<string,unknown>;
  if(write){
   const body=await readCloudRequest(request,8192);
   if(body.accountId!==access.userId)return finish(NextResponse.json({error:'account_changed'},{status:409}));
   if(Object.keys(body).some(key=>!['accountId','slot','revision','requestId','command'].includes(key))||body.slot!==1||!Number.isSafeInteger(body.revision)||Number(body.revision)<0||Number(body.revision)>=2147483647||typeof body.requestId!=='string'||!uuid.test(body.requestId)||!body.command||typeof body.command!=='object'||Array.isArray(body.command))throw new CloudRequestError(400);
   args={target_slot:body.slot,expected_revision:body.revision,operation_id:body.requestId,intent:body.command};
  }else{
   const query=request.nextUrl.searchParams;
   if([...query.keys()].some(key=>key!=='slot')||query.getAll('slot').length!==1||query.get('slot')!=='1')throw new CloudRequestError(400);
   args={target_slot:Number(query.get('slot'))};
  }
  const {data,error}=await context.client.rpc(write?'command_online_progress':'read_online_progress',args);
  if(error)return finish(NextResponse.json({error:'unavailable'},{status:error.code==='42501'?403:error.code==='22023'?400:503}));
  if(write&&data?.ok!==true){
   const safe=new Set(['conflict','request_reused','not_enabled','not_initialized','deleted_source','migration_review','invalid_command','unknown_item','not_owned','already_owned','not_enough_coins','invalid_placement','unknown_question','previous_question','unsupported_command','rate_limited','reward_not_issued','reward_already_claimed']);
   const reason=safe.has(data?.reason)?data.reason:'unavailable';
   return finish(NextResponse.json({error:reason},{status:reason==='rate_limited'?429:reason==='conflict'||reason==='request_reused'?409:reason==='not_enabled'?403:reason==='unavailable'?503:422}));
  }
  // No opt-in row: retain the previously shipped local/manual-backup path.
  // In particular, never automatically import, seed, restore or sync a legacy
  // family just because a server-authority version was deployed.
  return finish(NextResponse.json({accountId:access.userId,data:!write&&data?.enabled===false?{enabled:false,preserveLegacy:true}:!write&&data?.enabled===true&&process.env.SKYSPRIG_SERVER_WORLD==='1'&&process.env.SKYSPRIG_WORLD_UI_PREVIEW==='1'?{...data,worldPreview:true}:data}));
 }catch(error){return finish(NextResponse.json({error:'request_rejected'},{status:error instanceof CloudRequestError?error.status:503}));}
}
export const GET=(request:NextRequest)=>handle(request,false);
export const POST=(request:NextRequest)=>handle(request,true);
