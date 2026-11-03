import 'server-only';
import {createServerClient,type CookieOptions} from '@supabase/ssr';
import type {SupabaseClient} from '@supabase/supabase-js';
import {cookies} from 'next/headers';
import {parentConfig} from './policy.mjs';

export type ParentCookieJar={
  getAll():{name:string;value:string}[];
  set(name:string,value:string,options:CookieOptions):void;
};
export type ParentAccessStatus='unconfigured'|'signed-out'|'unverified'|'inactive'|'replaced'|'active'|'unavailable';
export type ParentAccess={configured:boolean;userId:string|null;email?:string;active:boolean;status:ParentAccessStatus};
export type ParentEnvironment=Record<string,string|undefined>;

/** A fresh, server-only client. Tokens live only in host-only HttpOnly cookies. */
export async function createParentServerClient(jar?:ParentCookieJar,env:ParentEnvironment=process.env):Promise<SupabaseClient|null>{
  const config=parentConfig(env);
  if(!config.configured)return null;
  const readOnlyRender=!jar;
  const cookieJar=jar??await cookies();
  return createServerClient(config.supabaseUrl,config.publishableKey,{
    cookieOptions:{httpOnly:true,secure:config.secure,sameSite:'lax',path:'/'},
    cookies:{
      getAll:()=>cookieJar.getAll(),
      setAll(values){
        for(const {name,value,options} of values){
          const safeOptions={...options,domain:undefined,httpOnly:true,secure:config.secure,sameSite:'lax' as const,path:'/'};
          if(readOnlyRender){
            // Server Components cannot write cookies. The request Proxy handles
            // refresh, including forwarding the new cookie to this render.
            try{cookieJar.set(name,value,safeOptions);}catch{/* Read-only render. */}
          }else cookieJar.set(name,value,safeOptions);
        }
      },
    },
  });
}

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** No getSession authorization: every identity is verified by Supabase Auth. */
export async function getParentAccess(client?:SupabaseClient|null,env:ParentEnvironment=process.env):Promise<ParentAccess>{
  const configured=parentConfig(env).configured;
  const result=(status:ParentAccessStatus,userId:string|null=null,email?:string):ParentAccess=>({configured,userId,...(email?{email}:{}),active:status==='active',status});
  if(!configured)return result('unconfigured');
  let verified:{id:string;email?:string}|null=null;
  try{
    const supabase=client??await createParentServerClient(undefined,env);
    if(!supabase)return result('unavailable');
    const {data,error}=await supabase.auth.getUser();
    if(error){
      const absent=error.name==='AuthSessionMissingError'||['bad_jwt','session_not_found','refresh_token_not_found','refresh_token_already_used'].includes(error.code||'');
      return result(absent?'signed-out':'unavailable');
    }
    if(!data.user)return result('signed-out');
    const user=data.user;
    if(!uuid.test(user.id))return result('unavailable');
    const email=typeof user.email==='string'?user.email:undefined;
    verified={id:user.id,email};
    if(!email||!user.email_confirmed_at||user.is_anonymous)return result('unverified',user.id,email);
    const access=await supabase.from('parent_access').select('user_id,state').eq('user_id',user.id).eq('state','active').maybeSingle();
    if(access.error)return result('unavailable',user.id,email);
    if(access.data?.user_id!==user.id||access.data?.state!=='active')return result('inactive',user.id,email);
    const game=await supabase.rpc('current_game_session');
    if(game.error||typeof game.data!=='boolean')return result('unavailable');
    if(!game.data)return result('replaced');
    return result('active',user.id,email);
  }catch{return result('unavailable',verified?.id??null,verified?.email);}
}
