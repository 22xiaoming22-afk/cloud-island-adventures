'use client';

import {useRef,useState,type FormEvent} from 'react';
import styles from './operations.module.css';

export default function SpeakingCoinPanel({email,balance:initialBalance}:{email:string;balance:number|null}){
 const [balance,setBalance]=useState(initialBalance),[amount,setAmount]=useState('1');
 const [pending,setPending]=useState(false),[notice,setNotice]=useState('');
 const inFlight=useRef(false);
 // Keep the same receipt on an interrupted response so the retry cannot
 // grant twice. Require settling that receipt before starting another grant.
 const receipt=useRef<{amount:string;requestId:string}|null>(null);
 const [unsettled,setUnsettled]=useState(false);
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(inFlight.current||balance===null)return;
  inFlight.current=true;setPending(true);setNotice('');
  try{
   receipt.current??={amount,requestId:crypto.randomUUID()};
   setUnsettled(true);
   const response=await fetch('/api/operations/speaking-coins',{
    method:'POST',credentials:'same-origin',redirect:'error',cache:'no-store',
    headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams(receipt.current),
   });
   const result=await response.json();
   if(!response.ok||result.ok!==true||typeof result.balance!=='number'){
    if(response.status>=400&&response.status<500){receipt.current=null;setUnsettled(false);setNotice('這次未發放。請確認帳號、權限和數量。');return;}
    throw Error('grant-not-confirmed');
   }
   setBalance(result.balance);receipt.current=null;setUnsettled(false);setNotice('已發放口說幣。');
  }catch{setNotice('沒有收到發放確認。請按重試確認，不要另開一筆。');}
  finally{inFlight.current=false;setPending(false);}
 }
 return <section className={styles.panel}>
  <h2>發放口說幣</h2>
  <p>試行帳號：{email}。人工發放，不收費。</p>
  {balance===null?<p role="status">口說幣錢包未啟用或暫時無法讀取。</p>:<>
   <p>目前餘額：{balance} 枚</p>
   <form className={styles.coinForm} onSubmit={submit}>
    <label>發放枚數 <input type="number" min={1} max={1000} step={1} required value={amount} disabled={pending||unsettled} onChange={event=>setAmount(event.target.value)}/></label>
    <button type="submit" disabled={pending}>{pending?'處理中…':unsettled?'重試確認':'發放給此帳號'}</button>
   </form>
   <p role="status">{notice}</p>
  </>}
 </section>;
}
