import Link from "next/link";
/* eslint-disable @next/next/no-img-element -- Reuse existing local artwork without an extra image-proxy request. */
import styles from "./LandingPage.module.css";

const worldNames: Partial<Record<string, string>> = {
  "Lantern Trail": "燈籠小徑",
  Cloudhaven: "雲島",
  "My Room": "我的房間",
};

const worlds = [
  {
    name: "Lantern Trail",
    title: "跟著燈籠找線索",
    description: "跟著靈寵探索 40 個故事，從生活單字一路玩到短句。",
    image: "/assets/cultivation/mission-scenes/turn-v2/lantern-lit-exit.webp",
    alt: "一隻提著燈籠的靈寵",
    className: styles.trailArt,
  },
  {
    name: "Cloudhaven",
    title: "讓空島，變成小天地",
    description: "探索島嶼、收集材料、蓋自己的家，晚上守護村莊、挑戰洞穴裡的 Boss。",
    image: "/assets/ink-jade-v1/island-card.webp",
    alt: "A floating island with green paths, trees and ancient stone ruins",
    className: styles.islandArt,
  },
  {
    name: "My Room",
    title: "回到家，做自己",
    description: "換上喜歡的裝備，佈置舒服的房間，和靈寵朋友一起歇一歇。",
    image: "/assets/ink-jade-v1/room-card.webp",
    alt: "A cozy room with a round window looking over misty mountains",
    className: styles.roomArt,
  },
  {
    name: "Sky Palace",
    title: "在仙境，認識新朋友",
    description: "沿著雲間小徑，走進靈寵的故事。觀察線索，幫牠們解決眼前的小難題。",
    image: "/assets/ink-jade-v1/palace-small.webp",
    alt: "A jade palace, bridges and waterfalls above the clouds",
    className: styles.palaceArt,
    comingSoon: true,
  },
] as const;

const gameplayImages = [
  { src: "/assets/ink-jade-v1/gameplay/cloudhaven.webp", alt: "玩家和靈寵站在空島的木屋旁，周圍有池塘和草地。" },
  { src: "/assets/ink-jade-v1/gameplay/big-rock-cave.webp", alt: "角色走進岩石洞穴，前方有怪物和發光的水晶。" },
  { src: "/assets/ink-jade-v1/gameplay/lantern-trail-v2.webp", alt: "燈籠小徑的聽音找圖，選項是故事書、鉛筆和背包。" },
  { src: "/assets/ink-jade-v1/gameplay/my-room.webp", alt: "穿著藍白外衣的角色和靈寵一起站在佈置好的房間裡。" },
] as const;

const gameplayFeatures = [
  {
    world: "Cloudhaven",
    title: "白天蓋木屋，晚上守村莊",
    description: "在空島找木材和石頭，把材料變成自己的家。準備好了，就開啟夜晚守住村莊，或帶著裝備走進洞穴看看。",
    image: { src: "/assets/ink-jade-v1/gameplay/feature-island.webp", alt: "空島木屋和建造選單。" },
  },
  {
    world: "Lantern Trail",
    title: "聽懂一句話，幫朋友解開線索",
    description: "在 40 個故事裡，孩子先聽英文選圖片，再讀單字和短句。遇到不熟的字，可以按喇叭再聽一次。",
    image: { src: "/assets/ink-jade-v1/gameplay/feature-lantern-v2.webp", alt: "燈籠小徑答對後，背包選項亮起，可以繼續下一題。" },
  },
  {
    world: "My Room",
    title: "替角色換裝，佈置自己的房間",
    description: "挑一套喜歡的衣服，再決定茶桌和燈籠要放哪裡。帶回家的靈寵也能在房間裡陪伴孩子。",
    image: { src: "/assets/ink-jade-v1/gameplay/feature-room.webp", alt: "靠近觀看角色的服裝與房間裡的家具。" },
  },
  {
    label: "洞穴探險",
    title: "打倒小怪，挑戰 Boss",
    description: "帶著裝備走進洞穴，一路打倒小怪，最後挑戰 Crystal King。",
    image: gameplayImages[1],
  },
  {
    label: "靈寵",
    title: "60 多隻靈寵等你結識",
    description: "雲狐、月兔、桃熊貓都在冒險裡等你。幫牠們解決難題，有些就會成為你的夥伴，陪你探索空島，也能在房間裡作伴。",
    image: gameplayImages[0],
  },
] as const;

const learningFeatures = [
  { title: "零基礎也能玩", description: "從聽單字、看圖片開始，熟悉後再讀短句。" },
  { title: "學過的字會再遇見", description: "找材料、幫靈寵、佈置房間時，會再遇到熟悉的英文。答錯時可以看提示再試一次。" },
  { title: "從聽懂到讀出新單字", description: "先聽懂，再跟著錄音開口讀。用自然發音練習自己讀出新單字。" },
  { title: "用英文完成任務", description: "聽懂線索，選出需要的物品，幫靈寵解決眼前的難題。" },
] as const;

const frequentlyAskedQuestions = [
  {
    question: "孩子完全不會英文，可以玩嗎？",
    answer: "可以。遊戲從聽單字、看圖開始，不需要先會字母或拼字。建議從燈籠小徑第 1 關開始玩。",
  },
  {
    question: "適合幾歲的孩子？",
    answer: "建議 4–10 歲。識字前的孩子可以先玩聽力的部分，會認字的孩子可以挑戰讀單字和拼字。",
  },
  {
    question: "孩子學得會拼單字嗎？",
    answer: "遊戲先帶孩子聽懂、讀懂單字，等讀得熟了，再慢慢練拼字。這也是歐美孩子學英文的順序：先會聽和讀，再學拼寫。",
  },
  {
    question: "真的不用背單字嗎？",
    answer: "不用。學過的字會在撿材料、幫靈寵、佈置房間時一再出現。遇到不熟的字，可以再聽一次，答錯時也能看提示重試。",
  },
  {
    question: "會有打怪的內容，適合小朋友嗎？",
    answer: "戰鬥是可愛的卡通風格，沒有血腥畫面。孩子打倒小怪、挑戰 Boss，是為了守護村莊和幫助靈寵。",
  },
  {
    question: "每天要玩多久？",
    answer: "建議每天 15–30 分鐘。可以每天玩一點，玩到一關或一段故事結束時休息。",
  },
  {
    question: "家長看得到孩子學了什麼嗎？",
    answer: "可以。在遊戲主選單打開「家長專區」的「學習進度」，就能看到孩子答對了多少題練習。",
  },
  {
    question: "可以用什麼裝置玩？",
    answer: "電腦、平板的瀏覽器都可以玩。",
  },
  {
    question: "遊戲裡有廣告或課金嗎？",
    answer: "沒有廣告。遊戲幣只能在遊戲裡賺，不能用真錢購買。",
  },
] as const;

function WorldName({ name }: { name: string }) {
  const chineseName = worldNames[name];
  return <><span lang="en">{name}</span>{chineseName && <span> · {chineseName}</span>}</>;
}

function GameplayImage({src,alt}: {src:string;alt:string}) {
  return <img className={styles.gameplayImage} src={src} alt={alt} width="1152" height="648" loading="lazy" decoding="async" />;
}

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
            <h1 id="hero-title">在雲端冒險，<br />英文自然學會。</h1>
            <p className={styles.heroDescription}>打敗怪物、探索空島、結識靈寵。<br />學過的單字會在冒險裡一再出現，零基礎也能跟上。</p>
            <div className={styles.heroActions}>
              <Link prefetch={false} className={styles.primaryButton} href="/play"><span className={styles.buttonContent}><PalaceGate /><span>開始冒險</span></span><WayfindingArrow /></Link>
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
                  <img src={world.image} alt={world.alt} loading="lazy" decoding="async" />
                </div>
                <div className={styles.worldCopy}>
                  <div className={styles.worldLabel}>
                    <div><WorldName name={world.name} /></div>
                    {"comingSoon" in world && <span className={styles.comingSoon} lang="en">Coming soon</span>}
                  </div>
                  <h3>{world.title}</h3>
                  <p>{world.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="learn" className={styles.gameplaySection} aria-labelledby="learn-title">
          <h2 id="learn-title" className={styles.gameplayHeading}>為什麼孩子學得會</h2>
          <div className={styles.learningGrid}>
            {learningFeatures.map(({ title, description }) => (
              <article className={styles.learningItem} key={title}>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="features" className={styles.gameplaySection} aria-labelledby="features-title">
          <h2 id="features-title" className={styles.gameplayHeading}>遊戲特色</h2>
          <div className={styles.featureList}>
            {gameplayFeatures.map((feature) => (
              <article key={feature.title} className={styles.feature}>
                <GameplayImage {...feature.image} />
                <div className={styles.featureCopy}>
                  <p className={styles.featureLabel}>{"world" in feature ? <WorldName name={feature.world} /> : feature.label}</p>
                  <h3>{feature.title}</h3>
                  <p className={styles.featureDescription}>{feature.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="screenshots" className={styles.gameplaySection} aria-labelledby="screenshots-title">
          <h2 id="screenshots-title" className={styles.gameplayHeading}>遊戲截圖</h2>
          <div className={styles.screenshotGrid}>
            {gameplayImages.map((image) => <GameplayImage key={image.src} {...image} />)}
          </div>
        </section>

        <section id="parents" className={styles.parentSection} aria-labelledby="parents-title">
          <h2 id="parents-title">給家長</h2>
          <p>孩子會在故事和任務裡聽英文、找線索。第一次遊玩時，可以陪孩子熟悉操作。</p>
        </section>

        <section id="faq" className={styles.gameplaySection} aria-labelledby="faq-title">
          <h2 id="faq-title" className={styles.gameplayHeading}>常見問題</h2>
          <div className={styles.faqList}>
            {frequentlyAskedQuestions.map(({ question, answer }) => (
              <details key={question} className={styles.faqItem}>
                <summary>Q：{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <Link prefetch={false} className={styles.footerBrand} href="/"><img src="/assets/brand/skysprig-mark.svg" alt="" width="44" height="44" aria-hidden="true" /><span>Skysprig<small>雲島冒險記</small></span></Link>
        <div><Link prefetch={false} href="/login">家長登入</Link></div>
      </footer>
    </div>
  );
}
