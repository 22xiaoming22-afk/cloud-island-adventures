import {NextRequest,NextResponse} from 'next/server';
import {parentRequestContext,privateParentResponse} from '@/modules/ParentAccess/requests';
import {parentConfig} from '@/modules/ParentAccess/policy.mjs';
import {playerLoginConfigured} from '@/modules/ParentAccess/player-login';

export const runtime='nodejs';
export const dynamic='force-dynamic';
// Next's automatic HEAD delegates to GET. Do not let a link checker consume
// a one-use email token merely by inspecting the confirmation URL's headers.
export function HEAD(){return privateParentResponse(new NextResponse(null,{status:200}));}
export async function GET(request:NextRequest){
  const config=parentConfig(process.env);
  const redirect=(path:string)=>privateParentResponse(NextResponse.redirect(new URL(path,config.configured?config.siteUrl:request.url),303));
  if(!config.configured)return redirect('/parents/setup');
  const query=request.nextUrl.searchParams,code=query.get('code'),flow=query.get('flow');
  if(query.getAll('code').length!==1||query.getAll('flow').length!==1||Array.from(query.keys()).some(key=>key!=='code'&&key!=='flow')||!code||code.length>512||/[\s\u0000-\u001f\u007f]/.test(code)||(flow!=='signup'&&flow!=='recovery'))return redirect('/login?error=confirmation_failed');
  let finish=privateParentResponse<NextResponse>;
  try{
    const context=await parentRequestContext(request);
    finish=context.finish;
    if(!context.client)return context.finish(redirect('/parents/setup'));
    const {data,error}=await context.client.auth.exchangeCodeForSession(code);
    // A pre-existing login is not a fallback for a missing/expired PKCE
    // verifier. A successful code exchange must supply its own valid session.
    const failed=error||!data.session||!data.user;
    return context.finish(redirect(failed?'/login?error=confirmation_failed':flow==='recovery'?'/parents/reset-password':playerLoginConfigured()?'/account':'/parents/invite'));
  }catch{return finish(redirect('/login?error=confirmation_failed'));}
}
