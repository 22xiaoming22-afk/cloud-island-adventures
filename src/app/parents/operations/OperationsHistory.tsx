import type {OperationsDirectory} from '@/modules/Operations/server';
import {periodLabel,trendTicks} from './trendDisplay';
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
 const unit=metric==='speechSeconds'?'秒':'人';
 const value=(number:number|null)=>number===null?'無紀錄':formatNumber.format(number)+' '+unit;
 const ticks=trendTicks(data.periods.map(row=>row[metric]));
 const max=ticks.at(-1)??1;
 const percent=(n:number)=>100*n/(max||1)+'%';
 const latest=data.periods.at(-1);
 const columnWidth=Math.max(bucket===1?43:80,...data.periods.map(row=>row[metric]===null?0:formatNumber.format(row[metric]).length*10+10));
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
   {latest?<figure className={styles.trend}>
    <figcaption className={styles.trendCaption}>
     <strong>{metrics[metric]}（{unit}）</strong>
     <span>最近一期 {periodLabel(latest.start,latest.end)}：<b>{value(latest[metric])}</b></span>
    </figcaption>
    <div className={styles.chartLayout}>
     <div className={styles.chartAxis} aria-hidden="true">
      {ticks.map(tick=><span key={tick} style={{bottom:percent(tick)}}>{formatNumber.format(tick)}</span>)}
     </div>
     <div className={styles.chartScroll} tabIndex={0} role="region" aria-label={metrics[metric]+'趨勢圖，可左右捲動'}>
      <div className={styles.chartFrame} style={{minWidth:data.periods.length*columnWidth}}>
       <div className={styles.chartGrid} aria-hidden="true">{ticks.map(tick=><span key={tick} style={{bottom:percent(tick)}}/>)}</div>
       <ol className={styles.bars} aria-label={metrics[metric]+'（'+unit+'）'}>
        {data.periods.map(row=>{
         const amount=row[metric],date=periodLabel(row.start,row.end);
         return <li key={row.start} title={`${row.start}${row.start===row.end?'':' ～ '+row.end} · ${value(amount)}`}>
          <div className={styles.barPlot} aria-hidden="true">
           {amount!==null&&amount>0&&<span className={styles.chartBar} style={{height:percent(amount)}}/>}
           <span className={styles.barValue} data-missing={amount===null} style={{bottom:percent(amount??0)}}>{amount===null?'—':formatNumber.format(amount)}</span>
          </div>
          <span className={styles.barDate} aria-hidden="true">{date}</span>
          <span className={styles.srOnly}>{row.start}{row.start!==row.end&&' ～ '+row.end}：{value(amount)}</span>
         </li>;
        })}
       </ol>
      </div>
     </div>
    </div>
    <p className={styles.trendNote}>{data.periods[0].start} ～ {latest.end}（台灣時間）。0 表示該期為零，— 表示無紀錄。日期較多時可左右滑動。</p>
   </figure>:<p>這段期間沒有可顯示的資料。</p>}
   {latest&&<details><summary>查看各期數字</summary><div className={styles.tableScroll}><table><thead><tr><th scope="col">日期</th><th scope="col">{metrics[metric]}（{unit}）</th></tr></thead><tbody>{data.periods.map(row=><tr key={row.start}><td>{row.start}{row.start!==row.end&&' ～ '+row.end}</td><td>{value(row[metric])}</td></tr>)}</tbody></table></div></details>}
  </section>
 </>;
}
