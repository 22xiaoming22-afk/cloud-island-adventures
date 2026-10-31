import {gameUrls,islandURL} from './siteRuntime.mjs';
// Keep the island and My Room same-site so embedded storage is not partitioned.
// Transfer only the island save, with a one-use local ticket; retain the old copy.
import {SAVE_KEY,BACKUP_KEY,decodeSave} from '../persistence.mjs';
export async function prepareLocalOrigin(){
 if(!gameUrls().legacy)return true;
 if(new URLSearchParams(location.search).has('tour'))return true;
 const params=new URLSearchParams(location.hash.slice(1)),ticket=params.get('island-ticket');
 if(location.hostname==='127.0.0.1'){
  try{
   const raw=localStorage.getItem(SAVE_KEY);if(raw)decodeSave(raw);
   const response=await fetch('/island-link',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({save:raw}),signal:AbortSignal.timeout(8000)});
   if(!response.ok)throw Error('transfer');const result=await response.json();
   params.set('island-ticket',result.ticket);location.replace(islandURL('/'+location.search+'#'+params));return false;
  }catch{return true;}
 }
 if(ticket){
  try{
   const response=await fetch('/island-link/'+ticket,{signal:AbortSignal.timeout(8000)});if(!response.ok)throw Error('expired');const data=await response.json();
   if(data.save){decodeSave(data.save);const old=localStorage.getItem(SAVE_KEY);if(old){decodeSave(old);if(Date.parse(JSON.parse(old).savedAt)>Date.parse(JSON.parse(data.save).savedAt))data.save=null;else localStorage.setItem(BACKUP_KEY,old);}if(data.save)localStorage.setItem(SAVE_KEY,data.save);}
   params.delete('island-ticket');history.replaceState(null,'',location.pathname+location.search+(params.size?'#'+params:''));
  }catch{document.body.textContent='Your old island is safe. Return to 127.0.0.1:3002 and try the connection again.';return false;}
 }
 return true;
}
