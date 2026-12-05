import {storyLevels,storyQuestionMode,storyStages} from '@/modules/PhraseAdventure/storyTrail.mjs';
import {PHRASE_LESSONS} from '@/modules/PhraseAdventure/content.mjs';
import {coinMission} from '@/modules/Speaking/coinMissionCatalog';
import styles from '../operations.module.css';

type Answer={day:string;id:string;attempts:number|null;correct:number|null};
type Funnel={day:string|null;id:string;started:number;completed:number;converted:number};
type Purchase={day:string;buyers:number;avgDays:number;avgCoins:number|null;coinSamples:number};
type Times={day:string;short:number;medium:number;long:number;extended:number;story:number;island:number;room:number;other:number};
type TimeReport={daily:Times[];purchases:{day:string;samples:number;average:number}[]};
export type ObservationData={timing?:TimeReport|null;today:string;firstDay:string;questions:Answer[];groups:Answer[];trail:Funnel[];purchases:Purchase[]};
type Question={kind:string;level:string;group:string;label:string};
const review='早期回顧',bridge='口說 2A';
const catalogue=new Map<string,Question>();
for(const chapter of storyLevels)for(const q of chapter.questions){
  catalogue.set(q.id,{kind:storyStages[storyQuestionMode(chapter.id,q.stage)][1],level:'小徑 '+chapter.level,group:'燈籠小徑',label:q.id});
}
for(const lesson of PHRASE_LESSONS)for(const phrase of lesson.phrases)for(const q of phrase.questions){
  catalogue.set(q.id,{kind:q.kind==='listen'?'聽力':'情境應用',level:lesson.title,group:'情境任務',label:q.id});
}
function classify(id:string):Question{
  const known=catalogue.get(id);
  if(known)return known;
  const early=/^lantern-(10|[1-9])-[1-5]$/.exec(id);
  if(early)return {kind:'故事推理',level:'回顧 '+early[1],group:review,label:id};
  const turn=/^(.+-level-(2a|10|[1-9]))#(\d+)$/.exec(id);
  if(turn){
    const level=turn[2].toUpperCase();
    const question=coinMission(turn[1])?.turns[Number(turn[3])-1];
    return {kind:'口說',level:'口說 '+level,group:level==='2A'?bridge:'其他口說',label:question?question.prompt+' · '+id:id};
  }
  return {kind:'其他題型',level:'其他',group:'其他',label:id};
}
const percent=(n:number,total:number)=>total?(100*n/total).toFixed(1)+'%':'—';
function Table({heads,rows}:{heads:string[];rows:(string|number)[][]}){
  if(!rows.length)return <p>所選條件沒有紀錄。</p>;
  return <div className={styles.tableScroll}><table><thead><tr>{heads.map(h=><th key={h} scope="col">{h}</th>)}</tr></thead>
    <tbody>{rows.map(row=><tr key={JSON.stringify(row.slice(0,2))}>{row.map((v,i)=><td key={i}>{v}</td>)}</tr>)}</tbody></table></div>;
}
function scores(row:Answer){
  if(row.attempts===null||row.correct===null)return ['—','—','樣本不足'];
  return [row.correct,row.attempts,percent(row.correct,row.attempts)];
}
export default function ObservationReport({data,query,days}:{data:ObservationData;query:Record<string,string|string[]|undefined>;days:number}){
  const dates=Array.from({length:days},(_,i)=>new Date(Date.parse(data.today+'T00:00:00Z')-i*86400000).toISOString().slice(0,10));
  const day=typeof query.day==='string'&&dates.includes(query.day)?query.day:'';
  const questions=data.questions.filter(q=>!day||q.day===day);
  const items=new Map([...new Set(data.questions.map(q=>q.id))].map(id=>[id,classify(id)]));
  const options=(key:'kind'|'level')=>[...new Set([...items.values()].map(q=>q[key]))].sort((a,b)=>a.localeCompare(b,'zh-TW',{numeric:true}));
  const kind=typeof query.kind==='string'?query.kind:'',level=typeof query.level==='string'?query.level:'';
  const group=typeof query.group==='string'?query.group:'';
  const filtered=questions.filter(q=>{const m=items.get(q.id)!;return (!kind||m.kind===kind)&&(!level||m.level===level)&&(!group||m.group===group);});
  const pageSize=50;
  const page=Math.min(Math.max(1,Math.floor(Number(query.p)||1)),Math.max(1,Math.ceil(filtered.length/pageSize)));
  const pageHref=(p:number)=>'?'+new URLSearchParams({days:String(days),day,kind,level,group,p:String(p)})+'#questions';
  const funnels=new Map(data.trail.filter(r=>r.day===(day||null)).map(r=>[r.id,r]));
  const drops=storyLevels.slice(1).flatMap((s,i)=>{
    const prev=funnels.get(storyLevels[i].id),next=funnels.get(s.id);
    if(!prev?.started||!next?.started)return [];
    const drop=100*(prev.converted/prev.started-next.converted/next.started);
    return drop>0?[{level:s.level,drop}]:[];
  });
  const largest=Math.max(0,...drops.map(r=>r.drop));
  const winners=drops.filter(r=>Math.abs(r.drop-largest)<1e-9);
  const selector=(label:string,name:string,value:string,choices:string[],all='全部')=><label>{label} <select aria-label={label} name={name} defaultValue={value}><option value="">{all}</option>{choices.map(v=><option key={v}>{v}</option>)}</select></label>;
  return <>
    <p>{data.firstDay} ～ {data.today}（台灣時間）</p>
    <form className={styles.filters} method="get"><input type="hidden" name="days" value={days}/>
      {selector('日期','day',day,dates,'整段期間')}{selector('題型','kind',kind,options('kind'))}
      {selector('答題關卡','level',level,options('level'))}{selector('題組','group',group,[review,bridge,'燈籠小徑','情境任務','其他口說','其他'])}
      <button type="submit">套用篩選</button></form>
    <section className={styles.panel} id="questions"><h2>每題答對率</h2>
      <p>答對次數 ÷ 有判定的作答次數，重試也計入。口說採已評分的線上口說回合；連線失敗和未評分不計。每題每天至少要有 5 個不同帳號作答才顯示數字；若題組內有小樣本，整組合計也會隱藏。</p>
      <Table heads={['日期','題目','題型','關卡','答對','作答','答對率']} rows={filtered.slice((page-1)*pageSize,page*pageSize).map(q=>{
        const m=items.get(q.id)!;return [q.day,m.label,m.kind,m.level,...scores(q)];
      })}/>
      {filtered.length>pageSize&&<nav className={styles.filters} aria-label="答題分頁">{page>1&&<a href={pageHref(page-1)}>上一頁</a>}第 {page} / {Math.ceil(filtered.length/pageSize)} 頁{page*pageSize<filtered.length&&<a href={pageHref(page+1)}>下一頁</a>}</nav>}
      {[review,bridge].map(name=><details key={name} open><summary>{name} · 每日整組答對率</summary>
        <Table heads={['日期','答對','作答','答對率']} rows={data.groups.filter(r=>r.id===name&&(!day||r.day===day)).map(r=>[r.day,...scores(r)])}/></details>)}
    </section>
    <section className={styles.panel}><h2>燈籠小徑流失點</h2>
      <p>每關按帳號去重。「完成」按通關日期計。「開始後完成」包含當天或之後、截至 {data.today} 的通關。完成率用開始該關的帳號作分母。</p>
      <p>{winners.length?'相鄰關卡完成率下降最多：第 '+winners.map(r=>r.level).join('、')+' 關，下降 '+largest.toFixed(1)+' 個百分點。':'目前沒有可確認的相鄰關卡完成率下降。'}</p>
      <Table heads={['關卡','開始','完成','開始後完成','完成率']} rows={storyLevels.map(s=>{
        const r=funnels.get(s.id);return ['第 '+s.level+' 關 · '+s.zh,r?.started??'—',r?.completed??'—',r?.converted??'—',r?percent(r.converted,r.started):'—'];
      })}/><p>「—」代表缺少紀錄或沒有可計算的分母。6A、6B 尚無獨立的開始與完成紀錄。</p>
    </section>
    <section className={styles.panel}><h2>My Room 首次購買</h2>
      <p>依首次花金幣購買的日期分組。天數為註冊到首購的實際經過時間。僅計從頭建立的連線存檔；金幣只計能從完整收據還原的買家。</p>
      <Table heads={['首購日','買家','平均經過天數','購買前平均累積金幣','可還原金幣的買家']} rows={data.purchases.filter(r=>!day||r.day===day).map(r=>[r.day,r.buyers,r.avgDays,r.avgCoins??'—',r.coinSamples])}/>
      {data.timing?<><p>從註冊開始持續開啟統計、且有完整記錄的買家才計入遊玩次數。</p>
      <Table heads={['首購日','有完整紀錄的買家','首購時平均已玩次數']} rows={data.timing.purchases.filter(r=>!day||r.day===day).map(r=>[r.day,r.samples,r.average])}/></>:<p>首購遊玩次數暫時無法讀取。</p>}
    </section>
    <section className={styles.panel}><h2>遊玩時長與場景占比</h2>
      {data.timing?<><p>依台灣日期彙總已開啟統計的帳號。時長區間顯示遊玩次數，場景百分比以當天全部有效遊玩秒數為分母。</p>
        <Table heads={['日期','未滿 5 分','5 至未滿 15 分','15 至未滿 30 分','30 分以上','燈籠小徑','雲島','My Room','其他']} rows={data.timing.daily.filter(r=>!day||r.day===day).map(r=>{
          const total=r.story+r.island+r.room+r.other;
          return [r.day,r.short,r.medium,r.long,r.extended,...[r.story,r.island,r.room,r.other].map(v=>percent(v,total))];
        })}/></>:<p>遊玩時間統計暫時無法讀取。</p>}
    </section>
  </>;
}
