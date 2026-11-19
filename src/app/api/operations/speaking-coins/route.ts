import {NextRequest,NextResponse} from 'next/server';
import {ParentRequestError,parentRequestContext,privateParentResponse,readParentForm} from '@/modules/ParentAccess/requests';
import {getCoinOperator,grantOwnCoins,parseCoinGrant,speakingCoinPilotId} from '@/modules/Operations/speakingCoins';

export const runtime='nodejs';
export async function POST(request:NextRequest){
 const reject=(status:number)=>privateParentResponse(NextResponse.json({ok:false},{status}));
 if(!speakingCoinPilotId())return reject(404);
 try{
  const form=await readParentForm(request);
  const input=parseCoinGrant(form);
  if(!input)return reject(400);
  const {client,finish}=await parentRequestContext(request);
  if(!client)return reject(503);
  const operator=await getCoinOperator(client);
  if(!operator)return finish(NextResponse.json({ok:false},{status:404}));
  const result=await grantOwnCoins(client,operator.id,input);
  return finish(result.status===200?NextResponse.json({ok:true,balance:result.balance}):
   NextResponse.json({ok:false},{status:result.status}));
 }catch(error){return reject(error instanceof ParentRequestError?error.status:503);}
}
