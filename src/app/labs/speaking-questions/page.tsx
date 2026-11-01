'use client';
import Link from 'next/link';
import {useEffect,useMemo,useRef,useState} from 'react';
import inventory from '@/modules/Cultivation/questionReview.generated.json';
import {MissionPictureClue} from '@/modules/Cultivation/MissionPictureClue';
import {hasMissionStoryArt} from '@/modules/Cultivation/missionStoryArt';
import {QuestionReplay} from '@/modules/Speaking/QuestionReplay';
import styles from './questions.module.css';

const worlds:Record<string,string>={palace:'Sky Palace',island:'Cloudhaven',cave:'山洞救援',guided:'新手帶學'};
const rows=inventory.scenes.flatMap(scene=>scene.turns.map(turn=>({...turn,scene:scene.id,title:scene.title,world:scene.world,selections:scene.choices})));
const EN='/assets/cultivation/speech-mini-v1/manifest.json';
type Clip={text:string;url:string};
let chineseBank:Promise<{entries:Record<string,Clip>}>|null=null;
function readChineseBank(){return chineseBank??=(fetch('/assets/cultivation/speech-zh-TW-v1/manifest.json').then(r=>{if(!r.ok)throw Error();return r.json();}).catch(error=>{chineseBank=null;throw error;}));}
function ChineseClip({source,enabled}:{source:string;enabled:boolean}){
 const [clip,setClip]=useState<Clip|null>(null),[failed,setFailed]=useState(false);const audio=useRef<HTMLAudioElement>(null),own=useRef(false);
 useEffect(()=>{if(!enabled)return;let active=true;void readChineseBank().then(bank=>{const next=bank.entries?.[source];if(!next||!/^\/assets\/cultivation\/speech-zh-TW-v1\/[a-f0-9]{24}\.wav$/.test(next.url))throw Error();if(active)setClip(next);}).catch(()=>{if(active)setFailed(true);});return()=>{active=false;};},[source,enabled]);
 useEffect(()=>{const element=audio.current;return()=>{element?.pause();element?.removeAttribute('src');};},[enabled,clip?.url]);
 useEffect(()=>{const stop=()=>{if(!own.current)audio.current?.pause();};document.addEventListener('game-narration-interrupt',stop);document.addEventListener('visibilitychange',stop);return()=>{document.removeEventListener('game-narration-interrupt',stop);document.removeEventListener('visibilitychange',stop);};},[]);
 if(!enabled)return null;
 return <div className={styles.chinese} lang="zh-Hant">{failed?<p role="status">這一句的中文錄音無法載入，不會呼叫付費語音。</p>:clip?<><p>{clip.text}</p><audio ref={audio} controls preload="none" src={clip.url} aria-label="播放這一句的中文錄音" onPlay={()=>{own.current=true;document.dispatchEvent(new Event('game-narration-interrupt'));own.current=false;}}/></>:<p>準備中文錄音…</p>}</div>;
}

export default function SpeakingQuestions(){
 const [world,setWorld]=useState('all'),[level,setLevel]=useState('all'),[scene,setScene]=useState('all'),[search,setSearch]=useState(''),[selected,setSelected]=useState(''),[page,setPage]=useState(0),[chinese,setChinese]=useState(false);
 const filtered=useMemo(()=>rows.filter(r=>(world==='all'||r.world===world)&&(level==='all'||r.levels.includes(Number(level)))&&(scene==='all'||r.scene===scene)&&(!search.trim()||`${r.title} ${r.prompt} ${r.opening} ${Object.values(r.models).join(' ')}`.toLowerCase().includes(search.trim().toLowerCase()))),[world,level,scene,search]);
 const current=filtered.find(r=>r.id===selected)||filtered[0],pages=Math.max(1,Math.ceil(filtered.length/24)),safePage=Math.min(page,pages-1),visible=filtered.slice(safePage*24,safePage*24+24);
 const choices=inventory.scenes.filter(s=>world==='all'||s.world===world);
 function clear(){setWorld('all');setLevel('all');setScene('all');setSearch('');setPage(0);setSelected('');}
 return <main className={styles.page}>
  <nav><Link href="/play">‹ 遊戲首頁</Link><Link href="/labs/speaking-questions/pictures">情境圖卡一覽</Link><Link href="/labs/speaking-settings">口說設定</Link></nav>
  <header className={styles.hero}><div><p>FOR PARENTS · QUESTION LIBRARY</p><h1>每個難度，先看再玩。</h1><span>情境、題目、圖卡與示範放在一起。這裡不開麥克風，也不會更改孩子的難度或進度。</span></div><div className={styles.total}><strong>{inventory.turnCount}</strong><span>種題目版本 · {inventory.sceneCount} 個任務情境</span></div></header>
  <section className={styles.filters} aria-label="篩選口說題目">
   <label>世界<select value={world} onChange={e=>{setWorld(e.target.value);setScene('all');setPage(0);}}><option value="all">全部世界</option>{Object.entries(worlds).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
   <label>難度<select value={level} onChange={e=>{setLevel(e.target.value);setPage(0);}}><option value="all">全部 Level 1–10</option>{Array.from({length:10},(_,i)=><option key={i} value={i+1}>Level {i+1}</option>)}</select></label>
   <label>任務<select value={scene} onChange={e=>{setScene(e.target.value);setPage(0);}}><option value="all">全部任務</option>{choices.map(s=><option key={s.world+':'+s.id} value={s.id}>{worlds[s.world]} · {s.title}</option>)}</select></label>
   <label className={styles.search}>搜尋<input type="search" placeholder="例如 apple、lantern、bridge" value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}}/></label><button onClick={clear}>清除篩選</button>
  </section>
  <div className={styles.results}><p role="status">找到 {filtered.length} 種題目版本 · 同內容可能共用多個 Level，不是新增題數。</p><label><input type="checkbox" checked={chinese} onChange={e=>setChinese(e.target.checked)}/> 顯示中文與中文錄音（僅本頁）</label></div>
  {current?<div className={styles.workspace}>
   <section className={styles.list} aria-label="題目清單">{visible.map(row=><button className={styles.row} key={row.id} aria-pressed={current.id===row.id} onClick={()=>setSelected(row.id)}><span>{worlds[row.world]} · Level {row.levels.join(' / ')}</span><strong>{row.title}</strong><p>{row.prompt}</p></button>)}<div className={styles.pager}><button disabled={safePage===0} onClick={()=>setPage(safePage-1)}>上一頁</button><span>{safePage+1} / {pages}</span><button disabled={safePage===pages-1} onClick={()=>setPage(safePage+1)}>下一頁</button></div></section>
   <article className={styles.detail} key={current.id} aria-label="目前題目的完整預覽">
    <div className={styles.detailHead}><span>{worlds[current.world]} · Level {current.levels.join(' / ')}</span><h2>{current.title}</h2><p className={styles.identifier}>{current.id}</p></div>
    <MissionPictureClue turnId={current.id}/>
    {hasMissionStoryArt(current.scene)&&<p><Link href={'/labs/mission-scene?scene='+encodeURIComponent(current.scene)+'&level='+(level==='all'?current.levels[0]:level)+'&turn='+encodeURIComponent(current.id)}>預覽「左側故事圖＋右側題目」→</Link></p>}
    {current.selections.filter(c=>level==='all'||c.levels.includes(Number(level))).map(c=><details className={styles.criteria} key={c.id}><summary>此任務的選擇題 · Level {c.levels.join(' / ')}</summary><p>{c.opening}</p><strong>{c.prompt}</strong><ul>{c.choices.map(choice=><li key={choice.label}>{choice.label}{choice.correct?' · 正確選項':''}</li>)}</ul><QuestionReplay text={c.opening+' '+c.prompt} manifest={EN} recordedOnly label="聽選擇題情境與題目"/><ChineseClip key={c.id} source={c.prompt} enabled={chinese}/></details>)}
    <section className={styles.block}><small>01 · 發生什麼事</small><p>{current.opening}</p><QuestionReplay text={current.opening} manifest={EN} recordedOnly label="聽英文情境"/><ChineseClip key={'opening-'+current.id} source={current.opening} enabled={chinese}/></section>
    <section className={`${styles.block} ${styles.question}`}><small>02 · 這題在問</small><h3>{current.prompt}</h3><QuestionReplay text={current.prompt} manifest={EN} recordedOnly label="聽英文題目"/><ChineseClip key={'prompt-'+current.id} source={current.prompt} enabled={chinese}/></section>
    <section className={styles.block}><small>03 · 可以這樣回答</small><p className={styles.model}>{current.models['1']}</p><QuestionReplay text={current.models['1']} manifest={EN} recordedOnly label="聽簡短示範"/>{current.models['3']!==current.models['1']&&<><p>{current.models['3']}</p><QuestionReplay text={current.models['3']} manifest={EN} recordedOnly label="聽完整示範"/></>}<p className={styles.note}>意思正確的短句、同義說法也可以，不要求照背示範。</p></section>
    <details className={styles.criteria}><summary>家長查看：判題目標與圖卡說明</summary><p>{current.goal}</p><p>圖卡依任務與題目 ID 明確綁定，不用整段故事的關鍵字猜圖。這是靜態情境提示，不代表每一題都有專屬動畫。</p></details>
   </article>
  </div>:<div className={styles.empty}><h2>目前沒有符合的題目</h2><p>試試其他 Level，或清除任務與搜尋條件。</p><button onClick={clear}>顯示全部題目</button></div>}
 </main>;
}
