import Link from "next/link";
import {useSyncExternalStore} from 'react';
import {practiceMode,selectPracticeMode,subscribePracticeMode} from '../../../outputs/sky-island-preview/rig/practiceMode.mjs';
import styles from "./AdventureHome.module.css";
import {bilingual,ChineseHintsSwitch} from "./ChineseHints";

type Destination = "room" | "settings" | "dashboard" | "cultivation" | "phrases";

function PortalLabel({title,description,zhTitle,zhDescription,chinese}:{title:string;description:string;zhTitle:string;zhDescription:string;chinese:boolean}) {
  return <span className={styles.menuCopy}><span><strong>{bilingual(chinese,title,zhTitle)}</strong><small>{bilingual(chinese,description,zhDescription)}</small></span><span className={styles.menuArrow} aria-hidden="true">→</span></span>;
}

export function AdventureHome({ onGo, onSpiritRoom,playerName,accountId,directIsland=false,speakingAllowed=false,chinese=false,onChineseChange }: { onGo: (screen: Destination) => void; onSpiritRoom: () => void;playerName?:string;accountId?:string;directIsland?:boolean;speakingAllowed?:boolean;chinese?:boolean;onChineseChange?:(next:boolean)=>void }) {
  const t=(en:string,zh:string)=>bilingual(chinese,en,zh);
  const label=(en:string,zh:string)=>chinese?en+' · '+zh:en;
  const mode=useSyncExternalStore(subscribePracticeMode,()=>practiceMode(speakingAllowed,undefined,accountId),()=>'phrases' as const);
  const oral=speakingAllowed&&mode==='speaking';
  return <section className={styles.card} aria-label="Main menu">
    <header className={styles.heading}>
      <p>{t('A WORLD ABOVE THE CLOUDS','雲上的冒險世界')}</p>
      <h1>Skysprig</h1>
      {playerName&&<p>{t('Welcome, '+playerName+'.','歡迎回來，'+playerName+'。')}</p>}
      <p>{t('Help a spirit. Bring a friend home.','幫助靈獸，帶朋友回家。')}</p>
    </header>
    {onChineseChange&&<div className={styles.modeSwitch}><ChineseHintsSwitch enabled={chinese} onChange={onChineseChange}/></div>}
    <button type="button" className={`${styles.menuPortal} ${styles.trailFeature}`} onClick={()=>onGo('phrases')} aria-label={label('Lantern Trail · Phrase Adventure','燈籠小徑')}>
      <span className={styles.trailPicture} aria-hidden="true" />
      <span className={styles.trailCopy}>
        <span className={styles.trailEyebrow}>{t('STORY ADVENTURE','故事冒險')}</span>
        <strong>Lantern Trail</strong>{chinese&&<span className={styles.trailChinese} lang="zh-Hant">燈籠小徑</span>}
        <small>{t('50 stories, from first words to short sentences.','50 個故事，從生活單字學到短句。')}</small>
        <span className={styles.trailAction}>{t('Explore stories','開始探索')} <span aria-hidden="true">→</span></span>
      </span>
    </button>
    <section className={styles.otherAdventures} aria-labelledby="more-places-title">
      <h2 id="more-places-title">{t('More places to explore','更多冒險地點')}</h2>
      <div className={styles.placeGrid}>
        <a className={styles.menuPortal} href={directIsland?'/island/':'/labs/cloudhaven-link?launch=1'} aria-label={label('Cloudhaven · Enter your island','雲島')}>
          <span className={`${styles.placePicture} ${styles.cloudArt}`} aria-hidden="true" />
          <PortalLabel chinese={chinese} title="Cloudhaven" zhTitle="雲島" description="Explore and build your island." zhDescription="探索雲島，打造自己的家。" />
        </a>
        <button type="button" className={styles.menuPortal} onClick={onSpiritRoom} aria-label={label('My Room','我的房間')}>
          <span className={`${styles.placePicture} ${styles.roomArt}`} aria-hidden="true" />
          <PortalLabel chinese={chinese} title="My Room" zhTitle="我的房間" description="Dress up and decorate." zhDescription="換裝、布置你的房間。" />
        </button>
        {oral?<Link prefetch={false} className={styles.menuPortal} href="/labs/cloudhaven-link?launch=1&path=start" aria-label="First time playing · Cloudhaven">
          <span className={`${styles.placePicture} ${styles.guideArt}`} aria-hidden="true" />
          <PortalLabel chinese={chinese} title="First time playing" zhTitle="新手引導" description="Follow your guide, one step at a time." zhDescription="跟著嚮導一步一步玩。" />
        </Link>:<button type="button" className={styles.menuPortal} onClick={()=>onGo('phrases')} aria-label="First time playing · Sentence adventure">
          <span className={`${styles.placePicture} ${styles.guideArt}`} aria-hidden="true" />
          <PortalLabel chinese={chinese} title="First time playing" zhTitle="新手引導" description="Listen, choose, and help a friend." zhDescription="聽一聽、選一選，幫助朋友。" />
        </button>}
      </div>
    </section>
    {speakingAllowed&&<section className={styles.privateArea} aria-label="Sky Palace and practice settings">
      <Link prefetch={false} className={`${styles.menuPortal} ${styles.palaceRow}`} href="/play/sky-palace" onClick={()=>selectPracticeMode('speaking',true,undefined,accountId)} aria-label="Sky Palace · Speaking Adventure">
        <span className={`${styles.placePicture} ${styles.palaceArt}`} aria-hidden="true" />
        <PortalLabel chinese={chinese} title="Sky Palace" zhTitle="口說冒險" description="Enter the palace and meet a spirit." zhDescription="走進天宮，認識一隻靈獸。" />
      </Link>
      <div className={styles.modeSwitch}>
        <button type="button" role="switch" aria-checked={oral} aria-label="Speaking Adventure / 口說冒險" onClick={()=>selectPracticeMode(oral?'phrases':'speaking',speakingAllowed,undefined,accountId)}>
          <span className={styles.modeTrack} aria-hidden="true"><i/></span>
          <span>{t(oral?'Speaking mode':'Phrase mode',oral?'口說冒險':'情境片語')}</span>
        </button>
      </div>
    </section>}
    <footer className={styles.footer}>
      <button type="button" onClick={() => onGo("settings")}>{t('Settings','設定')}</button>
      <details className={styles.parentMenu}>
        <summary>{t('For parents','家長專區')}</summary>
        <div><Link prefetch={false} href="/account">{t('Account','帳號設定')}</Link><button type="button" onClick={() => onGo("dashboard")}>{t('Parent Dashboard','學習進度')}</button></div>
      </details>
    </footer>
  </section>;
}
