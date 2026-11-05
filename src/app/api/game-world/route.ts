import {NextRequest,NextResponse} from 'next/server';
import {parentRequestContext,privateParentResponse} from '@/modules/ParentAccess/requests';
import {getParentAccess} from '@/modules/ParentAccess/server';
import {readCloudRequest,CloudRequestError} from '@/modules/CloudSave/request';
import {serverProgressEnabled} from '@/modules/ServerProgress/policy';
import {worldIO} from '@/modules/ServerProgress/world-worker.mjs';
import {executeWorld} from '@/modules/ServerProgress/world-service.mjs';
export const runtime='nodejs',dynamic='force-dynamic';
const uuid=/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;
async function handle(req:NextRequest,write:boolean){
 let finish=privateParentResponse<NextResponse>;
 const send=(data:unknown,status=200)=>finish(NextResponse.json(data,{status}));
 try{
  if(!serverProgressEnabled()||process.env.SKYSPRIG_SERVER_WORLD!=='1')return send({error:'not_enabled'},404);
  const ctx=await parentRequestContext(req);finish=ctx.finish;
  const access=await getParentAccess(ctx.client);
  if(!ctx.client||!access.active||!access.userId)return send({error:'access_required'},403);
  const {data,error}=await ctx.client.auth.getClaims();
  const claims=data?.claims,sid=claims?.session_id;
  if(error||claims?.sub!==access.userId||typeof sid!=='string'||!uuid.test(sid))return send({error:'access_required'},403);
  if(req.nextUrl.search)return send({error:'invalid_command'},400);
  const io=worldIO(access.userId,sid);
  const live=process.env.SKYSPRIG_WORLD_LIVE==='1'&&!!process.env.SKYSPRIG_LIVE_BRIDGE_SECRET;
  if(!write){
   const row=await io.load();if(row.error)return send({error:row.error},row.error==='access_required'?403:409);
   // Never return the unreviewed source backup or authentication/rollout metadata.
   const snapshot=row.snapshot?{...row.snapshot}:null;
   if(snapshot)delete snapshot.buildHistory; // undo data stays with the authoritative worker
   return send({accountId:access.userId,revision:row.revision,snapshot,...(live?{transport:'websocket-v1'}:{})});
  }
  const body=await readCloudRequest(req,1024);
  if(body.accountId!==access.userId)return send({error:'account_changed'},409);
  if(Object.keys(body).length!==4||typeof body.requestId!=='string'||!uuid.test(body.requestId)||typeof body.revision!=='number'||!Number.isSafeInteger(body.revision)||body.revision<0||!body.command||typeof body.command!=='object'||Array.isArray(body.command))return send({error:'invalid_command'},400);
  // Old tabs must reload, not race HTTP writes against a live actor. Only the
  // existing first-world initialization remains on the durable HTTP path.
  if(live&&(body.command as Record<string,unknown>).kind!=='enter_world')return send({error:'live_required'},409);
  const result=await executeWorld(io,{requestId:body.requestId,revision:body.revision,command:body.command},{delta:req.headers.get('X-Skysprig-World-Delta')==='1'});
  if(result.error)return send({error:result.error},result.error==='access_required'?403:result.error==='rate_limited'?429:['conflict','request_reused'].includes(result.error)?409:422);
  return send({accountId:access.userId,...result});
 }catch(e){return send({error:'unavailable'},e instanceof CloudRequestError?e.status:503);}
}
export const GET=(r:NextRequest)=>handle(r,false);
export const POST=(r:NextRequest)=>handle(r,true);
