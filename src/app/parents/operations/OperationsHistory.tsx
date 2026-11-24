import type {OperationsDirectory} from '@/modules/Operations/server';
import styles from './operations.module.css';

const metrics={registered:'新註冊',active:'活躍玩家',returning:'回訪玩家',speechSeconds:'口說用量'} as const;
const formatTime=new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',dateStyle:'medium',timeStyle:'short'});
const formatNumber=new Intl.NumberFormat('zh-TW');
const valid=(value:string|undefined,values:number[],fallback:number)=>values.includes(Number(value))?Number(value):fallback;
type Metric=keyof typeof metrics;
export function operationsFilters(query:Record<string,string|string[]|undefined>){
 const val=(key:string)=>typeof query[key]==='string'?query[key]:undefined;
 const page=Number(val('page'));
 const metric=val('metric');
 return {
  page_no:Number.isSafeInteger(page)&&page>=1&&page<=100000?page:1,
  days:valid(val('days'),[7,30,90,365],30),
  bucket:valid(val('bucket'),[1,7,30],1),
  metric:(metric&&Object.hasOwn(metrics,metric)?metric:'registered') as Metric,
 };
}
type Props={data:OperationsDirectory;filters:ReturnType<typeof operationsFilters>;registered:number;areas:Record<string,string>};
export function OperationsHistory({data,filters,registered,areas}:Props){
 const {metric,days,bucket,page_no}=filters;
 const url=(changes:Record<string,number|string>)=>'/parents/operations?'+new URLSearchParams({page:String(page_no),days:String(days),bucket:String(bucket),metric,...Object.fromEntries(Object.entries(changes).map(([k,v])=>[k,String(v)]))});
 const value=(number:number|null)=>number===null?'無紀錄':metric==='speechSeconds'?formatNumber.format(number)+' 秒':formatNumber.format(number)+' 人';
 const max=Math.max(1,...data.periods.map(row=>row[metric]??0));
 return <>
  <section className={styles.panel} aria-labelledby="ops-players">
   <h2 id="ops-players">已註冊玩家（{formatNumber.format(registered)}）</h2>
   {data.players.length?<div className={styles.tableScroll}><table>
    <thead><tr><th scope="col">登入信箱</th><th scope="col">註冊時間</th><th scope="col">信箱狀態</th><th scope="col">最後活動</th></tr></thead>
    <tbody>{data.players.map((player,index)=><tr key={index}>
     <td>{player.email??'無信箱'}</td><td>{formatTime.format(new Date(player.createdAt))}</td>
     <td>{player.verified?'已驗證':'待驗證'}</td><td>{player.lastSeenAt?`${areas[player.area??'']??'遊戲'} · ${formatTime.format(new Date(player.lastSeenAt))}`:'無紀錄'}</td>
    </tr>)}</tbody>
   </table></div>:<p>這一頁沒有註冊帳號。</p>}
   {(page_no>1||page_no*30<registered)&&<nav className={styles.filters} aria-label="註冊名單分頁">{page_no>1&&<a href={url({page:page_no-1})}>上一頁</a>}<span>第 {page_no} 頁</span>{page_no*30<registered&&<a href={url({page:page_no+1})}>下一頁</a>}</nav>}
  </section>
  <section className={styles.panel} aria-labelledby="ops-trends">
   <h2 id="ops-trends">營運趨勢</h2>
   <nav className={styles.filters} aria-label="日期範圍">{[[7,'近 7 天'],[30,'近 30 天'],[90,'近 90 天'],[365,'近一年']].map(([n,label])=><a key={n} aria-current={days===n?'true':undefined} href={url({days:n})}>{label}</a>)}</nav>
   <nav className={styles.filters} aria-label="分組方式">{[[1,'每天'],[7,'每 7 天'],[30,'每 30 天']].map(([n,label])=><a key={n} aria-current={bucket===n?'true':undefined} href={url({bucket:n})}>{label}</a>)}</nav>
   <nav className={styles.filters} aria-label="統計指標">{Object.entries(metrics).map(([key,label])=><a key={key} aria-current={metric===key?'true':undefined} href={url({metric:key})}>{label}</a>)}</nav>
   {(metric==='active'||metric==='returning')&&<p>{data.activitySince?'活動紀錄起始日為 '+data.activitySince+'。含起始日前日期的區間會標為無紀錄。':'尚未收到每日活動紀錄。'} 每個區間內，同一玩家只算一次。{metric==='returning'&&' 回訪指該區間開始前已註冊的活躍玩家。'}</p>}
   <div className={styles.chartScroll}><ol className={styles.bars} aria-label={metrics[metric]}>
    {data.periods.map(row=><li key={row.start} title={`${row.start}～${row.end} · ${value(row[metric])}`}>
     <span aria-hidden="true" className={styles.chartBar} data-missing={row[metric]===null} style={{height:row[metric]===null||row[metric]===0?'2px':Math.max(2,(row[metric]/max)*100)+'%'}}/>
     <span className={styles.srOnly}>{row.start}～{row.end} · {value(row[metric])}</span>
    </li>)}
   </ol></div>
   <p>{data.periods[0]?.start} ～ {data.periods.at(-1)?.end}</p>
   <details><summary>查看各期數字</summary><div className={styles.tableScroll}><table><thead><tr><th scope="col">日期</th><th scope="col">{metrics[metric]}</th></tr></thead><tbody>{data.periods.map(row=><tr key={row.start}><td>{row.start}{row.start!==row.end&&' ～ '+row.end}</td><td>{value(row[metric])}</td></tr>)}</tbody></table></div></details>
  </section>
 </>;
}
