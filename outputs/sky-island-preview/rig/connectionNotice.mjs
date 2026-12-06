const delays=[350,1200,2500,5000];
const terminalStatus=new Set(['replaced','signed-out','inactive','different-user','auth-change','device-blocked']);
const terminalError=e=>e?.code==='connection_replaced'?'replaced':
 e?.code==='session_blocked'&&terminalStatus.has(e.status)?e.status:null;

// Reconnect refreshes the authoritative state; this UI never resends an action.
export function mountConnectionNotice({document:doc=globalThis.document,window:win=globalThis.window,retry,
 schedule=setTimeout,cancel=clearTimeout}){
 const notice=doc.createElement('div');notice.className='world-connection-notice';notice.hidden=true;
 notice.setAttribute('aria-label','Connection');
 const text=doc.createElement('p'),button=doc.createElement('button');
 text.setAttribute('role','status');button.type='button';button.textContent='Reconnect';
 notice.append(text,button);doc.body.append(notice);
 let busy=false,disposed=false,timer=null,attempts=0,generation=0,terminal=null,conflict=false,signIn=false,saving=false;
 const statusText=()=>signIn?'Checking your sign-in…':conflict?'Syncing your adventure…':'Reconnecting…';
 const available=()=>!doc.hidden&&win?.navigator?.onLine!==false;
 function stopTimer(){if(timer!==null)cancel(timer);timer=null;}
 function clear(){generation++;stopTimer();notice.hidden=true;saving=false;terminal=null;conflict=false;signIn=false;attempts=0;}
 function block(status){generation++;stopTimer();terminal=status;
  button.hidden=true;
  text.textContent=status==='replaced'?'Your adventure is open somewhere else.':
   status==='inactive'||status==='device-blocked'?'Ask a grown-up to check your game access.':'Ask a grown-up to sign in again.';
 }
 function queue(immediate=false){
  if(disposed||saving||notice.hidden||terminal||busy||timer!==null)return;
  button.hidden=attempts<delays.length;
  if(!available()){
   if(!doc.hidden)text.textContent='Waiting for your internet connection…';
   return;
  }
  if(attempts>=delays.length){text.textContent=signIn?'Could not check your sign-in. Try again.':'Could not reconnect. Try again.';return;}
  text.textContent=statusText();
  timer=schedule(()=>{timer=null;void run();},immediate?0:delays[attempts]);
 }
 async function run(){
  if(disposed||notice.hidden||terminal||busy||!available())return;
  const version=generation;attempts++;busy=true;button.disabled=true;button.hidden=true;
  text.textContent=statusText();
  try{if(await retry()!==false&&version===generation)clear();}
  catch(e){const status=terminalError(e);if(status&&version===generation)block(status);}
  finally{busy=false;button.disabled=false;queue();}
 }
 button.onclick=()=>{if(button.hidden||busy||!available())return;attempts=0;return run();};
 function resume(recovered=false){
  // Auth events during our own check must not create an extra socket.
  queueMicrotask(()=>{if(disposed||notice.hidden||terminal||busy||!available())return;
   if(recovered&&attempts>=delays.length)attempts=0;
   queue(recovered);
  });
 }
 const online=()=>resume(true);
 const visibility=()=>{if(doc.hidden)stopTimer();else resume(true);};
 const offline=()=>{stopTimer();queue();};
 const session=event=>{if(disposed||notice.hidden)return;const status=event.detail?.status;
  if(terminalStatus.has(status)){if(!terminal)block(status);}
  else if(status==='allowed')resume();
 };
 win?.addEventListener?.('online',online);win?.addEventListener?.('offline',offline);
 doc.addEventListener?.('visibilitychange',visibility);doc.addEventListener?.('parent-session-state',session);
 return {saving(){if(disposed||terminal)return;saving=true;stopTimer();notice.hidden=false;button.hidden=true;text.textContent='Saving your adventure…';},show(error){if(disposed)return;saving=false;notice.hidden=false;
  const status=terminalError(error);if(status){if(!terminal)block(status);return;}
  signIn=error?.code==='session_check';button.textContent=signIn?'Try again':'Reconnect';
  conflict ||= error?.code==='conflict';if(available())text.textContent=statusText();queue();
 },clear,destroy(){disposed=true;clear();win?.removeEventListener?.('online',online);win?.removeEventListener?.('offline',offline);
  doc.removeEventListener?.('visibilitychange',visibility);doc.removeEventListener?.('parent-session-state',session);notice.remove();},element:notice};
}
