// A connection failure is actionable, not a permanent cloud-status dashboard.
// Saving stays enabled; retry uses the original idempotent command journal.
export function mountConnectionNotice({document:doc=document,retry}){
 const notice=doc.createElement('aside');notice.className='world-connection-notice';notice.hidden=true;
 notice.setAttribute('aria-label','Connection');
 const text=doc.createElement('p'),button=doc.createElement('button');
 text.setAttribute('role','status');button.type='button';button.textContent='Reconnect';
 notice.append(text,button);doc.body.append(notice);
 let busy=false,disposed=false;
 button.onclick=async()=>{if(busy||disposed)return;busy=true;button.disabled=true;
  try{if(await retry()!==false&&!disposed)notice.hidden=true;}
  catch{if(!disposed)text.textContent='Still offline. Please try again.';}
  finally{busy=false;button.disabled=false;}
 };
 return {show(conflict=false){if(disposed)return;text.textContent=conflict?'Your adventure changed. Reconnect to continue.':'Connection lost. Reconnect to continue.';notice.hidden=false;},
  clear(){notice.hidden=true;},destroy(){disposed=true;notice.remove();},element:notice};
}
