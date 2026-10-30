import Link from 'next/link';
import inventory from '@/modules/Cultivation/questionReview.generated.json';
import {MissionStoryArtwork} from '@/modules/Cultivation/MissionStoryArtwork';
import styles from './turns.module.css';

const worldNames:Record<string,string>={palace:'Sky Palace',island:'Cloudhaven',cave:'山洞救援',guided:'新手帶學'};
const perPage=16;
type Search=Record<'page'|'world'|'level'|'q',string|string[]|undefined>;
const first=(value:string|string[]|undefined)=>Array.isArray(value)?value[0]||'':value||'';
export default async function TurnPictureReview({searchParams}:{searchParams:Promise<Search>}){
 const rawQuery=await searchParams,query={page:first(rawQuery.page),world:first(rawQuery.world),level:first(rawQuery.level),q:first(rawQuery.q)},world=Object.hasOwn(worldNames,query.world)?query.world:'all',requestedLevel=Number(query.level),level=Number.isInteger(requestedLevel)&&requestedLevel>=1&&requestedLevel<=10?requestedLevel:0,search=query.q.trim().toLowerCase();
 const rows=inventory.scenes.flatMap(scene=>scene.turns.map(turn=>({scene,turn}))).filter(({scene,turn})=>(world==='all'||scene.world===world)&&(!level||turn.levels.includes(level))&&(!search||[scene.title,turn.prompt,turn.goal,turn.id].join(' ').toLowerCase().includes(search)));
 const raw=Number(query.page||1),pages=Math.max(1,Math.ceil(rows.length/perPage)),page=Number.isInteger(raw)&&raw>0?Math.min(raw,pages):1;
 function href(next:number){const params=new URLSearchParams();params.set('page',String(next));if(world!=='all')params.set('world',world);if(level)params.set('level',String(level));if(search)params.set('q',search);return '?'+params.toString();}
 return <main className={styles.page}>
  <header><Link href="/labs/mission-scene">‹ 返回互動回合預覽</Link><h1>逐題畫面總覽</h1><p>每張卡顯示這一回合使用的圖、問題與最短示範，不是孩子的選擇題。照顧任務以示意靈獸展示，遊戲內會使用目前夥伴。這裡不開麥克風、不讀取或改寫存檔；文字與圖片檢查不等於真人口說或孩子理解度驗收。</p>
   <form className={styles.filters}><label>區域<select name="world" defaultValue={world}><option value="all">全部</option>{Object.entries(worldNames).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>難度<select name="level" defaultValue={level||0}><option value="0">全部難度</option>{Array.from({length:10},(_,i)=><option key={i} value={i+1}>Level {i+1}</option>)}</select></label><label className={styles.search}>找題目<input name="q" defaultValue={query.q||''} placeholder="題目、任務或回合 ID"/></label><button type="submit">查看</button></form>
   <nav aria-label="逐題總覽分頁">{page>1?<Link href={href(page-1)}>← 上一頁</Link>:<span/>}<strong>{page} / {pages} · {rows.length} 個回合版本</strong>{page<pages?<Link href={href(page+1)}>下一頁 →</Link>:<span/>}</nav>
  </header>
  <section className={styles.grid} aria-label="本頁題目">{rows.slice((page-1)*perPage,page*perPage).map(({scene,turn},index)=><article key={turn.id} data-turn-review-id={turn.id} data-scene-id={scene.id}>
   <div className={styles.meta}><span>{(page-1)*perPage+index+1} · {worldNames[scene.world]}</span><span>Level {turn.levels.join(' / ')}</span></div>
   <MissionStoryArtwork sceneId={scene.id} turnId={turn.id} priority={index<4}/>
   <div className={styles.copy}><small>{scene.title}</small><h2>{turn.prompt}</h2><div className={styles.model}><span>可以這樣說</span><p>{turn.models['1']}</p></div><details><summary>家長看回答目標</summary><p>{turn.goal}</p><p>較完整的示範：{turn.models['3']}</p><code>{turn.id}</code></details><Link href={'/labs/mission-scene?scene='+encodeURIComponent(scene.id)+'&turn='+encodeURIComponent(turn.id)+'&level='+turn.levels[0]}>開啟圖片與語音示範 →</Link></div>
  </article>)}</section>
  {!rows.length&&<p className={styles.empty}>沒有符合條件的題目，請換個篩選條件。</p>}
  <nav aria-label="頁尾分頁">{page>1?<Link href={href(page-1)}>← 上一頁</Link>:<span/>}<strong>{page} / {pages}</strong>{page<pages?<Link href={href(page+1)}>下一頁 →</Link>:<span/>}</nav>
 </main>;
}
