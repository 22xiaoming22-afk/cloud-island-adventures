import {NextRequest,NextResponse} from 'next/server';
import {getParentAccess} from '@/modules/ParentAccess/server';
import {parentRequestContext,privateParentResponse,markAuthCompletion,readParentForm,ParentRequestError} from '@/modules/ParentAccess/requests';
import {parentConfig,safeReturnPath,normalizeInviteCode,PARENT_POLICY_VERSION} from '@/modules/ParentAccess/policy.mjs';
import {lookupPlayerLogin,playerLoginConfigured} from '@/modules/ParentAccess/player-login';
import {normalizePlayerUsername,playerUsernameReserved,PLAYER_USERNAME_POLICY_VERSION} from '@/modules/ParentAccess/username-policy.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const fields:Record<string,Set<string>>={
 login:new Set(['action','next','identifier','email','password']),
 signup:new Set(['action','next','email','password','consent']),
 recover:new Set(['action','next','email']),
 'reset-password':new Set(['action','next','password']),
 redeem:new Set(['action','next','invite_code','consent']),
 logout:new Set(['action','next']),
 'claim-username':new Set(['action','next','username','consent']),
};
const emailOK=(value:string)=>value.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const passwordOK=(value:string,minimum:number)=>value.length>=minimum&&value.length<=128;
const reasons=new Set(['ok','unauthenticated','email_unconfirmed','consent_required','access_revoked','invalid_code','rate_limited']);

export async function POST(request:NextRequest){
  const config=parentConfig(process.env);
  let transition:string|null=null, destination='/play';
  const redirect=(path:string,field?:'status'|'error',code?:string)=>{const url=new URL(path,config.configured?config.siteUrl:request.url);if(field&&code)url.searchParams.set(field,code);if(destination!=='/play'&&(path==='/parents/invite'||(path==='/login'&&field==='error')))url.searchParams.set('next',destination);return markAuthCompletion(privateParentResponse(NextResponse.redirect(url,303)),transition,url.protocol==='https:');};
  if(!config.configured)return redirect('/parents/setup');
  let form:URLSearchParams;
  try{form=await readParentForm(request);}catch(error){return privateParentResponse(NextResponse.json({error:'request_rejected'},{status:error instanceof ParentRequestError?error.status:400}));}
  transition=form.get('auth_transition');form.delete('auth_transition');
  const action=form.get('action')||'',next=safeReturnPath(form.get('next'));
  destination=next;
  if(!Object.hasOwn(fields,action)||[...form.keys()].some(key=>!fields[action].has(key)))return redirect('/login','error','invalid_request');
  const email=(form.get('email')||'').trim(),password=form.get('password')||'';
  const identifier=(form.get('identifier')??email).trim();
  if(action==='login'&&(form.has('identifier')&&form.has('email')||(!emailOK(identifier)&&!normalizePlayerUsername(identifier))))return redirect('/login','error','login_failed');
  if(['signup','recover'].includes(action)&&!emailOK(email))return redirect(action==='signup'?'/signup':'/forgot-password','error','invalid_request');
  if(['login','signup','reset-password'].includes(action)&&!passwordOK(password,action==='login'?8:12))return redirect((action==='reset-password'?'/parents/reset-password':action==='signup'?'/signup':'/login'),'error','invalid_password');
  if(action==='signup'&&form.get('consent')!=='on')return redirect('/signup','error','consent_required');
  if(action==='redeem'&&form.get('consent')!=='on')return redirect('/parents/invite','error','consent_required');
  const invite=action==='redeem'?normalizeInviteCode(form.get('invite_code')):null;
  if(action==='redeem'&&!invite)return redirect('/parents/invite','error','invalid_code');
  const username=action==='claim-username'?normalizePlayerUsername(form.get('username')):null;
  if(action==='claim-username'){
    if(!playerLoginConfigured())return redirect('/account','error','username_unavailable');
    if(!username||playerUsernameReserved(username))return redirect('/account','error','invalid_username');
    if(form.get('consent')!=='on')return redirect('/account','error','consent_required');
  }
  let finish=privateParentResponse<NextResponse>;
  let loginPending=false,clearAuthSessionCookies=()=>{};
  try{
    const context=await parentRequestContext(request),client=context.client;
    finish=context.finish;
    clearAuthSessionCookies=context.clearAuthSessionCookies;
    const go=(path:string,field?:'status'|'error',code?:string)=>context.finish(redirect(path,field,code));
    if(!client)return go('/parents/setup');
    if(action==='login'){
      const resolved=emailOK(identifier)?null:await lookupPlayerLogin(identifier,request);
      if(!emailOK(identifier)&&!resolved)return go('/login','error','login_failed');
      loginPending=true;
      const {data:login,error}=await client.auth.signInWithPassword({email:resolved?.email??identifier,password});
      const expected=resolved?.userId??login?.user?.id;
      const failed=async(code='login_failed')=>{
        try{await client.auth.signOut({scope:'local'});}catch{/* Local deletion below is authoritative. */}
        clearAuthSessionCookies();return go('/login','error',code);
      };
      if(error||!expected||!login.user||!login.session||login.user.id!==expected||login.session.user.id!==expected)return failed();
      // Bind this password result to a fresh verified identity for BOTH login
      // methods. An old cookie or an email reassignment must not substitute a
      // different user. No email, UUID or provider detail enters the redirect.
      const access=await getParentAccess(client);
      if(access.userId!==expected)return failed();
      if(access.status==='unverified')return failed(resolved?'login_failed':'email_unconfirmed');
      if(access.status==='unavailable')return failed();
      loginPending=false;
      return go(access.active?next:'/parents/invite');
    }
    if(action==='signup'){
      const {error}=await client.auth.signUp({email,password,options:{emailRedirectTo:new URL('/auth/confirm?flow=signup',config.siteUrl).href}});
      if(error)return go('/parents/check-email','status','check_email');
      // The default email redirects with a PKCE code. Only the server callback
      // may exchange it using the initiating browser's HttpOnly verifier cookie.
      return go('/parents/check-email','status','check_email');
    }
    if(action==='recover'){
      await client.auth.resetPasswordForEmail(email,{redirectTo:new URL('/auth/confirm?flow=recovery',config.siteUrl).href});
      return go('/parents/check-email','status','check_email');
    }
    if(action==='logout'){
      const {error}=await client.auth.signOut({scope:'local'});
      // Only auth cookies change; no localStorage, IndexedDB or child save edit.
      return error?go('/account','error','logout_failed'):go('/login','status','signed_out');
    }
    const access=await getParentAccess(client);
    if(access.status==='unavailable')return go('/account','error','unavailable');
    if(!access.userId)return go('/login','error','login_required');
    if(access.status==='unverified')return go('/login','error','email_unconfirmed');
    if(action==='reset-password'){
      const {error}=await client.auth.updateUser({password});
      return go('/account',error?'error':'status',error?'reset_failed':'password_updated');
    }
    if(action==='claim-username'){
      const {data,error}=await client.rpc('claim_player_username',{p_username:username,p_policy_version:PLAYER_USERNAME_POLICY_VERSION});
      const result=data&&typeof data==='object'&&!Array.isArray(data)?data as {ok?:unknown;reason?:unknown;username?:unknown}:null;
      if(!error&&result?.ok===true&&result.username===username)return go('/account','status','username_saved');
      const code=result?.reason==='rate_limited'?'rate_limited':result?.reason==='taken'?'username_taken':'username_unavailable';
      return go('/account','error',code);
    }
    const {data,error}=await client.rpc('redeem_parent_invite',{invite_code:invite,policy_version:PARENT_POLICY_VERSION,consent:true});
    const result=data&&typeof data==='object'&&!Array.isArray(data)?data as {ok?:unknown;reason?:unknown}:null;
    if(error||!result||typeof result.ok!=='boolean'||typeof result.reason!=='string'||!reasons.has(result.reason))return go('/parents/invite','error','unavailable');
    if(!result.ok||result.reason!=='ok')return go('/parents/invite','error',result.reason==='ok'?'unavailable':result.reason);
    const refreshed=await getParentAccess(client);
    return refreshed.active?go(next):go('/parents/invite','error','unavailable');
  }catch{if(loginPending)clearAuthSessionCookies();return finish(redirect('/login','error',loginPending?'login_failed':'unavailable'));}
}
