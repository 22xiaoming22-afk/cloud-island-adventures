import {NextRequest,NextResponse} from 'next/server';
import {getParentAccess} from '@/modules/ParentAccess/server';
import {parentRequestContext,privateParentResponse,readParentForm,ParentRequestError} from '@/modules/ParentAccess/requests';
import {parentConfig,safeReturnPath} from '@/modules/ParentAccess/policy.mjs';
import {gameAccountConfig,resolveGameAccount} from '@/modules/ParentAccess/gameAccounts';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const actions=new Set(['login','signup','recover']);
const fields=new Set(['action','username','password','consent','next']);

export async function POST(request:NextRequest){
 const config=parentConfig(process.env);
 const redirect=(path:string,field?:'status'|'error',code?:string)=>{
  const url=new URL(path,config.configured?config.siteUrl:request.url);
  if(field&&code)url.searchParams.set(field,code);
  return privateParentResponse(NextResponse.redirect(url,303));
 };
 if(!config.configured||!gameAccountConfig().configured)return redirect('/parents/game-login','error','not_configured');
 let form:URLSearchParams;
 try{
  form=await readParentForm(request);
  for(const [name]of form)if(!fields.has(name)||form.getAll(name).length!==1)throw new ParentRequestError(400);
 }catch(error){return privateParentResponse(NextResponse.json({error:'request_rejected'},{status:error instanceof ParentRequestError?error.status:400}));}
 const action=form.get('action')||'';
 if(!actions.has(action))return redirect('/parents/game-login','error','invalid_request');
 const target=action==='signup'?'/parents/game-signup':action==='recover'?'/parents/game-recover':'/parents/game-login';
 const account=resolveGameAccount(form.get('username'));
 // Recovery always has the same outward response, including unknown names.
 if(!account)return action==='recover'?redirect('/parents/check-email','status','check_email'):redirect(target,'error',action==='login'?'login_failed':'invalid_request');
 const password=form.get('password')||'';
 if(action!=='recover'&&(password.length<(action==='signup'?12:8)||password.length>128))return redirect(target,'error','invalid_password');
 if(action==='signup'&&form.get('consent')!=='on')return redirect(target,'error','consent_required');
 const next=safeReturnPath(form.get('next'));
 let finish=privateParentResponse<NextResponse>;
 try{
  const context=await parentRequestContext(request),client=context.client;
  finish=context.finish;
  const go=(path:string,field?:'status'|'error',code?:string)=>context.finish(redirect(path,field,code));
  if(!client)return go('/parents/game-login','error','not_configured');
  if(action==='login'){
   const {error}=await client.auth.signInWithPassword({email:account.email,password});
   if(error)return go('/parents/game-login','error','login_failed');
   const access=await getParentAccess(client);
   if(access.status==='unavailable')return go('/parents/game-login','error','unavailable');
   if(!access.userId||access.status==='unverified'||access.email?.trim().toLowerCase()!==account.email){
    await client.auth.signOut({scope:'local'});
    return go('/parents/game-login','error','login_failed');
   }
   // A fixed username never grants membership or any GM/administrator role.
   return go(access.active?next:'/parents/invite');
  }
  if(action==='signup'){
   await client.auth.signUp({email:account.email,password,options:{emailRedirectTo:new URL('/auth/confirm?flow=signup',config.siteUrl).href}});
   return go('/parents/check-email','status','check_email');
  }
  try{await client.auth.resetPasswordForEmail(account.email,{redirectTo:new URL('/auth/confirm?flow=recovery',config.siteUrl).href});}catch{/* Recovery stays neutral for provider failures too. */}
  return go('/parents/check-email','status','check_email');
 }catch{
  if(action==='recover')return finish(redirect('/parents/check-email','status','check_email'));
  if(action==='signup')return finish(redirect('/parents/check-email','status','check_email'));
  return finish(redirect('/parents/game-login','error','unavailable'));
 }
}
