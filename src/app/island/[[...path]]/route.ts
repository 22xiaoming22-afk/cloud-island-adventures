import {proxyIslandRequest} from '@/modules/Network/islandProxy.mjs';
import {NextRequest} from 'next/server';
import {authorizeParentDocument,protectedParentEntry} from '@/modules/ParentAccess/requests';
import {authRequired} from '@/modules/ParentAccess/policy.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
type Context={params:Promise<{path?:string[]}>};
async function proxy(request:Request,context:Context){
 const routeRequest=new NextRequest(request);
 let gate=await authorizeParentDocument(routeRequest);
 if(gate.response)return gate.response;
 const {path=[]}=await context.params,response=await proxyIslandRequest(request,path);
 const htmlDocument=response.headers.get('Content-Type')?.includes('text/html');
 // Guard an unexpected HTML fallback too, without adding Auth requests to
 // ordinary JS, image, font or audio responses.
 if(authRequired(process.env)&&htmlDocument&&!protectedParentEntry(routeRequest.nextUrl.pathname)){
  gate=await authorizeParentDocument(routeRequest,process.env,true);
  if(gate.response)return gate.response;
 }
 if(authRequired(process.env)&&request.method!=='HEAD'&&response.status===200&&htmlDocument){
  // Independently check the real server session even if Proxy is bypassed.
  // The island then checks the local device owner BEFORE reading any save.
  let html=(await response.text()).replace(/<html\b/i,'<html data-parent-access="required"');
  if(process.env.SKYSPRIG_OPERATOR_ENABLED==='1'&&process.env.SKYSPRIG_OPERATIONS_INSIGHTS_ENABLED==='1'){
   html=html.replace('<html ','<html data-ops-insights="true" ');
  }
  const entry=path.length===0||path.length===1&&path[0]==='index.html';
  const search=[...routeRequest.nextUrl.searchParams];
  const normalSlot=search.length===0||search.length===1&&search[0][0]==='slot'&&search[0][1]==='1';
  if(entry&&normalSlot)html=html.replace('<html ','<html data-playtime="true" ');
  if(entry&&normalSlot&&
     process.env.SKYSPRIG_OPERATOR_ENABLED==='1'&&process.env.SKYSPRIG_ACTIVITY_ENABLED==='1'){
   html=html.replace('<html ','<html data-ops-activity="true" ');
  }
  if(process.env.NODE_ENV==='production'&&html.includes('src="./rig/gameBootstrap.mjs"')){
   html=html.replace('<head>','<head><link rel="preload" as="script" href="/island-client/engine.js">').replace('src="./rig/gameBootstrap.mjs"','src="/island-client/loader.js"');
  }
  const headers=new Headers(response.headers);headers.delete('content-length');
  return gate.finish(new Response(html,{status:response.status,headers}));
 }
 return gate.finish(response);
}
export const GET=proxy;
export const HEAD=proxy;
