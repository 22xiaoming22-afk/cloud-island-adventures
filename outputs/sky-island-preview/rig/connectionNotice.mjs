// A connection failure is actionable, not a permanent cloud-status dashboard.
// Saving stays enabled; retry uses the original idempotent command journal.
export function mountConnectionNotice({document:doc=document,window:win=globalThis.window,retry}){
 const notice=doc.createElement('aside');notice.className='world-connection-notice';notice.hidden=true;
 notice.setAttribute('aria-label','Connection');
 const text=doc.createElement('p'),button=doc.createElement('button');
 text.setAttribute('role','status');button.type='button';button.textContent='Reconnect';
 notice.append(text,button);doc.body.append(notice);
 let busy=false,disposed=false;
 button.onclick=async()=>{if(busy||disposed)return;busy=true;button.disabled=true;text.textContent='Reconnecting…';
  try{const ok=await retry();if(!disposed){if(ok!==false)notice.hidden=true;else text.textContent='Please try again in a moment.';}}
  catch(e){if(!disposed)text.textContent=e.code==='session_blocked'&&e.status!=='unavailable'?'Please confirm your login to continue.':'Still offline. Please try again.';}
  finally{busy=false;button.disabled=false;}
 };
 // Defer until all Auth listeners have applied the new pause state. Starting
 // a fresh check inside an 'allowed' dispatch could otherwise race that event.
 const resume=event=>{if(!event.detail||event.detail.status==='allowed')queueMicrotask(()=>{if(!notice.hidden&&!disposed&&!doc.hidden)void button.onclick();});};
 win?.addEventListener?.('online',resume);doc.addEventListener?.('parent-session-state',resume);
 return {show(conflict=false){if(disposed)return;text.textContent=conflict?'Your adventure changed. Reconnect to continue.':'Connection lost. Reconnect to continue.';notice.hidden=false;},
  clear(){notice.hidden=true;},destroy(){disposed=true;win?.removeEventListener?.('online',resume);doc.removeEventListener?.('parent-session-state',resume);notice.remove();},element:notice};
}
