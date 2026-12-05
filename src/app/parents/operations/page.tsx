import {notFound} from 'next/navigation';
import {readOperations} from '@/modules/Operations/server';
import {getCoinOperator,readOwnCoinWallet,speakingCoinManagementEnabled,speakingCoinPilotId} from '@/modules/Operations/speakingCoins';
import {createParentServerClient} from '@/modules/ParentAccess/server';
import SpeakingCoinPanel from './SpeakingCoinPanel';
import SpeakingManagementPanel from './SpeakingManagementPanel';
import type {Metadata} from 'next';
import styles from './operations.module.css';
import {OperationsHistory,operationsFilters} from './OperationsHistory';
import InsightsPanel from './InsightsPanel';

export const dynamic='force-dynamic';
export const metadata:Metadata={title:'營運後台',robots:{index:false,follow:false}};
async function coinPanel(){
 if(!speakingCoinPilotId())return null;
 try{
  const client=await createParentServerClient();
  if(!client)return null;
  const operator=await getCoinOperator(client);
  if(!operator)return null;
  if(speakingCoinManagementEnabled())return <SpeakingManagementPanel email={operator.email}/>;
  return <SpeakingCoinPanel email={operator.email} balance={await readOwnCoinWallet(client)}/>;
 }catch{return null;}
}
const areas:Record<string,string>={lobby:'遊戲入口',story:'燈籠小徑',island:'空島',cave:'洞穴',room:'房間',speaking:'口說練習'};
const taipei=new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',dateStyle:'medium',timeStyle:'short'});
const number=(n:number|null)=>n===null?'尚無紀錄':new Intl.NumberFormat('zh-TW').format(n);
export default async function OperationsPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const filters=operationsFilters(await searchParams);
 const result=await readOperations(undefined,{page_no:filters.page_no,days:filters.days,bucket:filters.bucket});
 if(result.status===404)notFound();
 if(result.status!==200)return <main className={styles.main}><h1>營運後台</h1><p role="status">資料來源未就緒，請稍後再試。</p></main>;
 const {overview:o,directory,usageLimitMinutes}=result;
 const seconds=o.speechSecondsToday;
 const ratio=seconds!==null&&usageLimitMinutes!==null?seconds/(usageLimitMinutes*60):null;
 return <main className={styles.main}>
  <p>SKYSPRIG · 管理中心</p><h1>營運後台</h1><p>資料以台灣時間統計。沒有紀錄的欄位不會當成 0。</p>
  <dl className={styles.numbers}>{[['總註冊',o.totals.registered],['今日新註冊',o.totals.registeredToday],['今日活躍',o.totals.activeToday],['今日回訪',o.totals.returningToday],['在線（近 2 分鐘）',o.totals.online]].map(([label,value])=>
   <div key={String(label)}><dt>{label}</dt><dd>{number(value as number|null)}</dd></div>)}</dl>
  <nav className={styles.filters} aria-label="營運觀察"><a href="/parents/operations/observations">遊玩觀察 · 答題、通關與首購</a></nav>
  {result.insights!==undefined&&<InsightsPanel data={result.insights}/>}
  {await coinPanel()}
  {directory?<OperationsHistory data={directory} filters={filters} registered={o.totals.registered} areas={areas}/>:<section className={styles.panel}><h2>註冊名單與營運趨勢</h2><p>資料來源尚未啟用。</p></section>}
  <details className={styles.panel}><summary>上次玩到哪裡</summary>
   {o.visits.length?<ul>{o.visits.map(row=><li key={String(row.email)+row.lastSeenAt}>{row.email??'未有信箱'} · {areas[row.area]??'遊戲'} · {taipei.format(new Date(row.lastSeenAt))}</li>)}</ul>:<p>尚無活動紀錄。</p>}</details>
  {o.backup?.state==='failed'&&<p role="status">提醒：最近一次 R2 備份回報失敗，請到「進階狀態」查看。</p>}
  <details className={styles.panel}><summary>進階狀態 · 口說用量與備份</summary>
   {speakingCoinManagementEnabled()?<p>個別帳號的口說狀態請在下方「口說帳號管理」查詢。</p>:<>
    <h3>口說允許名單</h3><p>列出有資格進入口說的帳號；不代表雲端麥克風已開啟。</p>
    {o.speakers.length?<ul>{o.speakers.map(email=><li key={email}>{email}</li>)}</ul>:<p>沒有符合的帳號。</p>}
   </>}
   <h3>今日口說用量</h3><p>{seconds===null?'尚無可信的用量紀錄':`${Math.floor(seconds/60)} 分 ${seconds%60} 秒`}{ratio===null?'':ratio>=1?' · 已達提醒上限':ratio>=.8?' · 接近提醒上限':''}</p>
   <h3>最近一次備份回報</h3><p>{o.backup?`${o.backup.state==='verified'?'已在 R2 核對':'備份失敗'} · ${taipei.format(new Date(o.backup.reportedAt))}`:'尚未接到 R2 核對回報'}</p>
  </details>
 </main>;
}
