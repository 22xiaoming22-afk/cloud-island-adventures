import 'server-only';
import {NextRequest,NextResponse} from 'next/server';
import type {CookieOptions} from '@supabase/ssr';
import type {SupabaseClient} from '@supabase/supabase-js';
import {createParentServerClient,getParentAccess,type ParentEnvironment} from './server';
import {authRequired,parentConfig,safeReturnPath} from './policy.mjs';

export function privateParentResponse<T extends Response>(response:T):T{
  // @supabase/ssr 0.12 supplies these cache controls as setAll's second
  // argument. Apply them unconditionally, including all replacement redirects.
  response.headers.set('Cache-Control','private, no-cache, no-store, must-revalidate, max-age=0');
  response.headers.set('Pragma','no-cache');response.headers.set('Expires','Thu, 01 Jan 1970 00:00:00 GMT');
  response.headers.set('Referrer-Policy','no-referrer');
  response.headers.set('X-Content-Type-Options','nosniff');
  const vary=response.headers.get('Vary');
  if(!vary?.split(',').some(value=>value.trim().toLowerCase()==='cookie'))response.headers.set('Vary',vary?vary+', Cookie':'Cookie');
  return response;
}

/** Keep every refreshed/chunked cookie when replacing next() with a redirect. */
export async function parentRequestContext(request:NextRequest,env:ParentEnvironment=process.env){
  const config=parentConfig(env);
  const changed=new Map<string,{name:string;value:string;options:CookieOptions}>();
  const jar={
    getAll:()=>request.cookies.getAll(),
    set(name:string,value:string,options:CookieOptions){request.cookies.set(name,value);changed.set(name,{name,value,options});},
  };
  const client=await createParentServerClient(jar,env);
  const finish=<T extends NextResponse>(response:T):T=>{
    for(const {name,value,options} of changed.values())response.cookies.set(name,value,options);
    return privateParentResponse(response);
  };
  const clearAuthSessionCookies=()=>{
    if(!config.configured)return;
    const project=new URL(config.supabaseUrl).hostname.split('.')[0],prefix='sb-'+project+'-auth-token';
    const names=new Set([...request.cookies.getAll().map(cookie=>cookie.name),...changed.keys()]);
    for(const name of names)if(name===prefix||name.startsWith(prefix+'.')){
      const options:CookieOptions={path:'/',httpOnly:true,secure:config.secure,sameSite:'lax',maxAge:0,expires:new Date(0)};
      request.cookies.set(name,'');changed.set(name,{name,value:'',options});
    }
  };
  return {config,client,finish,clearAuthSessionCookies};
}

export class ParentRequestError extends Error{
  constructor(readonly status:number){super('Parent request rejected');}
}

/** Not an auth cookie: this opaque acknowledgement only schedules a fresh
 * same-origin session check after the browser has received the form response. */
export function markAuthCompletion(response:NextResponse,transition:string|null,secure:boolean){
 if(transition&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(transition))
  response.cookies.set('skysprig_auth_done',transition,{path:'/',sameSite:'strict',secure,httpOnly:false,maxAge:86400});
 return response;
}

/** Enforce the limit while streaming; Content-Length alone is not trusted. */
export async function readParentForm(request:Request,env:ParentEnvironment=process.env):Promise<URLSearchParams>{
  const config=parentConfig(env);
  if(request.method!=='POST')throw new ParentRequestError(405);
  if(!config.configured||request.headers.get('origin')!==new URL(config.siteUrl).origin)throw new ParentRequestError(403);
  if(request.headers.get('content-type')?.split(';',1)[0].trim().toLowerCase()!=='application/x-www-form-urlencoded')throw new ParentRequestError(415);
  const length=request.headers.get('content-length');
  if(length!==null&&(!/^\d+$/.test(length)||Number(length)>8192))throw new ParentRequestError(413);
  const chunks:Uint8Array[]=[];let size=0;
  const reader=request.body?.getReader();
  if(reader){
    try{while(true){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>8192){await reader.cancel().catch(()=>{});throw new ParentRequestError(413);}chunks.push(part.value);}}
    finally{reader.releaseLock();}
  }
  const bytes=new Uint8Array(size);let at=0;for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.byteLength;}
  let text:string;try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{throw new ParentRequestError(400);}
  const form=new URLSearchParams(text);
  for(const field of ['action','identifier','username','email','password','consent','next','invite_code','auth_transition'])if(form.getAll(field).length>1)throw new ParentRequestError(400);
  return form;
}

/** Only game document entrances are gated, never their static dependencies. */
export function protectedParentEntry(pathname:string):boolean{
  let path:string;try{path=decodeURIComponent(pathname);}catch{return true;}
  if(/^\/(?:play(?:\/sky-palace)?|room)\/?$/i.test(path))return true;
  if(/^\/(?:labs|island)(?:\/|$)/i.test(path))return !/\.(?:mjs|js|css|map|json|png|jpe?g|gif|webp|svg|ico|woff2?|ttf|otf|mp3|wav|ogg|m4a|webm|mp4|bin|glb)\/?$/i.test(path);
  return false;
}

/** A route-handler gate, independent from Proxy; static dependencies skip Auth. */
export async function authorizeParentDocument(request:NextRequest,env:ParentEnvironment=process.env,forceDocument=false):Promise<{response:NextResponse|null;finish:(response:Response)=>Response}>{
  const unchanged=(response:Response)=>response;
  if(!authRequired(env)||(!forceDocument&&!protectedParentEntry(request.nextUrl.pathname)))return {response:null,finish:unchanged};
  if(request.nextUrl.searchParams.getAll('slot').some(slot=>slot!=='1'))return {response:privateParentResponse(NextResponse.json({error:'account_save_only'},{status:400})),finish:unchanged};
  const config=parentConfig(env),returnTo=safeReturnPath(request.nextUrl.pathname+request.nextUrl.search);
  const destination=(path:string)=>new URL(path,config.configured?config.siteUrl:request.url);
  if(!config.configured)return {response:privateParentResponse(NextResponse.redirect(destination('/parents/setup'),303)),finish:privateParentResponse};
  let finish=(response:Response):Response=>privateParentResponse(response);
  try{
    const context=await parentRequestContext(request,env);
    finish=(response:Response)=>context.finish(new NextResponse(response.body,{status:response.status,statusText:response.statusText,headers:response.headers}));
    const access=await getParentAccess(context.client,env);
    if(access.active&&access.userId)return {response:null,finish};
    const target=destination(access.userId?'/parents/invite':'/login');
    target.searchParams.set('next',returnTo);
    if(access.status==='unavailable')target.searchParams.set('error','unavailable');
    return {response:context.finish(NextResponse.redirect(target,303)),finish};
  }catch{
    const target=destination('/login');target.searchParams.set('error','unavailable');target.searchParams.set('next',returnTo);
    return {response:finish(NextResponse.redirect(target,303)) as NextResponse,finish};
  }
}

/** Strip spoofed IDs on every request; forward an ID only after active access. */
export async function authorizeParentRequest(request:NextRequest,env:ParentEnvironment=process.env):Promise<{response:NextResponse;userId?:string;verifiedClient?:SupabaseClient}>{
  const cleanHeaders=()=>{const headers=new Headers(request.headers);headers.delete('x-cloud-parent-id');return headers;};
  const next=(userId?:string)=>{const headers=cleanHeaders();if(userId)headers.set('x-cloud-parent-id',userId);return NextResponse.next({request:{headers}});};
  const gameEntry=protectedParentEntry(request.nextUrl.pathname);
  const retiredAccountPage=/^\/parents\/game-(?:login|signup|recover)\/?$/i.test(request.nextUrl.pathname);
  const shortAccountPage=/^\/(?:login|signup|forgot-password|account)\/?$/i.test(request.nextUrl.pathname);
  const parentPage=shortAccountPage||(!retiredAccountPage&&/^\/parents(?:\/|$)/i.test(request.nextUrl.pathname)&&!/^\/parents\/(?:actions|game-actions|session)(?:\/|$)/i.test(request.nextUrl.pathname)&&!/\.[^/]+\/?$/.test(request.nextUrl.pathname));
  const config=parentConfig(env);
  // Keep login/PKCE on the configured origin without relaxing CSRF or cookie
  // scope. A public landing page must not accidentally start an old-host login.
  const publicPage=request.nextUrl.pathname==='/'||parentPage||retiredAccountPage;
  // Next's normalized URL may contain its internal listener hostname/port.
  // Compare the presented HTTP Host; this chooses a redirect, never identity.
  const presentedHost=(request.headers.get('host')||request.nextUrl.host).toLowerCase();
  if(authRequired(env)&&publicPage&&config.configured&&['GET','HEAD'].includes(request.method)&&presentedHost!==new URL(config.siteUrl).host){
    return {response:privateParentResponse(NextResponse.redirect(new URL(request.nextUrl.pathname+request.nextUrl.search,config.siteUrl),303))};
  }
  if(!authRequired(env)||(!gameEntry&&!parentPage))return {response:next()};
  if(gameEntry&&request.nextUrl.searchParams.getAll('slot').some(slot=>slot!=='1'))return {response:privateParentResponse(NextResponse.json({error:'account_save_only'},{status:400}))};
  const returnTo=safeReturnPath(request.nextUrl.pathname+request.nextUrl.search);
  const destination=(path:string)=>new URL(path,config.configured?config.siteUrl:request.url);
  if(!config.configured)return {response:privateParentResponse(parentPage?next():NextResponse.redirect(destination('/parents/setup'),303))};
  let finish=privateParentResponse<NextResponse>;
  try{
    const context=await parentRequestContext(request,env);
    finish=context.finish;
    const access=await getParentAccess(context.client,env);
    if(gameEntry&&context.client&&access.active&&access.userId)return {response:context.finish(next(access.userId)),userId:access.userId,verifiedClient:context.client};
    if(parentPage)return {response:context.finish(next())};
    const target=destination(access.userId?'/parents/invite':'/login');
    target.searchParams.set('next',returnTo);
    if(access.status==='unavailable')target.searchParams.set('error','unavailable');
    return {response:context.finish(NextResponse.redirect(target,303))};
  }catch{
    if(parentPage)return {response:finish(next())};
    const target=destination('/login');target.searchParams.set('error','unavailable');target.searchParams.set('next',returnTo);
    return {response:finish(NextResponse.redirect(target,303))};
  }
}
