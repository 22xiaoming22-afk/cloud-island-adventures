'use client';

import {useRef,useState,type FormEvent} from 'react';
import {readCoinManagementAccount,type CoinManagementAccount} from '@/modules/Operations/coinManagement';
import styles from './operations.module.css';

const endpoint='/api/operations/speaking-management';
const timeFormat=new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',dateStyle:'short',timeStyle:'short'});

export default function SpeakingManagementPanel({email}:{email:string}){
 const [search,setSearch]=useState(email),[account,setAccount]=useState<CoinManagementAccount|null>(null);
 const [amount,setAmount]=useState('1'),[pending,setPending]=useState(false),[notice,setNotice]=useState('');
 const [unconfirmed,setUnconfirmed]=useState(false);
 const grantReceipt=useRef<Record<string,string>|null>(null),busy=useRef(false);

 async function perform(params:Record<string,string>){
  if(busy.current)return;
  busy.current=true;setPending(true);setNotice('');
  const action=params.action;
  try{
   const raw=await fetch(endpoint,{method:'POST',cache:'no-store',redirect:'error',credentials:'same-origin',
    headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams(params)});
   if(raw.status>=500)throw Error();
   if(!raw.ok){
    if(action==='grant'){grantReceipt.current=null;setUnconfirmed(false);}
    if(raw.status===409){setAccount(null);setNotice('權限已變更，請重新查詢帳號。');}
    else setNotice('無法完成，請確認登入、帳號和輸入內容。');
    return;
   }
   const result=await raw.json();
   if(result.ok!==true)throw Error();
   if(action==='find'&&result.account===null){setAccount(null);setNotice('找不到已驗證並啟用的家長帳號。');return;}
   const next=readCoinManagementAccount(result.account);
   if(!next||action!=='find'&&next.id!==params.target)throw Error();
   setAccount(next);
   if(action==='grant'){grantReceipt.current=null;setUnconfirmed(false);setNotice('已發放口說幣，未變更口說權限。');}
   if(action==='permission')setNotice(next.voiceEnabled?'已開通口說，未扣幣或發幣。':'已撤銷口說；餘額和已解鎖的進度仍保留。');
  }catch{
   if(action==='grant'){setUnconfirmed(true);setNotice('未收到發放確認。請按「重試確認」，不要另發一筆。');}
   else if(action==='permission'){setAccount(null);setNotice('未收到權限確認，請重新查詢帳號。');}
   else setNotice('暫時無法查詢，請重試。');
  }finally{busy.current=false;setPending(false);}
 }
 function find(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(busy.current||grantReceipt.current)return;setAccount(null);setAmount('1');void perform({action:'find',email:search});
 }
 function grant(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(!account||busy.current)return;
  grantReceipt.current??={action:'grant',target:account.id,amount,receipt:crypto.randomUUID()};
  void perform(grantReceipt.current);
 }
 return <section className={styles.panel} aria-label="口說帳號管理">
  <h2>口說帳號管理</h2>
  <form className={styles.coinForm} onSubmit={find}>
   <label>家長電子郵件 <input className={styles.accountEmail} type="email" autoComplete="off" required maxLength={254} value={search}
    onChange={event=>{setSearch(event.target.value);setAccount(null);setNotice('');}} disabled={pending||unconfirmed}/></label>
   <button type="submit" disabled={pending||unconfirmed}>查詢帳號</button>
  </form>
  <p role="status" aria-live="polite">{notice}</p>
  {account&&<>
   <p>已選擇：<strong>{account.email}</strong></p>
   <section className={styles.coinSection} aria-label="口說權限">
    <h3>口說權限</h3>
    <p>{account.voiceEnabled?'已開通':'未開通'}。這個操作不會發幣，也不會授予後台權限。</p>
    <div className={styles.coinForm}><button type="button" disabled={pending||unconfirmed} onClick={()=>{
     if(!window.confirm((account.voiceEnabled?'撤銷':'開通')+' '+account.email+' 的口說權限？'))return;
     void perform({action:'permission',target:account.id,enabled:account.voiceEnabled?'0':'1',expected:account.voiceEnabled?'1':'0'});
    }}>{account.voiceEnabled?'撤銷口說':'開通口說'}</button></div>
   </section>
   <section className={styles.coinSection} aria-label="發放口說幣">
    <h3>發放口說幣</h3><p>餘額：{account.balance} 枚。人工發放，不收費，也不會開通口說。</p>
    <form className={styles.coinForm} onSubmit={grant}>
     <label>發放枚數 <input type="number" min={1} max={1000} step={1} required value={amount}
      onChange={event=>setAmount(event.target.value)} disabled={pending||unconfirmed}/></label>
     <button type="submit" disabled={pending}>{unconfirmed?'重試確認':'發放給此帳號'}</button>
    </form>
    <h4>最近 20 筆發放紀錄</h4>
    {account.grants.length?<ul>{account.grants.map(row=><li key={row.id}>
     {timeFormat.format(new Date(row.at))} · {row.by??'原管理員'} · +{row.amount} 枚
    </li>)}</ul>:<p>尚無發放紀錄。</p>}
   </section>
  </>}
 </section>;
}
