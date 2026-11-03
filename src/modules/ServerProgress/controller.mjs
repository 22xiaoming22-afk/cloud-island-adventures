/** A session owns one slot. Background/auth changes disable input before another read. */
export function createOnlineController({makeClient,watchSession,guard,onState}){
 let live=true,authorized=false,working=false,recheck=false,ready=false,snapshot=null,client,readEpoch=0;
 const assert=()=>{if(!live||!authorized)throw Object.assign(Error('session_blocked'),{code:'session_blocked'});guard();};
 const publish=(status,code='')=>{if(live)onState({status,code,snapshot,readEpoch});};
 client=makeClient({guard:assert,onState:next=>{assert();snapshot=next;}});
 async function run(work,command=false){
  assert();if(working)throw Object.assign(Error('busy'),{code:'busy'});
  if(command&&!ready)throw Object.assign(Error('not_ready'),{code:'not_ready'});
  working=true;ready=false;publish(command?'saving':'loading');
  try{const reply=await work();assert();if(!command)readEpoch++;ready=true;publish('ready');return reply;}
  catch(error){if(live&&authorized)publish('error',error?.code||'unavailable');throw error;}
  finally{working=false;if(recheck&&live&&authorized){recheck=false;void refresh().catch(()=>{});}}
 }
 const refresh=()=>run(()=>client.load());
 const watch=watchSession(status=>{
  if(!live)return;
  authorized=status==='allowed';
  if(!authorized){ready=false;publish('session',status);return;}
  if(working)recheck=true;else void refresh().catch(()=>{});
 });
 return{refresh,submit:command=>run(()=>client.submit(command),true),destroy(){if(!live)return;live=false;authorized=false;ready=false;watch.destroy();client.close();}};
}
