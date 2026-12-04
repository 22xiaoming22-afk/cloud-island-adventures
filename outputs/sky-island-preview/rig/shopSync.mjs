import {appURL,gameUrls,isAppOrigin} from './siteRuntime.mjs';
export const SHOP_ORIGIN=gameUrls().appOrigin;
let active=null;
export const shopSyncStatus=()=>active?.status||'Connect My Room once to sync gear and coins.';
export const requestShopSync=()=>active?.request();
export const requestSpeakingLevel=level=>active?.setLevel?active.setLevel(level):Promise.reject(Error('Connect My Room first'));
export function pendingReceipts(s,now=new Date()){
 const earliest=new Date(now.getTime()-7*86400000).toISOString().slice(0,10),today=now.toISOString().slice(0,10),done=new Set(s.earnings?.synced||[]);
 return (s.earnings?.receipts||[]).filter(r=>r.slot===s.backpack?.slot&&r.date>=earliest&&r.date<=today&&!done.has(r.id));
}
export function isSyncMessage(event,source,nonce,slot){return !!source&&!!nonce&&event.source===source&&isAppOrigin(event.origin)&&event.data?.type==='cloudhaven-sync'&&event.data.nonce===nonce&&event.data.slot===slot;}
export function acknowledgeReceipts(s,ids,sent){
 if(!s.earnings||!Array.isArray(ids))return;const allowed=new Set(sent.map(r=>r.id)),existing=s.earnings.synced||[];
 s.earnings.synced=[...new Set([...existing,...ids.filter(id=>typeof id==='string'&&allowed.has(id))])].filter(id=>s.earnings.receipts.some(r=>r.id===id)).slice(-100);
}
export function mountShopSync(getState,apply,save,setStatus){
 let frame=null,slot=null,nonce=null,ready=false,pending=null,next=0,failures=0,lastReply=0;
 let levelPending=null;
 const runtime={status:'Connect My Room once to sync gear and coins.',request:()=>{next=0;tick();},setLevel:level=>new Promise((resolve,reject)=>{if(!ready||!frame||(!Number.isInteger(level)&&level!==2.5)||level<1||level>10||levelPending){reject(Error('Connect My Room first'));return;}const id=crypto.randomUUID(),owner=slot;levelPending={id,owner,resolve,reject,timer:setTimeout(()=>{if(levelPending?.id===id){levelPending=null;reject(Error('Setting timed out'));}},8000)};send({type:'cloudhaven-speaking-level',level,requestId:id});})};active=runtime;
 const status=text=>{runtime.status=text;setStatus(text);};
 function send(data){frame?.contentWindow?.postMessage({nonce,slot,...data},SHOP_ORIGIN);}
 function connect(newSlot){if(levelPending){clearTimeout(levelPending.timer);levelPending.reject(Error('Connection changed'));levelPending=null;}frame?.remove();slot=newSlot;nonce=crypto.randomUUID();ready=false;pending=null;lastReply=Date.now();frame=document.createElement('iframe');frame.hidden=true;frame.title='Local My Room connection';frame.setAttribute('aria-hidden','true');frame.src=appURL('/labs/cloudhaven-sync#'+new URLSearchParams({slot,nonce}));document.body.append(frame);status('Connecting to My Room…');}
 function tick(){
  const s=getState();if(new URLSearchParams(location.search).has('tour')){status('Unsaved preview · Shop and wallet sync are off.');return;}
  if(!s.backpack){frame?.remove();frame=null;slot=null;ready=false;pending=null;return;}
  if(slot!==s.backpack.slot){failures=0;next=0;connect(s.backpack.slot);}
  const now=Date.now();if(now<next)return;next=now+5000;
  if(now-lastReply>20000){connect(slot);status('Reconnecting to My Room. Your coins stay safe.');return;}
  if(pending&&now-pending.time<10000)return;
  if(pending){pending=null;failures++;next=now+Math.min(60000,5000*2**failures);status('Coins kept safe. Retrying the connection…');return;}
  const armor=s.rareGear?.armor==='waterfall-jade-armor'&&s.rareGear?.owned?.includes('waterfall-jade-armor')?'waterfall-jade-armor':null;
  send({type:'cloudhaven-refresh',armor,initialSpeakingLevel:s.speakingLevel});
  const receipts=pendingReceipts(s);if(ready&&receipts.length&&save()){
   pending={id:crypto.randomUUID(),receipts,time:now};send({type:'cloudhaven-claim',requestId:pending.id,receipts});status('Saving adventure coins to My Room…');
  }
 }
 const onMessage=event=>{
  if(!isSyncMessage(event,frame?.contentWindow,nonce,slot))return;
  lastReply=Date.now();
  const message=event.data;
  if(message.status==='level-saved'||message.status==='level-error'){
   if(!levelPending||levelPending.id!==message.requestId||levelPending.owner!==slot)return;
   const pendingLevel=levelPending;levelPending=null;clearTimeout(pendingLevel.timer);
   try{if(message.status==='level-error'||message.payload?.slot!==slot||!apply(message.payload,true))throw Error('Setting not saved');pendingLevel.resolve(message.payload.speakingLevel);}catch(error){pendingLevel.reject(error);}return;
  }
  if(message.status==='connect'||message.status==='unavailable'){ready=false;pending=null;status(message.status==='connect'?'Connect this slot once using Connect My Room.':'Background storage is unavailable. Use Connect My Room to refresh; unclaimed coins stay safe.');return;}
  if(message.status==='retry'){if(pending?.id===message.requestId){pending=null;failures++;next=Date.now()+Math.min(60000,5000*2**failures);status('Coins kept safe. We will try again.');}return;}
  if(message.status!=='ready'&&message.status!=='claimed')return;
  if(message.status==='claimed'&&pending?.id!==message.requestId)return;
  try{
   if(message.payload?.slot!==slot)throw Error('Wrong slot');
   if(!apply(message.payload,true))throw Error('Invalid backpack');
   if(message.status==='claimed')acknowledgeReceipts(getState(),message.receiptIds,pending.receipts);
   if(message.status==='claimed'){save();pending=null;failures=0;}
   ready=true;status(pending?'Saving adventure coins to My Room…':'My Room connected · Gear and coins sync automatically.');
  }catch{ready=false;status('Could not sync. Your saved gear and coins are safe.');}
 };
 const onVisibility=()=>{if(!document.hidden)runtime.request();};
 window.addEventListener('message',onMessage);
 window.addEventListener('focus',runtime.request);document.addEventListener('visibilitychange',onVisibility);
 const timer=setInterval(tick,2000);tick();return()=>{clearInterval(timer);frame?.remove();window.removeEventListener('message',onMessage);window.removeEventListener('focus',runtime.request);document.removeEventListener('visibilitychange',onVisibility);if(active===runtime)active=null;};
}
