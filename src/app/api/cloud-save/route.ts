import {NextRequest,NextResponse} from 'next/server';
import {getParentAccess} from '@/modules/ParentAccess/server';
import {parentRequestContext,privateParentResponse} from '@/modules/ParentAccess/requests';
import {readCloudRequest,CloudRequestError} from '@/modules/CloudSave/request';
import {CLOUD_SAVE_POLICY} from '@/modules/CloudSave/constants';
import {validateCloudBundle,validSlot} from '@/modules/CloudSave/payload.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
async function handle(request:NextRequest,write:boolean){
 let finish=privateParentResponse<NextResponse>;
 try{
  const context=await parentRequestContext(request);finish=context.finish;
  const access=await getParentAccess(context.client);
  if(!context.client||!access.active||!access.userId)return finish(NextResponse.json({error:'access_required'},{status:403}));
  let operation:string,args:Record<string,unknown>;
  if(write){
   const body=await readCloudRequest(request);
   // This is a stale-session guard, never the identity used by the database.
   if(body.accountId!==access.userId)return finish(NextResponse.json({error:'account_changed'},{status:409}));
   if(!validSlot(body.slot)||!Number.isSafeInteger(body.revision)||Number(body.revision)<0||Number(body.revision)>=2147483647)throw new CloudRequestError(400);
   if(request.method==='DELETE'){
    if(body.confirmDelete!==true||Object.keys(body).some(key=>!['accountId','slot','revision','confirmDelete'].includes(key)))throw new CloudRequestError(400);
    operation='delete_cloud_save';args={target_slot:body.slot,expected_revision:body.revision};
   }else{
    if(body.policy!==CLOUD_SAVE_POLICY||typeof body.requestId!=='string'||!uuid.test(body.requestId)||Object.keys(body).some(key=>!['accountId','slot','revision','requestId','policy','payload'].includes(key)))throw new CloudRequestError(400);
    let payload;try{payload=validateCloudBundle(body.payload);}catch{throw new CloudRequestError(400);}
    if(payload.slot!==body.slot)throw new CloudRequestError(400);
    operation='write_cloud_save';args={target_slot:body.slot,expected_revision:body.revision,operation_id:body.requestId,contents:payload,policy:CLOUD_SAVE_POLICY};
   }
  }else{
   const params=request.nextUrl.searchParams;
   if([...params.keys()].some(key=>!['slot','revision'].includes(key))||params.getAll('slot').length>1||params.getAll('revision').length>1)throw new CloudRequestError(400);
   const slot=params.has('slot')?Number(params.get('slot')):null,revision=params.has('revision')?Number(params.get('revision')):null;
   if(slot!==null&&!validSlot(slot)||revision!==null&&(!Number.isSafeInteger(revision)||revision<1||slot===null))throw new CloudRequestError(400);
   operation='read_cloud_save';args={target_slot:slot,target_revision:revision};
  }
  const {data,error}=await context.client.rpc(operation,args);
  if(error)return finish(NextResponse.json({error:'unavailable'},{status:error.code==='22023'?400:error.code==='42501'?403:503}));
  if(write&&data?.ok!==true)return finish(NextResponse.json({error:data?.reason==='rate_limited'?'rate_limited':'conflict'},{status:data?.reason==='rate_limited'?429:409}));
  return finish(NextResponse.json({accountId:access.userId,data}));
 }catch(error){return finish(NextResponse.json({error:'request_rejected'},{status:error instanceof CloudRequestError?error.status:503}));}
}
export const GET=(request:NextRequest)=>handle(request,false);
export const POST=(request:NextRequest)=>handle(request,true);
export const DELETE=(request:NextRequest)=>handle(request,true);
