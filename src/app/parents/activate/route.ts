import {NextRequest,NextResponse} from 'next/server';
import {getParentAccess} from '@/modules/ParentAccess/server';
import {parentRequestContext,privateParentResponse,markAuthCompletion,readParentForm,ParentRequestError} from '@/modules/ParentAccess/requests';
import {GAME_ACTIVATION_POLICY} from '@/modules/CloudSave/constants';
export async function POST(request:NextRequest){
 let finish=privateParentResponse<NextResponse>;
 try{
  const form=await readParentForm(request);
  if(form.get('consent')!=='on'||form.get('policy')!==GAME_ACTIVATION_POLICY||form.getAll('policy').length!==1)throw new ParentRequestError(400);
  const context=await parentRequestContext(request);finish=context.finish;
  const access=await getParentAccess(context.client);
  if(!context.client||!access.userId||['unverified','signed-out','unavailable'].includes(access.status))return finish(NextResponse.json({error:'verification_required'},{status:403}));
  const {data,error}=await context.client.rpc('game_admission',{accept:true,policy:GAME_ACTIVATION_POLICY});
  const next=!error&&data?.active===true?'/parents/cloud-save':'/parents/game-access?error=unavailable';
  return markAuthCompletion(finish(NextResponse.redirect(new URL(next,context.config.siteUrl),303)),form.get('auth_transition'),new URL(context.config.siteUrl).protocol==='https:');
 }catch(error){return finish(NextResponse.json({error:'request_rejected'},{status:error instanceof ParentRequestError?error.status:503}));}
}
