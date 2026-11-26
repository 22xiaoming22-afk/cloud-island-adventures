import {NextRequest,NextResponse} from 'next/server';
import {getParentAccess} from '@/modules/ParentAccess/server';
import {parentRequestContext,privateParentResponse,markAuthCompletion,readParentForm,ParentRequestError} from '@/modules/ParentAccess/requests';
import {safeReturnPath} from '@/modules/ParentAccess/policy.mjs';
import {GAME_ACTIVATION_POLICY} from '@/modules/CloudSave/constants';
export async function POST(request:NextRequest){
 let finish=privateParentResponse<NextResponse>;
 try{
  const form=await readParentForm(request);
  if([...form.keys()].some(key=>!['consent','policy','next','auth_transition'].includes(key))||form.get('consent')!=='on'||form.get('policy')!==GAME_ACTIVATION_POLICY||form.getAll('policy').length!==1)throw new ParentRequestError(400);
  const context=await parentRequestContext(request);finish=context.finish;
  const access=await getParentAccess(context.client);
  if(!context.client||!access.userId||!(access.active||access.status==='inactive'))return finish(NextResponse.json({error:'verification_required'},{status:403}));
  const next=safeReturnPath(form.get('next'));
  const result=access.active?null:await context.client.rpc('game_admission',{accept:true,policy:GAME_ACTIVATION_POLICY});
  const destination=access.active||!result?.error&&result?.data?.active===true
   ?next:'/parents/game-access?'+new URLSearchParams({next,error:'unavailable'}).toString();
  return markAuthCompletion(finish(NextResponse.redirect(new URL(destination,context.config.siteUrl),303)),form.get('auth_transition'),new URL(context.config.siteUrl).protocol==='https:');
 }catch(error){return finish(NextResponse.json({error:'request_rejected'},{status:error instanceof ParentRequestError?error.status:503}));}
}
