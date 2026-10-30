'use client';
import Link from 'next/link';
import {useState,useSyncExternalStore} from 'react';
import inventory from '@/modules/Cultivation/questionReview.generated.json';
import {CultivationBeastArt} from '@/modules/Cultivation/CultivationBeastArt';
import {MissionStoryArtwork} from '@/modules/Cultivation/MissionStoryArtwork';
import {missionStoryArt,missionStoryAfterArt,STORY_ART_ENTRIES} from '@/modules/Cultivation/missionStoryArt';
import {SpeakingHelp} from '@/modules/Speaking/SpeakingHelp';
import {QuestionReplay} from '@/modules/Speaking/QuestionReplay';
import {supportedSpeakingLevel,type SpeakingLevel} from '@/modules/Speaking/speakingLevels';
import artStyles from '@/modules/Cultivation/MissionStoryArtwork.module.css';
import styles from './scene.module.css';

const manifest='/assets/cultivation/speech-mini-v1/manifest.json';
const worlds:Record<string,string>={all:'全部場景',palace:'Sky Palace',island:'Cloudhaven',cave:'山洞救援',guided:'新手帶學'};
const characters=[...new Map(STORY_ART_ENTRIES.filter(e=>!e.dynamicCharacter).map(e=>[e.character.image,e.character])).values()];
const subscribe=()=>()=>{};
export default function MissionSceneReview(){
 const search=useSyncExternalStore(subscribe,()=>location.search,()=>'');
 return <ScenePreview key={search} search={search}/>;
}
function ScenePreview({search}:{search:string}){
 const query=new URLSearchParams(search),first=inventory.scenes.find(s=>s.id===query.get('scene'))||inventory.scenes[0],requested=Number(query.get('level')||1);
 const initialLevel=(Number.isInteger(requested)&&requested>=1&&requested<=10&&first.turns.some(t=>t.levels.includes(requested))?requested:first.turns[0].levels[0]) as SpeakingLevel;
 const initialIndex=Math.max(0,first.turns.filter(t=>t.levels.includes(initialLevel)).findIndex(t=>t.id===query.get('turn')));
 const [level,setLevel]=useState<SpeakingLevel>(initialLevel),[index,setIndex]=useState(initialIndex),[world,setWorld]=useState('all'),[sceneId,setSceneId]=useState(first.id),[characterImage,setCharacterImage]=useState('');
 const choices=inventory.scenes.filter(s=>(world==='all'||s.world===world)&&s.turns.some(t=>t.levels.includes(level)));
 const quest=choices.find(q=>q.id===sceneId)||choices[0];
 const turns=quest.turns.filter(t=>t.levels.includes(level)),turn=turns[Math.min(index,turns.length-1)];
 const entry=STORY_ART_ENTRIES.find(e=>e.sceneId===quest.id),character=(entry?.dynamicCharacter&&characters.find(c=>c.image===characterImage))||entry?.character;
 const art=missionStoryArt({sceneId:quest.id,turnId:turn.id,character})||missionStoryAfterArt({sceneId:quest.id,turnId:turn.id,character});
 function reset(){setIndex(0);setCharacterImage('');}
 return <main className={`game-shell cultivation-screen ${styles.page}`}>
  <header className={styles.header}><Link href="/labs/speaking-questions">‹ 返回題庫</Link> · <Link href="/labs/mission-scene/turns">逐題畫面總覽 →</Link><div><small>FOR PARENTS · SCENE PREVIEW</small><h1>一張圖，看懂牠遇到的問題。</h1><p>Sky Palace、空島、山洞和新手帶學的完整故事圖。只播放本機錄音，不開麥克風、不使用或改寫孩子的紀錄。</p></div>
   <p>已接上 {STORY_ART_ENTRIES.length} / {inventory.sceneCount} 個場景。尚未完成的場景會明確標示，不以舊圖冒充。</p>
   <div className={styles.controls}>
    <label>區域<select aria-label="區域" value={world} onChange={e=>{setWorld(e.target.value);reset();}}>{Object.entries(worlds).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
    <label>難度<select aria-label="難度" value={level} onChange={e=>{setLevel(Number(e.target.value) as SpeakingLevel);reset();}}>{Array.from({length:10},(_,i)=><option key={i} value={i+1}>Level {i+1}</option>)}</select></label>
    <label>任務<select aria-label="任務" value={quest.id} onChange={e=>{setSceneId(e.target.value);reset();}}>{choices.map(q=><option key={q.id} value={q.id}>{worlds[q.world]} · {q.title}</option>)}</select></label>
    <label>目前回合<select aria-label="目前回合" value={Math.min(index,turns.length-1)} onChange={e=>setIndex(Number(e.target.value))}>{turns.map((row,i)=><option key={row.id} value={i}>{i+1} · {row.prompt}</option>)}</select></label>
    {entry?.dynamicCharacter&&<label>示範靈獸<select aria-label="示範靈獸" value={character?.image||''} onChange={e=>setCharacterImage(e.target.value)}>{characters.map(c=><option key={c.image} value={c.image}>{c.name}</option>)}</select></label>}
   </div>
  </header>
  <section className="cultivation-talk-card">
   <div className={`cultivation-talk-art ${art?artStyles.panel:''}`}>{art?<MissionStoryArtwork sceneId={quest.id} turnId={turn.id} character={character} priority/>:character?<CultivationBeastArt name={character.name} image={character.image} priority/>:<div className={styles.pending}>這個場景的新圖尚未完成。</div>}<div>{character?.name||quest.title}</div></div>
   <div className="cultivation-talk-copy" key={turn.id}><small>HELP YOUR FRIEND · {Math.min(index,turns.length-1)+1} / {turns.length}</small><h1>{turn.prompt}</h1><QuestionReplay text={turn.prompt} manifest={manifest} recordedOnly label="Listen again"/>
    <SpeakingHelp turnId={turn.id} prompt={turn.prompt} hint={turn.models['1']} context={turn.opening} name={character?.name||''} visualPlacement="external" supported={supportedSpeakingLevel(level)} manifest={manifest}/>
    {!art&&<p className={styles.safe}>尚未接上這個回合的新情境圖。</p>}
    <p className={styles.safe}>Preview only · Microphone off</p><details className={styles.note}><summary>家長看設計說明</summary><p>左邊是這一回合的故事場景，不是選項。已解決或物品位置改變的回合使用對應階段圖，不再以中性角色圖代替情節。這些是靜態插畫，不是逐題動畫。照顧任務在此以示意夥伴展示；遊戲內會使用目前的實際夥伴。</p></details>
   </div>
  </section>
 </main>;
}
