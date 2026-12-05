import Link from "next/link";
import { MarketingFooter, MarketingHeader } from "@/modules/Marketing/MarketingNavigation";
import { marketingPageMetadata, SITE_DESCRIPTION } from "@/modules/Marketing/seo";
import landing from "@/modules/Marketing/LandingPage.module.css";
import styles from "@/modules/Marketing/MarketingText.module.css";

export const metadata = marketingPageMetadata("/about", "遊戲介紹", SITE_DESCRIPTION);

export default function AboutPage() {
  return (
    <div className={landing.page} lang="zh-Hant">
      <a className={landing.skipLink} href="#main">跳至主要內容</a>
      <MarketingHeader page="about" />
      <main id="main" className={styles.main}>
        <h1>認識雲島冒險記</h1>
        <p>雲島冒險記是一款適合 4–10 歲孩子的網頁英文冒險遊戲。從聽單字、看圖片開始，跟著故事練習讀單字和短句。</p>
        <section>
          <h2>燈籠小徑 <span lang="en">Lantern Trail</span></h2>
          <p>跟著靈寵探索 50 個故事。聽懂英文線索、選出合適的圖片，用學過的字幫朋友解決難題。</p>
        </section>
        <section>
          <h2>雲島 <span lang="en">Cloudhaven</span></h2>
          <p>探索島嶼、撿材料、蓋自己的家。天黑後可以守護村莊，也可以去洞穴或雪島探險。</p>
        </section>
        <section>
          <h2>我的房間 <span lang="en">My Room</span></h2>
          <p>替角色換裝、佈置房間，帶靈寵回家作伴。</p>
        </section>
        <section>
          <h2>遊戲幣可以買嗎？</h2>
          <p>遊戲幣只能在冒險中取得，不能用真錢購買。</p>
        </section>
        <div className={styles.actions}>
          <Link className={styles.link} href="/play">開始冒險</Link>
          <Link className={styles.link} href="/#faq">常見問題</Link>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
