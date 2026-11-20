import {NextRequest,NextResponse} from 'next/server';
import {ParentRequestError,parentRequestContext,privateParentResponse,readParentForm} from '@/modules/ParentAccess/requests';
import {parseCoinManagement,readCoinManagementAccount} from '@/modules/Operations/coinManagement';
import {getCoinOperator,speakingCoinManagementEnabled} from '@/modules/Operations/speakingCoins';

export const runtime='nodejs';
export async function POST(request:NextRequest){
 const reject=(status:number)=>privateParentResponse(NextResponse.json({ok:false},{status}));
 if(!speakingCoinManagementEnabled())return reject(404);
 try{
  const input=parseCoinManagement(await readParentForm(request));
  if(!input)return reject(400);
  const {client,finish}=await parentRequestContext(request);
  if(!client||!await getCoinOperator(client))return reject(404);
  const result=input.action==='find'?await client.rpc('ops_speaking_coin_find',{p_email:input.email}):
   input.action==='permission'?await client.rpc('ops_speaking_voice_set',{target:input.target,enabled:input.enabled,expected:input.expected}):
    await client.rpc('ops_speaking_coin_grant_managed',{target:input.target,amount:input.amount,receipt:input.receipt});
  const reply=(body:object,status=200)=>finish(NextResponse.json(body,{status}));
  if(result.error){
   const status=result.error.code==='42501'?403:result.error.code==='22023'?400:result.error.code==='40001'?409:503;
   return reply({ok:false},status);
  }
  if(input.action==='find'&&result.data===null)return reply({ok:true,account:null});
  const account=readCoinManagementAccount(result.data);
  if(!account||input.action!=='find'&&account.id!==input.target.toLowerCase())return reply({ok:false},503);
  return reply({ok:true,account});
 }catch(error){return reject(error instanceof ParentRequestError?error.status:503);}
}
