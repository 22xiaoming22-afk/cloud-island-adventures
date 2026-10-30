import Link from 'next/link';
import inventory from '@/modules/Cultivation/questionReview.generated.json';
import {MissionPictureClue} from '@/modules/Cultivation/MissionPictureClue';
import styles from './pictures.module.css';

export default async function PictureReview({searchParams}:{searchParams:Promise<{page?:string}>}){
 const query=await searchParams,raw=Number(query.page||1),pages=Math.ceil(inventory.scenes.length/16),page=Number.isInteger(raw)&&raw>0?Math.min(raw,pages):1;
 const scenes=inventory.scenes.slice((page-1)*16,page*16);
 return <main className={styles.page}><header><Link href="/labs/speaking-questions">‹ 返回所有難度題目</Link> · <Link href="/labs/mission-scene/turns">逐題畫面總覽 →</Link><h1>故事情境圖一覽</h1><p>每個任務各自繪製的完整故事場景，不是選項卡。這裡展示初始情境；回合預覽會按故事狀態切換。靜態插畫不是逐題動畫，不使用麥克風或存檔。</p><nav>{page>1?<Link href={'?page='+(page-1)}>← 上一頁</Link>:<span/>}<strong>{page} / {pages} · {inventory.sceneCount} 個情境</strong>{page<pages?<Link href={'?page='+(page+1)}>下一頁 →</Link>:<span/>}</nav></header><div className={styles.grid}>{scenes.map(scene=><article key={scene.world+scene.id}><small>{scene.world}</small><h2>{scene.title}</h2><MissionPictureClue sceneId={scene.id} level={scene.turns[0].levels[0]}/><p>{scene.turns[0].opening}</p><Link href={'/labs/mission-scene?scene='+encodeURIComponent(scene.id)+'&level='+scene.turns[0].levels[0]}>查看左圖右題與後續回合 →</Link></article>)}</div></main>;
}
