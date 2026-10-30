// Keep wearing the old complete outfit while a new combination is decoded.
// Newest choice wins; no half-loaded body, mid-swing swap or cross-slot commit.
export function createPreparedEquipment({getState,busy,makeDraft,prepare,commit,notice=()=>{}}){
 let sequence=0,pending=null,running=false;
 const signature=s=>JSON.stringify([s.weapon,s.loadout,s.rareGear?.armor,s.backpack?.slot]);
 function valid(p){return pending===p&&getState()===p.owner&&signature(p.owner)===p.base;}
 function flush(){const p=pending;if(!p?.ready||busy())return false;if(!valid(p)){pending=null;return false;}pending=null;commit(p.owner,p.draft,p.prepared);notice('ready');return true;}
 function start(p){
  if(running||!p||p.ready||!valid(p))return;running=true;
  void (async()=>prepare(p.draft,()=>!valid(p)))().then(result=>{if(!valid(p))return;if(!result.ready){pending=null;notice('failed');return;}p.prepared=result;p.ready=true;flush();}).catch(()=>{if(valid(p)){pending=null;notice('failed');}}).finally(()=>{running=false;if(pending!==p)start(pending);});
 }
 return{
  request(id){
   const owner=getState(),draft=makeDraft(owner,id);if(!draft)return false;
   const p={owner,draft,base:signature(owner),token:++sequence,ready:false};pending=p;notice('loading');
   start(p);
   return true;
  },flush,cancel(){sequence++;pending=null;},status(){return pending?pending.ready?'waiting':'loading':'idle';}
 };
}
