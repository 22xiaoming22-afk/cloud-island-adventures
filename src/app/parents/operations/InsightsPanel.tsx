import type {InsightReport} from '@/modules/Operations/insightTypes';
import styles from './operations.module.css';

const scenes:Record<string,string>={lobby:'遊戲入口',story:'燈籠小徑',room:'我的房間',island:'空島',cave:'洞穴',speaking:'口說'};
const devices:Record<string,string>={keyboard:'非觸控', 'small-touch':'小螢幕觸控', 'large-touch':'大螢幕觸控'};
const issues:Record<string,string>={load_slow:'載入超過 8 秒',load_failed:'載入失敗',disconnect:'連線中斷',save_failed:'未確認存檔'};

function gapLabel(kind:string,subject:string){
 if(kind==='trail_open')return `燈籠小徑第 ${subject} 關：已開始、尚未完成`;
 if(kind==='journey_island')return '新玩家進主選單後，尚未進空島';
 if(kind==='journey_task')return '新玩家進空島後，尚未完成首次採集';
 return `${scenes[subject]??'遊戲'}：${issues[kind]??'操作未完成'}`;
}

export default function InsightsPanel({data}:{data:InsightReport|null}){
 return <section className={styles.panel} aria-label="最近七天遊戲追蹤">
  <h2>最近 7 天最常卡住的 3 個地方</h2>
  {!data?<p role="status">進階統計尚未有可用資料，口說幣與既有營運功能不受影響。</p>:<>
   <p>{data.dayFrom}～{data.dayTo}（台灣時間）。同一帳號在同一項只算一次；尚未完成不一定是卡關。</p>
   {data.top.length?<ol>{data.top.map(row=><li key={row.kind+':'+row.subject}>{gapLabel(row.kind,row.subject)} · <strong>{row.affected} 人</strong></li>)}</ol>:<p>尚無符合的紀錄。</p>}
   <details><summary>燈籠小徑 · 各關開始、完成、重試</summary>
    {data.trail.length?<div className={styles.tableWrap}><table className={styles.insightTable}>
     <thead><tr><th scope="col">關卡</th><th scope="col">開始</th><th scope="col">完成</th><th scope="col">至少重試一次</th></tr></thead>
     <tbody>{data.trail.map(row=><tr key={row.level}><th scope="row">第 {row.level} 關</th><td>{row.started}</td><td>{row.completed}</td><td>{row.retried}</td></tr>)}</tbody>
    </table></div>:<p>尚無關卡紀錄。</p>}
   </details>
   <details><summary>新玩家第一次冒險</summary>
    <p>只計這 7 天新註冊、登入後進主選單的帳號。</p>
    <ol><li>登入並進主選單：{data.journey.lobby} 人</li><li>進空島：{data.journey.island} 人</li><li>完成首次採集目標（累積 5 份資源）：{data.journey.task} 人</li></ol>
   </details>
   <details><summary>口說幣 · 發放、使用與完成</summary>
    <ul><li>已發放：{data.coins.granted} 枚</li><li>已扣除：{data.coins.spent} 枚</li><li>這段期間解鎖 {data.coins.unlocked} 題，其中已做完 {data.coins.completed} 題</li></ul>
   </details>
   <details><summary>遊戲穩定度 · 場景與裝置</summary>
    {data.health.length?<div className={styles.tableWrap}><table className={styles.insightTable}>
     <thead><tr><th scope="col">場景</th><th scope="col">裝置</th><th scope="col">狀況</th><th scope="col">影響人數</th></tr></thead>
     <tbody>{data.health.map(row=><tr key={[row.scene,row.device,row.kind].join(':')}><th scope="row">{scenes[row.scene]}</th><td>{devices[row.device]}</td><td>{issues[row.kind]}</td><td>{row.affected}</td></tr>)}</tbody>
    </table></div>:<p>尚無可用的異常紀錄。</p>}
   </details>
  </>}
 </section>;
}
