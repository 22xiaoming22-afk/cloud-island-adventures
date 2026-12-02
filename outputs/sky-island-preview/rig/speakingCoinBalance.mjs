// The island displays the signed-in player's wallet; the speaking task owns spending.
export function mountSpeakingCoinBalance(){
  const chip=document.getElementById('speaking-coins');
  if(!chip||document.documentElement.dataset.parentAccess!=='required')return;
  const amount=chip.querySelector('b');
  let pending;
  async function update(allowed){
    pending?.abort();
    chip.hidden=true;
    amount.textContent='';
    if(!allowed||document.hidden)return;
    const request=new AbortController();
    pending=request;
    try{
      const response=await fetch('/api/speaking-coins?view=balance',{
        credentials:'same-origin',cache:'no-store',signal:request.signal,
      });
      if(!response.ok)return;
      const {balance}=await response.json();
      if(request.signal.aborted||!Number.isSafeInteger(balance)||balance<0)return;
      amount.textContent=String(balance);
      chip.hidden=false;
    }catch{
      // A later verified session refresh retries after a network failure.
    }
  }
  document.addEventListener('parent-session-state',event=>void update(event.detail?.status==='allowed'));
  void update(document.documentElement.dataset.parentSessionPaused!=='true');
}
