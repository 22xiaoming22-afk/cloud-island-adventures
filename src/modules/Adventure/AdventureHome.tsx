import Link from "next/link";
import styles from "./AdventureHome.module.css";

type Destination = "room" | "settings" | "dashboard" | "cultivation";

export function AdventureHome({ onGo, onSpiritRoom,playerName,onEditHero }: { onGo: (screen: Destination) => void; onSpiritRoom: () => void;playerName?:string;onEditHero?:()=>void }) {
  return <section className={styles.card} aria-label="Main menu">
    <header className={styles.heading}>
      <p>A WORLD ABOVE THE CLOUDS</p>
      <h1>Skysprig</h1>
      {playerName&&<p>Welcome, {playerName}.</p>}
      <p>Help a spirit. Bring a friend home.</p>
    </header>
    <div className={styles.portals}>
    <button className={styles.palace} onClick={() => onGo("cultivation")} aria-label="Enter Sky Palace">
      <span className={styles.palaceCopy}><small>FIND A NEW FRIEND</small><strong>Sky Palace</strong><span>A little help. A big adventure.</span><span className={styles.play}>Enter Sky Palace <span aria-hidden="true">→</span></span></span>
    </button>
    <button className={styles.roomPortal} onClick={onSpiritRoom} aria-label="My Room">
      <span className={styles.roomPicture} aria-hidden="true" />
      <span className={styles.portalCopy}><span><strong>My Room</strong><small>Dress up. Make it yours.</small></span><span className={styles.portalArrow} aria-hidden="true">→</span></span>
    </button>
    <Link prefetch={false} className={styles.islandPortal} href="/labs/cloudhaven-link?launch=1&path=start" aria-label="First time playing · Cloudhaven">
      <span className={styles.starterPicture} aria-hidden="true"><span className={styles.badge}>START HERE</span></span>
      <span className={styles.portalCopy}><span><strong>First time playing</strong><small>Play with your guide. One step at a time.</small></span><span className={styles.portalArrow} aria-hidden="true">→</span></span>
    </Link>
    <Link prefetch={false} className={styles.islandPortal} href="/labs/cloudhaven-link?launch=1" aria-label="Cloudhaven · Choose a save">
      <span className={styles.islandPicture} aria-hidden="true"><span className={styles.badge}>EARLY ACCESS</span></span>
      <span className={styles.portalCopy}><span><strong>Cloudhaven</strong><small>Build a home in the clouds.</small></span><span className={styles.portalArrow} aria-hidden="true">→</span></span>
    </Link>
    </div>
    <footer className={styles.footer}><span>Grown-up corner</span><div><Link prefetch={false} href="/">About Skysprig</Link><Link prefetch={false} href="/account">Account</Link>{onEditHero&&<button onClick={onEditHero}>Your hero</button>}<button onClick={() => onGo("settings")}>Settings</button><button onClick={() => onGo("dashboard")}>Parent Dashboard</button></div></footer>
  </section>;
}
