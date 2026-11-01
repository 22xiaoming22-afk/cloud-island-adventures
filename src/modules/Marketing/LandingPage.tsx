import Link from "next/link";
/* eslint-disable @next/next/no-img-element -- Reuse existing local artwork without an extra image-proxy request. */
import styles from "./LandingPage.module.css";

const worlds = [
  {
    number: "01",
    name: "Sky Palace",
    title: "在仙境，認識新朋友",
    description: "沿著雲間小徑，走進靈獸的故事。觀察線索，幫牠們解決眼前的小難題。",
    image: "/assets/cultivation/sky-palace-hero.png",
    alt: "A jade palace, bridges and waterfalls above the clouds",
    className: styles.palaceArt,
  },
  {
    number: "02",
    name: "Cloudhaven",
    title: "讓空島，變成小天地",
    description: "探索島嶼、收集材料、搭建自己的家。每一個角落，都能留下你的想法。",
    image: "/assets/cultivation/sky-island-v2.png",
    alt: "A floating island with green paths, trees and ancient stone ruins",
    className: styles.islandArt,
  },
  {
    number: "03",
    name: "My Room",
    title: "回到家，做自己",
    description: "換上喜歡的裝備，佈置舒服的房間，和靈獸朋友一起歇一歇。",
    image: "/assets/room/layout-studies/jade-furnished-v1.png",
    alt: "A cozy room with a round window looking over misty mountains",
    className: styles.roomArt,
  },
] as const;

export function LandingPage() {
  return (
    <div className={styles.page} lang="zh-Hant">
      <a className={styles.skipLink} href="#main">跳至主要內容</a>

      <header className={styles.header}>
        <Link prefetch={false} className={styles.brand} href="/" aria-label="Skysprig 首頁">
          <span className={styles.brandMark} aria-hidden="true"><span /></span>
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
            src="/assets/cultivation/sky-palace-hero.png"
            alt=""
            width="1672"
            height="941"
            fetchPriority="high"
            decoding="async"
          />
          <div className={styles.heroShade} aria-hidden="true" />
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}><span aria-hidden="true" />A LITTLE WORLD, A BIG ADVENTURE</p>
            <p className={styles.previewLabel}>受邀預覽 · 適合家長陪同探索</p>
            <h1 id="hero-title">在雲端，<br />遇見新朋友。</h1>
            <p className={styles.heroDescription}>探索空島、幫助靈獸，<br className={styles.desktopBreak} />打造一個屬於自己的小天地。</p>
            <div className={styles.heroActions}>
              <Link prefetch={false} className={styles.primaryButton} href="/play" lang="en">Start playing<span aria-hidden="true">↗</span></Link>
              <a className={styles.textLink} href="#worlds">先看看這個世界<span aria-hidden="true">↓</span></a>
            </div>
            <p className={styles.heroNote}>目前採邀請制；線上即時口說尚未開放。</p>
          </div>
          <div className={styles.heroCaption} aria-hidden="true"><span>SKY PALACE</span><i />每一段故事，都從好奇開始。</div>
        </section>

        <div className={styles.promiseBar} aria-label="冒險特色">
          <p><span>Explore</span>發現新地方</p>
          <i aria-hidden="true" />
          <p><span>Befriend</span>認識靈獸朋友</p>
          <i aria-hidden="true" />
          <p><span>Create</span>創造自己的家</p>
        </div>

        <section id="worlds" className={styles.worldSection} aria-labelledby="worlds-title">
          <div className={styles.sectionHeading}>
            <div><p className={styles.sectionEyebrow}>THE WORLD OF SKYSPRIG</p><h2 id="worlds-title">小小世界，<br />有好多值得發現的事。</h2></div>
            <p className={styles.sectionIntroduction}>從仙宮走到空島，再回到溫暖的房間。<br />冒險，也可以有自己的步調。</p>
          </div>
          <div className={styles.worldGrid}>
            {worlds.map((world) => (
              <article className={styles.worldCard} key={world.name}>
                <div className={`${styles.worldArt} ${world.className}`}>
                  <img src={world.image} alt={world.alt} width="1200" height="675" loading="lazy" decoding="async" />
                  <span className={styles.worldNumber}>{world.number}</span>
                </div>
                <div className={styles.worldCopy}>
                  <p lang="en">{world.name}</p>
                  <h3>{world.title}</h3>
                  <p>{world.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.friendSection} aria-labelledby="friend-title">
          <div className={styles.friendArt}>
            <img src="/assets/cultivation/starter-guide-entry-v1.png" alt="A friendly white cloud fox waiting beside a garden path" width="2172" height="724" loading="lazy" decoding="async" />
            <span className={styles.friendCaption} lang="en">A new friend is waiting.</span>
          </div>
          <div className={styles.friendCopy}>
            <p className={styles.sectionEyebrow}>SMALL STEPS, REAL DISCOVERIES</p>
            <h2 id="friend-title">不用急著變厲害。<br />先勇敢地試一試。</h2>
            <p>聽聽朋友的故事，找找身邊的線索。幫忙修好一件小事，或替自己的家多添一盞燈，都是冒險的一部分。</p>
            <Link prefetch={false} className={styles.outlineButton} href="/play" lang="en">Meet your world<span aria-hidden="true">→</span></Link>
          </div>
        </section>

        <section id="parents" className={styles.parentSection} aria-labelledby="parents-title">
          <div className={styles.parentIntroduction}>
            <p className={styles.sectionEyebrow}>FOR GROWN-UPS</p>
            <h2 id="parents-title">給家長：<br />一起開始，慢慢探索。</h2>
            <p>這是一個以冒險為主的世界，英文自然出現在故事與任務中。第一次進入時，請陪孩子一起認識操作與存檔。</p>
            <Link prefetch={false} className={styles.textLink} href="/signup">建立家長帳號<span aria-hidden="true">→</span></Link>
          </div>
          <div className={styles.previewPanel}>
            <p className={styles.panelLabel}>目前預覽範圍</p>
            <dl>
              <div><dt>邀請制預覽</dt><dd>遊戲仍在調整，進入需完成家長登入與邀請資格驗證；註冊不等於已取得遊玩資格。</dd></div>
              <div><dt>線上即時口說未開放</dt><dd>目前尚不能完成需要即時口說判讀的任務；固定示範錄音仍可播放。</dd></div>
              <div><dt>進度保存在這個瀏覽器</dt><dd>目前沒有雲端存檔或跨裝置同步。請勿清除網站資料，並由家長定期匯出備份。</dd></div>
            </dl>
          </div>
        </section>

        <section className={styles.lastCall} aria-labelledby="start-title">
          <div><p className={styles.sectionEyebrow}>YOUR NEXT LITTLE ADVENTURE</p><h2 id="start-title">準備好，出發看看？</h2><p>已有邀請資格，就從這裡進入你的世界。</p></div>
          <Link prefetch={false} className={styles.primaryButton} href="/play" lang="en">Start playing<span aria-hidden="true">↗</span></Link>
        </section>
      </main>

      <footer className={styles.footer}>
        <Link prefetch={false} className={styles.footerBrand} href="/">Skysprig<span>雲島冒險記</span></Link>
        <p>受邀預覽中，尚非完整公開營運版本。</p>
        <div><a href="#parents">預覽說明</a><Link prefetch={false} href="/login">家長登入</Link></div>
      </footer>
    </div>
  );
}
