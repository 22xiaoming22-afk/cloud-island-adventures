import Link from "next/link";
import {useSyncExternalStore} from 'react';
import {practiceMode,selectPracticeMode,subscribePracticeMode} from '../../../outputs/sky-island-preview/rig/practiceMode.mjs';
import styles from "./AdventureHome.module.css";

type Destination = "room" | "settings" | "dashboard" | "cultivation" | "phrases";

export function AdventureHome({ onGo, onSpiritRoom,playerName,onEditHero,directIsland=false,speakingAllowed=false }: { onGo: (screen: Destination) => void; onSpiritRoom: () => void;playerName?:string;onEditHero?:()=>void;directIsland?:boolean;speakingAllowed?:boolean }) {
  const mode=useSyncExternalStore(subscribePracticeMode,()=>practiceMode(speakingAllowed),()=>'phrases' as const);
  const oral=speakingAllowed&&mode==='speaking';
  return <section className={styles.card} aria-label="Main menu">
    <header className={styles.heading}>
      <p>A WORLD ABOVE THE CLOUDS</p>
      <h1>Skysprig</h1>
      {playerName&&<p>Welcome, {playerName}.</p>}
      <p>Help a spirit. Bring a friend home.</p>
    </header>
    {speakingAllowed&&<div className={styles.modeSwitch}>
      <button type="button" role="switch" aria-checked={oral} aria-label="Speaking Adventure / 口說冒險" onClick={()=>selectPracticeMode(oral?'phrases':'speaking',speakingAllowed)}>
        <span className={styles.modeTrack} aria-hidden="true"><i/></span>
        <span>選擇模式 · {oral?'口說冒險':'情境片語'}</span>
      </button>
      <span>{oral?'Explore speaking missions.':'Listen and choose. No microphone.'}</span>
    </div>}
    <div className={styles.portals}>
    <button className={`${styles.palace} ${styles.lanternTrail}`} onClick={()=>onGo('phrases')} aria-label="Lantern Trail · Phrase Adventure">
      <span className={styles.palaceCopy}><strong>Lantern Trail · 燈籠小徑</strong><span>Ten story chapters. Listen, tap a word, and choose. No microphone.</span></span>
    </button>
    {speakingAllowed&&<Link prefetch={false} className={styles.palace} href="/play/sky-palace" onClick={()=>selectPracticeMode('speaking',true)} aria-label="Sky Palace · Speaking Adventure"><span className={styles.palaceCopy}><strong>Sky Palace · 口說冒險</strong><span>Enter the palace and meet a spirit.</span></span></Link>}
    <button className={styles.roomPortal} onClick={onSpiritRoom} aria-label="My Room">
      <span className={styles.roomPicture} aria-hidden="true" />
      <span className={styles.portalCopy}><span><strong>My Room</strong><small>Dress up. Make it yours.</small></span><span className={styles.portalArrow} aria-hidden="true">→</span></span>
    </button>
    {oral?<Link prefetch={false} className={styles.islandPortal} href="/labs/cloudhaven-link?launch=1&path=start" aria-label="First time playing · Cloudhaven">
      <span className={styles.starterPicture} aria-hidden="true"><span className={styles.badge}>START HERE</span></span>
      <span className={styles.portalCopy}><span><strong>First time playing</strong><small>Play with your guide. One step at a time.</small></span><span className={styles.portalArrow} aria-hidden="true">→</span></span>
    </Link>:<button className={styles.islandPortal} onClick={()=>onGo('phrases')} aria-label="First time playing · Sentence adventure"><span className={styles.starterPicture} aria-hidden="true"><span className={styles.badge}>START HERE</span></span><span className={styles.portalCopy}><span><strong>First time playing</strong><small>Listen, choose, and help your friend.</small></span><span className={styles.portalArrow} aria-hidden="true">→</span></span></button>}
    <a className={styles.islandPortal} href={directIsland?'/island/':'/labs/cloudhaven-link?launch=1'} aria-label="Cloudhaven · Enter your island">
      <span className={styles.islandPicture} aria-hidden="true"><span className={styles.badge}>EARLY ACCESS</span></span>
      <span className={styles.portalCopy}><span><strong>Cloudhaven</strong><small>Build a home in the clouds.</small></span><span className={styles.portalArrow} aria-hidden="true">→</span></span>
    </a>
    </div>
    <footer className={styles.footer}><span>Grown-up corner</span><div><Link prefetch={false} href="/">About Skysprig</Link><Link prefetch={false} href="/account">Account</Link>{onEditHero&&<button onClick={onEditHero}>Your hero</button>}<button onClick={() => onGo("settings")}>Settings</button><button onClick={() => onGo("dashboard")}>Parent Dashboard</button></div></footer>
  </section>;
}
