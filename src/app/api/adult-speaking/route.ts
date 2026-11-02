import {NextRequest,NextResponse} from 'next/server';
import {parentRequestContext,privateParentResponse} from '@/modules/ParentAccess/requests';
import {getParentAccess} from '@/modules/ParentAccess/server';
import {turns,maxBytes,limitedBody,audible} from '@/modules/AdultTrial/trial.mjs';
import {judge} from '@/modules/AdultTrial/judge.mjs';
import {REALTIME_MODEL} from '@/modules/Speaking/usageMeter';

export const runtime='nodejs';
export async function POST(req:NextRequest){
 const json=(body:object,status:number)=>privateParentResponse(NextResponse.json(body,{status}));
 try{
  const {config,client,finish}=await parentRequestContext(req);
  if(!client||!config.configured||req.headers.get('origin')!==new URL(config.siteUrl).origin)return json({error:'denied'},403);
  const reply=(body:object,status=200)=>finish(NextResponse.json(body,{status}));
  if(!(await getParentAccess(client)).active)return reply({error:'denied'},403);
  const key=process.env.OPENAI_API_KEY;
  if(!key)return reply({error:'not_ready'},503);
  const ticket=req.headers.get('x-trial-ticket')??'';
  if(!/^[A-Za-z0-9_-]{32}$/.test(ticket))return reply({error:'denied'},403);
  const action=req.headers.get('x-trial-action');
  const rpc=async(op:string,attempt:string|null=null,turn_no:number|null=null)=>{
   const r=await client.rpc('adult_speaking_trial',{op,ticket,attempt,turn_no});
   if(r.error||!r.data)throw Error('unavailable');
   return r.data as {state:string;used?:number;endsAt?:string;turn?:number};
  };
  if(action==='start'||action==='stop'){
   try{await limitedBody(req,0);}catch{return reply({error:'invalid'},400);}
   const r=await rpc(action);
   return r.state===(action==='start'?'active':'closed')?reply(r):reply({error:'denied'},403);
  }
  if(action!=='answer'||req.headers.get('content-type')!=='application/octet-stream')return reply({error:'invalid'},400);
  const id=req.headers.get('x-trial-attempt')??'',turnStr=req.headers.get('x-trial-turn')??'';
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)||!/^[012]$/.test(turnStr))return reply({error:'invalid'},400);
  // Reject before processing audio. No logging, SDK retries or storage.
  const before=await rpc('check');if(before.state!=='active')return reply({error:'denied'},403);
  let pcm:Buffer;try{pcm=await limitedBody(req,maxBytes);}catch{return reply({error:'invalid_audio'},413);}
  if(!audible(pcm))return reply({error:'no_audio'},422);
  if(req.signal.aborted)return reply({error:'cancelled'},400);
  const turn=Number(turnStr),reserved=await rpc('reserve',id,turn);
  if(reserved.state!=='reserved'||reserved.turn!==turn||!reserved.endsAt)return reply({error:'unavailable_attempt'},409);
  const budgetMs=Date.parse(reserved.endsAt)-Date.now();
  try{
   const correct=await judge({key,model:REALTIME_MODEL,question:turns[turn],pcm,signal:req.signal,budgetMs});
   return reply({correct,used:reserved.used});
  }catch{return reply({error:'evaluation_failed',used:reserved.used},502);}
 }catch{return json({error:'unavailable'},503);}
}
