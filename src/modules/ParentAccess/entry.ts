import 'server-only';
import {redirect} from 'next/navigation';
import {authRequired,parentConfig,safeReturnPath} from './policy.mjs';
import {getParentAccess,type ParentEnvironment} from './server';

/** Server Components verify Auth and membership; Proxy/request IDs never authorize. */
export async function requireParentGameAccess(returnTo='/play',env:ParentEnvironment=process.env):Promise<string|null>{
  if(!authRequired(env))return null;
  if(!parentConfig(env).configured)redirect('/parents/setup');
  const access=await getParentAccess(undefined,env);
  if(access.active&&access.userId)return access.userId;
  const query=new URLSearchParams({next:safeReturnPath(returnTo)});
  if(access.status==='unavailable')query.set('error','unavailable');
  redirect((access.userId?'/parents/game-access':'/login')+'?'+query.toString());
}
