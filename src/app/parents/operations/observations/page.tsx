import {notFound} from 'next/navigation';
import type {Metadata} from 'next';
import {createParentServerClient} from '@/modules/ParentAccess/server';
import ObservationReport, {type ObservationData} from './ObservationReport';
import styles from '../operations.module.css';

export const dynamic='force-dynamic';
export const metadata:Metadata={title:'遊玩觀察 · 營運後台',robots:{index:false,follow:false}};

export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const owner=process.env.SKYSPRIG_OPERATOR_USER_ID?.trim().toLowerCase();
  if(process.env.SKYSPRIG_OPERATOR_ENABLED!=='1'||!owner)notFound();
  const query=await searchParams;
  const days=query.days==='30'?30:7;
  const client=await createParentServerClient();
  if(!client)notFound();
  const {data:{user}}=await client.auth.getUser();
  if(!user||user.id.toLowerCase()!==owner||user.is_anonymous||!user.email_confirmed_at)notFound();
  const [{data,error},timing]=await Promise.all([client.rpc('ops_observations',{days}),client.rpc('playtime_report',{days})]);
  if(error?.code==='42501')notFound();
  const report:ObservationData|null=error?null:{...data,timing:timing.error?null:timing.data};
  return <main className={styles.main}><a href="/parents/operations">← 營運後台</a>
    <h1>遊玩觀察</h1>
    <nav className={styles.filters} aria-label="觀察期間">{[7,30].map(n=><a key={n} aria-current={days===n?'true':undefined} href={'?days='+n}>最近 {n} 天</a>)}</nav>
    {report?<ObservationReport data={report} query={query} days={days}/>:<p role="status">觀察報表暫時無法讀取。</p>}
  </main>;
}
