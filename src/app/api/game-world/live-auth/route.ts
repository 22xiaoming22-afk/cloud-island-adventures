import {timingSafeEqual} from 'node:crypto';
import {NextRequest,NextResponse} from 'next/server';
import {parentRequestContext,privateParentResponse} from '@/modules/ParentAccess/requests';
import {getParentAccess} from '@/modules/ParentAccess/server';
export const runtime='nodejs',dynamic='force-dynamic';
// Only the local gateway knows this ephemeral per-process bridge credential.
// It is never sent to a browser or supplied through a URL/query parameter.
export async function GET(req:NextRequest){
 const configured=process.env.SKYSPRIG_LIVE_BRIDGE_SECRET,supplied=req.headers.get('x-skysprig-live-bridge');
 const denied=()=>privateParentResponse(NextResponse.json({error:'access_required'},{status:403}));
 if(process.env.SKYSPRIG_WORLD_LIVE!=='1'||process.env.SKYSPRIG_SERVER_PROGRESS!=='1'||process.env.SKYSPRIG_SERVER_WORLD!=='1'||!configured||!supplied||! /^[a-f0-9]{64}$/.test(configured)||! /^[a-f0-9]{64}$/.test(supplied)||!timingSafeEqual(Buffer.from(supplied),Buffer.from(configured))||req.nextUrl.search)return denied();
 try{
  const ctx=await parentRequestContext(req),access=await getParentAccess(ctx.client);
  if(!ctx.client||!access.active||!access.userId)return denied();
  const {data,error}=await ctx.client.auth.getClaims();const claims=data?.claims;
  if(error||claims?.sub!==access.userId||typeof claims.session_id!=='string'||typeof claims.exp!=='number')return denied();
  return ctx.finish(NextResponse.json({accountId:access.userId,sessionId:claims.session_id,expiresAt:Math.floor(claims.exp*1000)}));
 }catch{return denied();}
}
