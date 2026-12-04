import type { Metadata } from "next";
import Link from "next/link";
import { MarketingFooter, MarketingHeader } from "@/modules/Marketing/MarketingNavigation";
import { SITE_ORIGIN } from "@/modules/Marketing/seo";
import landing from "@/modules/Marketing/LandingPage.module.css";
import styles from "./announcements.module.css";

/* eslint-disable @next/next/no-img-element -- Share the same compressed WebP as the island maps. */
export const metadata: Metadata = {
  title: "遊戲公告",
  description: "查看雲島冒險記的遊戲更新與節日消息。",
  alternates: { canonical: SITE_ORIGIN + "/announcements" },
};

export default function AnnouncementsPage() {
  return (
    <div className={landing.page} lang="zh-Hant">
      <a className={landing.skipLink} href="#main">跳至主要內容</a>
      <MarketingHeader announcements />
      <main id="main" className={styles.main}>
        <h1>遊戲公告</h1>
        <article className={styles.announcement}>
          <div className={styles.copy}>
            <h2>空島和雪島的聖誕樹</h2>
            <p>空島和雪島的中央各放了一棵聖誕樹。帶著靈寵到兩座島走走，找找樹頂的金色星星。</p>
            <Link href="/play" prefetch={false} className={styles.play}>開始冒險 <span aria-hidden="true">→</span></Link>
          </div>
          <div className={styles.art}>
            <img src="/assets/cultivation/christmas-tree-v1.webp" alt="一棵掛著金色星星、暖白燈串和紅色裝飾的聖誕樹" width="520" height="622" decoding="async" />
          </div>
        </article>
      </main>
      <MarketingFooter />
    </div>
  );
}
