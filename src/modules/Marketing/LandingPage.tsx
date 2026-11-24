import Link from "next/link";
/* eslint-disable @next/next/no-img-element -- Reuse existing local artwork without an extra image-proxy request. */
import styles from "./LandingPage.module.css";

const worlds = [
  {
    name: "Lantern Trail",
    title: "燈籠小徑",
    description: "跟著靈獸探索 40 個故事，從生活單字一路玩到短句。",
    image: "/assets/cultivation/mission-scenes/turn-v2/lantern-lit-exit.webp",
    alt: "一隻提著燈籠的靈獸",
    className: styles.trailArt,
  },
  {
    name: "Sky Palace",
    title: "在仙境，認識新朋友",
    description: "沿著雲間小徑，走進靈獸的故事。觀察線索，幫牠們解決眼前的小難題。",
    image: "/assets/ink-jade-v1/palace-small.webp",
    alt: "A jade palace, bridges and waterfalls above the clouds",
    className: styles.palaceArt,
    comingSoon: true,
  },
  {
    name: "Cloudhaven",
    title: "讓空島，變成小天地",
    description: "探索島嶼、收集材料、搭建自己的家。每一個角落，都能留下你的想法。",
    image: "/assets/ink-jade-v1/island-card.webp",
    alt: "A floating island with green paths, trees and ancient stone ruins",
    className: styles.islandArt,
  },
  {
    name: "My Room",
    title: "回到家，做自己",
    description: "換上喜歡的裝備，佈置舒服的房間，和靈獸朋友一起歇一歇。",
    image: "/assets/ink-jade-v1/room-card.webp",
    alt: "A cozy room with a round window looking over misty mountains",
    className: styles.roomArt,
  },
] as const;

function WayfindingArrow({ down = false }: { down?: boolean }) {
  return <svg className={`${styles.buttonArrow} ${down ? styles.arrowDown : ""}`} width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><path d="M4.5 12h14m-5.5-5.5L18.5 12 13 17.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function PalaceGate() {
  return <svg className={styles.gateIcon} width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true" focusable="false"><path d="M4 12c4.5 0 6-2 7-4h10c1 2 2.5 4 7 4H4Z" fill="currentColor" fillOpacity=".16" /><path d="M4 12c4.5 0 6-2 7-4h10c1 2 2.5 4 7 4H4Zm2 3h20M10 15v12m12-12v12M7 27h18m-11 0v-8h4v8M14 5h4" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export function LandingPage() {
  return (
    <div className={styles.page} lang="zh-Hant">
      <a className={styles.skipLink} href="#main">跳至主要內容</a>

      <header className={styles.header}>
        <Link prefetch={false} className={styles.brand} href="/" aria-label="Skysprig 首頁">
          <img className={styles.brandMark} src="/assets/brand/skysprig-mark.svg" alt="" width="64" height="64" aria-hidden="true" />
          <span className={styles.brandType}>Skysprig<small>雲島冒險記</small></span>
        </Link>
        <nav className={styles.navigation} aria-label="主要導覽">
          <a href="#worlds">探索世界</a>
          <a href="#parents">給家長</a>
          <Link prefetch={false} className={styles.loginLink} href="/login">登入</Link>
          <Link prefetch={false} className={styles.navButton} href="/signup">建立家長帳號</Link>
        </nav>
      </header>

      <main id="main">
        <section className={styles.hero} aria-labelledby="hero-title">
          <img
            className={styles.heroArt}
            src="/assets/ink-jade-v1/palace.webp"
            srcSet="/assets/ink-jade-v1/palace-small.webp 896w, /assets/ink-jade-v1/palace.webp 1672w"
            sizes="(max-width: 760px) 100vw, min(1392px, calc(100vw - 48px))"
            alt=""
            width="1672"
            height="941"
            fetchPriority="high"
            decoding="async"
          />
          <img
            className={styles.heroRiders}
            src="/assets/ink-jade-v1/palace-sword-riders.webp"
            alt=""
            width="1080"
            height="608"
            decoding="async"
          />
          <div className={styles.heroShade} aria-hidden="true" />
          <div className={styles.heroCopy}>
            <h1 id="hero-title">在雲端，<br />遇見新朋友。</h1>
            <p className={styles.heroDescription}>探索空島、幫助靈獸，<br className={styles.desktopBreak} />打造一個屬於自己的小天地。</p>
            <div className={styles.heroActions}>
              <Link prefetch={false} className={styles.primaryButton} href="/play" lang="en"><span className={styles.buttonContent}><PalaceGate /><span>Start playing</span></span><WayfindingArrow /></Link>
              <a className={styles.textLink} href="#worlds">先看看這個世界<WayfindingArrow down /></a>
            </div>
          </div>
        </section>

        <section id="worlds" className={styles.worldSection} aria-labelledby="worlds-title">
          <h2 id="worlds-title" className={styles.sectionHeading}>探索世界</h2>
          <div className={styles.worldGrid}>
            {worlds.map((world) => (
              <article className={styles.worldCard} key={world.name}>
                <div className={`${styles.worldArt} ${world.className}`}>
                  <img src={world.image} alt={world.alt} width="1200" height="675" loading="lazy" decoding="async" />
                </div>
                <div className={styles.worldCopy}>
                  <div className={styles.worldLabel}>
                    <span lang="en">{world.name}</span>
                    {"comingSoon" in world && <span className={styles.comingSoon} lang="en">Coming soon</span>}
                  </div>
                  <h3>{world.title}</h3>
                  <p>{world.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="parents" className={styles.parentSection} aria-labelledby="parents-title">
          <h2 id="parents-title">給家長</h2>
          <p>孩子會在故事和任務裡聽英文、找線索。第一次遊玩時，可以陪孩子熟悉操作。</p>
        </section>
      </main>

      <footer className={styles.footer}>
        <Link prefetch={false} className={styles.footerBrand} href="/"><img src="/assets/brand/skysprig-mark.svg" alt="" width="44" height="44" aria-hidden="true" /><span>Skysprig<small>雲島冒險記</small></span></Link>
        <div><Link prefetch={false} href="/login">家長登入</Link></div>
      </footer>
    </div>
  );
}
