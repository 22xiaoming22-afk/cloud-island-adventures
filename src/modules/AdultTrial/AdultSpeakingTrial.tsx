'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {turns} from './trial.mjs';
import {capture} from './capture';
import style from './adultTrial.module.css';

type Phase='locked'|'starting'|'idle'|'permission'|'recording'|'checking'|'closed';
export default function AdultSpeakingTrial({available}:{available:boolean}){
 const [phase,setPhase]=useState<Phase>(available?'locked':'closed');
 const [consent,setConsent]=useState(false),[input,setInput]=useState('');
 const [used,setUsed]=useState(0),[ends,setEnds]=useState(0),[notice,setNotice]=useState('');
 const proof=useRef(''),pending=useRef<AbortController|null>(null),stopRecord=useRef<(()=>void)|null>(null);
 const sample=useRef<HTMLAudioElement>(null);
 const close=useCallback((message:string)=>{
  pending.current?.abort();pending.current=null;stopRecord.current=null;
  sample.current?.pause();proof.current='';setInput('');setEnds(0);setPhase('closed');setNotice(message);
 },[]);
 useEffect(()=>{const hide=()=>{pending.current?.abort();sample.current?.pause();};
  const vis=()=>{if(document.hidden)hide();};
  document.addEventListener('visibilitychange',vis);window.addEventListener('pagehide',hide);
  return ()=>{hide();document.removeEventListener('visibilitychange',vis);window.removeEventListener('pagehide',hide);};
 },[]);
 useEffect(()=>{if(!ends)return;const timer=setTimeout(()=>close('十分鐘已到，麥克風已關閉。'),Math.max(0,ends-Date.now()));return ()=>clearTimeout(timer);},[ends,close]);
 const call=(action:string,extra:RequestInit={},code=proof.current)=>fetch('/api/adult-speaking',{
  ...extra,method:'POST',credentials:'same-origin',cache:'no-store',headers:{'x-trial-action':action,'x-trial-ticket':code,...extra.headers},
 });
 const start=async()=>{
  if(!consent||phase!=='locked'||pending.current)return;
  const code=input.trim(),c=new AbortController();pending.current=c;setPhase('starting');setNotice('');
  try{const res=await call('start',{signal:c.signal},code);if(!res.ok)throw Error();
   const data=await res.json();if(data.state!=='active'||c.signal.aborted)throw Error();
   proof.current=code;setEnds(Date.parse(data.endsAt));setUsed(data.used);setInput('');setPhase('idle');
  }catch{setPhase('locked');setNotice('尚未啟動。請確認使用指定帳號、測試碼正確且未過期。');}
  finally{if(pending.current===c)pending.current=null;}
 };
 const end=()=>{
  const code=proof.current;
  close('本頁已停止錄音。');
  if(code)void call('stop',{},code).then(r=>setNotice(r.ok?'測試已結束，不能再次啟動。':'本頁已關閉；若網路中斷，伺服器資格仍會自動到期。')).catch(()=>setNotice('本頁已關閉；伺服器資格仍會自動到期。'));
 };
 const record=async()=>{
  if(phase!=='idle'||pending.current||!proof.current||Date.now()>=ends)return;
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'||typeof OfflineAudioContext==='undefined'){
   setNotice('這個瀏覽器不支援錄音，請使用新版 Chrome 或 Safari。');return;
  }
  sample.current?.pause();const turn=used,c=new AbortController();pending.current=c;setNotice('');setPhase('permission');
  let submitted=false;
  try{
   const pcm=await capture(c.signal,stop=>{stopRecord.current=stop;setPhase('recording');});
   if(c.signal.aborted||Date.now()>=ends)throw Error();
   stopRecord.current=null;setPhase('checking');submitted=true;
   const res=await call('answer',{signal:c.signal,body:pcm,headers:{'content-type':'application/octet-stream','x-trial-attempt':crypto.randomUUID(),'x-trial-turn':String(turn)}});
   const data=await res.json();if(c.signal.aborted)throw Error();
   if(res.status===422){setNotice('沒有聽到聲音，這次不占額度。');setPhase('idle');return;}
   if(data.used===turn+1){
    const msg=res.ok?(data.correct?'意思答對了！':'這一題可以說：'+turns[turn].hint):'語音服務未能完成判讀；為避免重複計費，這次不會重送。';
    setUsed(data.used);
    if(data.used>=3){close(msg+' 三次測試已結束。');}else{setNotice(msg);setPhase('idle');}
    return;
   }
   throw Error();
  }catch{
   if(!proof.current)return;
   if(submitted){proof.current='';setPhase('locked');setEnds(0);setNotice('送出狀態不明，未自動重送。請重新輸入測試碼確認剩餘次數。');}
   else{setNotice('沒有送出錄音。請確認麥克風權限，並留在這個分頁。');setPhase('idle');}
  }finally{if(pending.current===c)pending.current=null;stopRecord.current=null;}
 };
 const turn=turns[Math.min(used,2)],locked=phase==='locked'||phase==='starting';
 return <main className={style.wrap}><section className={style.card}>
  <p className={style.eyebrow}>SKYSPRIG ／ 家長限定</p>
  <h1>雲狐的口說小任務</h1>
  <p>僅供成人本人測試，不會存入孩子的學習紀錄。</p>
  {locked?<form onSubmit={e=>{e.preventDefault();void start();}}>
   <p>開始後限本次登入使用十分鐘，最多送出三次。按錄音才會開啟麥克風；每段最多八秒，送至 OpenAI 判讀，可能產生 API 費用。</p>
   <label>一次性家長測試碼<input type="password" autoComplete="off" spellCheck={false} maxLength={32} value={input} onChange={e=>setInput(e.target.value)}/></label>
   <label className={style.confirm}><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>這次是我本人作答，不讓孩子使用麥克風。</label>
   <button type="submit" disabled={!consent||input.trim().length!==32||phase==='starting'}>啟動成人測試</button>
  </form>:phase!=='closed'?<div>
   <p className={style.eyebrow}>CLOUD FOX ／ 第 {used+1} 題，共 3 題</p>
   <h2 lang="en">{turn.prompt}</h2>
   <audio key={turn.clip} ref={sample} src={'/assets/cultivation/speech-mini-v1/'+turn.clip+'.wav'} preload="none"/>
   <div className={style.actions}>
    {phase==='idle'&&<><button onClick={()=>void sample.current?.play().catch(()=>setNotice('示範音檔暫時無法播放。'))}>聽題目</button><button onClick={()=>void record()}>錄下回答</button></>}
    {phase==='recording'&&<button onClick={()=>stopRecord.current?.()}>錄音中 · 停止並送出</button>}
    {phase==='permission'&&<span>等候麥克風權限…</span>}
    {phase==='checking'&&<span>麥克風已關閉，正在判讀…</span>}
    <button onClick={end}>結束測試</button>
   </div>
  </div>:<h2>口說測試已關閉</h2>}
  <p aria-live="polite" role="status">{notice}</p>
  <a href="/account">返回帳號頁</a>
 </section></main>;
}
