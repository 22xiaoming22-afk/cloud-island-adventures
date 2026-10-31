// One URL policy for the main application and the standalone island.
// No environment secrets, learner history or remote handoff service.
const DEFAULT_LOCATION={origin:'http://localhost:3000',hostname:'localhost',port:'3000',pathname:'/'};
export function gameUrls(where=globalThis.location,mode=globalThis.document?.documentElement?.dataset?.networkMode){
 const here=where||DEFAULT_LOCATION;
 const url=new URL(here.href||here.origin||DEFAULT_LOCATION.origin);
 const pathname=here.pathname||url.pathname;
 // Only the documented main entry owns the old localhost storage. Do not
 // silently move a 127.0.0.1:3000 user's slot into a different host's saves.
 const oldLocal=url.hostname==='localhost'&&url.port==='3000'||['localhost','127.0.0.1'].includes(url.hostname)&&url.port==='3002';
 const legacy=mode!=='same-origin'&&!/^\/island(?:\/|$)/.test(pathname)&&oldLocal&&url.protocol==='http:';
 const appOrigin=legacy?'http://localhost:3000':url.origin;
 const islandOrigin=legacy?'http://localhost:3002':url.origin;
 return {legacy,appOrigin,islandOrigin,islandBase:islandOrigin+(legacy?'/':'/island/')};
}
function localPath(value){
 if(typeof value!=='string'||/^(?:[a-z]+:|\/\/)/i.test(value)||value.includes('\\'))throw Error('Expected a site-local path');
 const path=value.replace(/^\//,'');
 if(path.split(/[/?#]/).some(part=>{try{return decodeURIComponent(part)==='..';}catch{return true;}}))throw Error('Invalid site path');
 return path;
}
export const appURL=(path='',where)=>gameUrls(where).appOrigin+'/'+localPath(path);
export const islandURL=(path='',where)=>gameUrls(where).islandBase+localPath(path);
export function isIslandOrigin(origin,where){const urls=gameUrls(where);return typeof origin==='string'&&(origin===urls.islandOrigin||urls.legacy&&origin==='http://127.0.0.1:3002');}
export function isAppOrigin(origin,where){return typeof origin==='string'&&origin===gameUrls(where).appOrigin;}

// Temporary, fail-closed boundary, not authentication or a consent mechanism.
// Public/production preview cannot create a paid voice session yet.
export function localVoiceAllowed({url,origin,networkPreview=false,production=false}){
 if(networkPreview||production)return false;
 try{const target=new URL(url);return ['localhost','127.0.0.1','[::1]'].includes(target.hostname)&&(!origin||origin===target.origin);}catch{return false;}
}

const MAX_LINKS=16,TTL=60000;
const validTicket=ticket=>typeof ticket==='string'&&/^[a-f0-9-]{36}$/.test(ticket);
function payloadCopy(kind,raw){
 if(!['room','rewards'].includes(kind)||!raw||typeof raw!=='object'||!['1','2','3','test'].includes(raw.slot))throw Error('Invalid browser link');
 if(kind==='room'&&(raw.format!=='cloudhaven-room-link'||raw.version!==1))throw Error('Invalid backpack link');
 if(kind==='rewards'&&(!Array.isArray(raw.receipts)||raw.receipts.length>100))throw Error('Invalid rewards link');
 const json=JSON.stringify(raw);
 if(json.length>(kind==='room'?500000:30000))throw Error('Browser link is too large');
 return JSON.parse(json);
}

// An injected transaction runner permits synthetic tests without reading a save.
// Every issue/consume operation is one read-write transaction, including expiry
// and single-use deletion. A lost browser database fails closed: no cloud fallback.
export function createTicketBroker(transaction,now=()=>Date.now(),uuid=()=>globalThis.crypto.randomUUID()){
 function run(operation){return transaction(rows=>{const time=now();for(const[id,row]of rows)if(row.expires<=time)rows.delete(id);return operation(rows,time);});}
 return {
  issue(kind,raw){const payload=payloadCopy(kind,raw);return run((rows,time)=>{if(rows.size>=MAX_LINKS)throw Error('Too many pending browser links');const ticket=uuid();if(!validTicket(ticket)||rows.has(ticket))throw Error('Invalid browser ticket');rows.set(ticket,{id:ticket,kind,payload,expires:time+TTL});return ticket;});},
  consume(kind,ticket){if(!['room','rewards'].includes(kind)||!validTicket(ticket))return Promise.reject(Error('Invalid browser ticket'));return run(rows=>{const row=rows.get(ticket);if(!row||row.kind!==kind)return null;rows.delete(ticket);return payloadCopy(kind,row.payload);});}
 };
}
function browserTransaction(operation){
 return new Promise((resolve,reject)=>{
  if(!globalThis.indexedDB){reject(Error('Browser storage is unavailable'));return;}
  const opening=globalThis.indexedDB.open('cloud-island-browser-links-v1',1);let abandoned=false;
  opening.onupgradeneeded=()=>opening.result.createObjectStore('tickets',{keyPath:'id'});
  opening.onerror=()=>reject(Error('Browser storage is unavailable'));
  opening.onblocked=()=>{abandoned=true;reject(Error('Close another connection window and try again'));};
  opening.onsuccess=()=>{
   const db=opening.result;
   if(abandoned){db.close();return;}
   try{
    const tx=db.transaction('tickets','readwrite'),store=tx.objectStore('tickets'),request=store.getAll();let result,failure;
    request.onsuccess=()=>{try{const rows=new Map(request.result.map(row=>[row.id,row]));result=operation(rows);store.clear();for(const row of rows.values())store.put(row);}catch(error){failure=error;tx.abort();}};
    tx.oncomplete=()=>{db.close();resolve(result);};
    tx.onabort=tx.onerror=()=>{db.close();reject(failure||Error('Could not complete the browser connection'));};
   }catch{db.close();reject(Error('Browser storage is unavailable'));}
  };
 });
}
const browserLinks=createTicketBroker(browserTransaction);
export const issueBrowserTicket=(kind,payload)=>browserLinks.issue(kind,payload);
export const consumeBrowserTicket=(kind,ticket)=>browserLinks.consume(kind,ticket);
