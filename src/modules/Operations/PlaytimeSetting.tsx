'use client';
import {useEffect,useState} from 'react';

export function PlaytimeSetting({english=false}:{english?:boolean}){
  const [enabled,setEnabled]=useState<boolean|null>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    fetch('/api/playtime',{cache:'no-store',signal:controller.signal}).then(async r=>{
      if(!r.ok)throw Error();
      const status=await r.json();
      if(typeof status.enabled!=='boolean')throw Error();
      setEnabled(status.enabled);
    }).catch(()=>{if(!controller.signal.aborted)setMessage(english?'Unable to read setting.':'無法讀取設定。');});
    return ()=>controller.abort();
  },[english,retry]);
  async function save(value:boolean){
    setBusy(true);setMessage('');
    try{
      const r=await fetch('/api/playtime',{method:'POST',headers:{'x-playtime-setting':value?'on':'off'}});
      if(!r.ok||(await r.json()).enabled!==value)throw Error();
      setEnabled(value);
      try{localStorage.setItem('skysprig.playtime.changed',String(Date.now()));}catch{}
      window.dispatchEvent(new Event('playtimechange'));
      setMessage(english?'Saved.':'設定已儲存。');
    }catch{setMessage(english?'Unable to save. Try again.':'未能儲存，請再試一次。');}
    finally{setBusy(false);}
  }
  return <section><h2>{english?'Playtime statistics':'遊玩時間統計'}</h2>
    <p>{english?'On by default. Turning this off stops timing on every device and clears stored playtime for this account.':'預設開啟。關閉會停止這個帳號在各裝置的計時，並清除帳號已有的遊玩時間統計。'}</p>
    {enabled===null?<button onClick={()=>{setMessage('');setRetry(retry+1);}}>{english?'Reload setting':'重新讀取設定'}</button>:
      <label><input type="checkbox" checked={enabled} disabled={busy} onChange={e=>void save(e.target.checked)}/> {english?'Record playtime':'記錄遊玩時間'}</label>}
    <p role="status">{message}</p></section>;
}
