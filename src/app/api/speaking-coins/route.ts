import {NextRequest,NextResponse} from 'next/server';
import {createHmac,timingSafeEqual} from 'node:crypto';
import {parentRequestContext,privateParentResponse} from '@/modules/ParentAccess/requests';
import {getCoinSpeaker,readOwnCoinWallet,speakingCoinPilotId} from '@/modules/Operations/speakingCoins';
import {coinMission} from '@/modules/Speaking/coinMissionCatalog';
import {coinBackend} from '@/modules/Speaking/coinDatabase';
import {audible,limitedBody,maxBytes} from '@/modules/AdultTrial/trial.mjs';
import {judge} from '@/modules/AdultTrial/judge.mjs';
import {REALTIME_MODEL} from '@/modules/Speaking/usageMeter';

export const runtime='nodejs';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const response=(body:object,status:number)=>privateParentResponse(NextResponse.json(body,{status}));
const cookie='skysprig_coin_consent_v1', lifetime=180*24*60*60;
function signConsent(actor:string,expires:number){
 const secret=process.env.SKYSPRIG_SPEAKING_COIN_DATABASE_URL?.trim();
 return secret?createHmac('sha256',secret).update('speaking-coin-consent-v1:'+actor+':'+expires).digest('hex'):null;
}
function hasConsent(request:NextRequest,actor:string){
 const match=/^(\d{10})\.([a-f0-9]{64})$/.exec(request.cookies.get(cookie)?.value??'');
 if(!match||Number(match[1])<=Math.floor(Date.now()/1000))return false;
 const signature=signConsent(actor,Number(match[1]));
 return !!signature&&timingSafeEqual(Buffer.from(signature,'hex'),Buffer.from(match[2],'hex'));
}
function voiceDatabase(){
 const key=process.env.OPENAI_API_KEY?.trim();
 if(process.env.SKYSPRIG_SPEAKING_COIN_VOICE_ENABLED!=='1'||!key)return null;
 const db=coinBackend();
 return db?{db,key}:null;
}

async function context(request:NextRequest){
 if(!speakingCoinPilotId())return null;
 const access=await parentRequestContext(request);
 const {client,config}=access;
 if(!client||!config.configured)return null;
 if(request.method==='POST'&&request.headers.get('origin')!==new URL(config.siteUrl).origin)return null;
 const actor=await getCoinSpeaker(client);
 if(!actor)return null;
 return {...access,actor,client};
}
export async function GET(request:NextRequest){
 try{
  const access=await context(request);
  if(!access)return response({error:'not_found'},404);
  if(request.nextUrl.searchParams.get('view')==='balance'){
   const balance=await readOwnCoinWallet(access.client);
   return access.finish(balance===null?NextResponse.json({error:'unavailable'},{status:503}):NextResponse.json({balance}));
  }
  const mission=coinMission(request.nextUrl.searchParams.get('mission')??'');
  if(!mission)return response({error:'invalid_mission'},400);
  const {data,error}=await access.client.rpc('speaking_coin_status',{p_mission:mission.id});
  if(error||!data)return response({error:'unavailable'},503);
  const voice=voiceDatabase();
  return access.finish(NextResponse.json({...data,consented:hasConsent(request,access.actor.id),ready:voice?await voice.db.ready():false}));
 }catch{return response({error:'unavailable'},503);}
}
export async function POST(request:NextRequest){
 try{
  const access=await context(request);
  if(!access)return response({error:'not_found'},404);
  const reply=(body:object,status=200)=>access.finish(NextResponse.json(body,{status}));
  const voice=voiceDatabase();
  if(!voice)return reply({error:'unavailable'},503);
  const {key,db}=voice;
  const mission=coinMission(request.headers.get('x-coin-mission')??'');
  const id=request.headers.get('x-coin-request')??'';
  if(!mission||!uuid.test(id)||request.signal.aborted)return reply({error:'invalid_request'},400);
  const action=request.headers.get('x-coin-action');
  if(action==='consent'){
   if(request.headers.get('x-coin-consent')!=='speech-judging-v1')return reply({error:'invalid_request'},400);
   try{await limitedBody(request,0);}catch{return reply({error:'invalid_request'},400);}
   const {data,error}=await access.client.rpc('speaking_coin_status',{p_mission:mission.id});
   const expires=Math.floor(Date.now()/1000)+lifetime;
   const signature=signConsent(access.actor.id,expires);
   if(error||!data||!signature||!await db.ready())return reply({error:'unavailable'},503);
   if(request.signal.aborted)return reply({error:'cancelled'},400);
   const consent=reply({consented:true});
   consent.cookies.set(cookie,expires+'.'+signature,{httpOnly:true,sameSite:'strict',secure:access.config.secure,path:'/api/speaking-coins',maxAge:lifetime});
   return consent;
  }
  if(!hasConsent(request,access.actor.id))return reply({error:'consent_required'},403);
  if(action==='start'){
   const seen=request.headers.get('x-coin-last-completed');
   if(seen!==null&&!uuid.test(seen))return reply({error:'invalid_request'},400);
   try{await limitedBody(request,0);}catch{return reply({error:'invalid_request'},400);}
   if(request.signal.aborted)return reply({error:'cancelled'},400);
   if(!await db.ready())return reply({error:'unavailable'},503);
   if(request.signal.aborted)return reply({error:'cancelled'},400);
   const run=await db.start(access.actor.id,mission.id,mission.turns.length,id,seen);
   return run?reply(run):reply({error:'unavailable'},503);
  }
  if(action!=='answer'||request.headers.get('content-type')!=='application/octet-stream')return reply({error:'invalid_request'},400);
  const run=request.headers.get('x-coin-run')??'',rawTurn=request.headers.get('x-coin-turn')??'';
  const turn=Number(rawTurn),question=mission.turns[turn];
  if(!uuid.test(run)||!/^(?:[0-9]|1[0-9])$/.test(rawTurn)||!question)return reply({error:'invalid_turn'},400);
  let pcm:Buffer;
  try{pcm=await limitedBody(request,maxBytes);}catch{return reply({error:'invalid_audio'},413);}
  if(!audible(pcm)||request.signal.aborted)return reply({error:'no_audio'},422);
  const reserved=await db.reserve(access.actor.id,mission.id,run,turn,id);
  if(!reserved)return reply({error:'unavailable'},503);
  if(reserved.state==='limited')return reply({error:'limited'},429);
  if(reserved.state==='busy'||reserved.state==='changed')return reply({error:reserved.state},409);
  if(reserved.state!=='reserved')return reply(reserved); // previously committed receipt
  let accepted:boolean|null=null;
  try{accepted=await judge({key,model:REALTIME_MODEL,question,pcm,signal:request.signal,budgetMs:17000});}catch{/* Keep this turn open. */}
  const result=await db.finish(access.actor.id,id,accepted);
  return result&&result.state!=='unavailable'?reply(result):reply({error:'unavailable'},503);
 }catch{return response({error:'unavailable'},503);}
}
