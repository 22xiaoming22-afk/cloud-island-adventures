import Link from "next/link";
import { SUPPORT_EMAIL } from "./faq";
import { PRIVACY_POLICY_APPROVED } from "./site-indexing.mjs";
/* eslint-disable @next/next/no-img-element -- Load the existing local logo directly. */
import styles from "./LandingPage.module.css";

export function privacyPolicyVisible(): boolean {
  return PRIVACY_POLICY_APPROVED || process.env.NODE_ENV === "development";
}

export function MarketingHeader({ page = "home" }: { page?: "home" | "announcements" | "about" | "privacy" }) {
  return (
    <header className={styles.header}>
      <Link prefetch={false} className={styles.brand} href="/" aria-label="Skysprig 首頁">
        <img className={styles.brandMark} src="/assets/brand/skysprig-mark.svg" alt="" width="64" height="64" aria-hidden="true" />
        <span className={styles.brandType}>Skysprig<small>雲島冒險記</small></span>
      </Link>
      <nav className={styles.navigation} aria-label="主要導覽">
        <Link prefetch={false} href={page === "home" ? "#worlds" : "/#worlds"}>探索世界</Link>
        <Link prefetch={false} href="/announcements" aria-current={page === "announcements" ? "page" : undefined}>遊戲公告</Link>
        <Link prefetch={false} className={styles.loginLink} href="/login">登入</Link>
        <Link prefetch={false} className={styles.navButton} href="/signup">建立家長帳號</Link>
      </nav>
    </header>
  );
}

export function MarketingFooter() {
  return (
    <footer className={styles.footer}>
      <Link prefetch={false} className={styles.footerBrand} href="/"><img src="/assets/brand/skysprig-mark.svg" alt="" width="44" height="44" aria-hidden="true" /><span>Skysprig<small>雲島冒險記</small></span></Link>
      <div>
        <Link prefetch={false} href="/about">遊戲介紹</Link>
        <Link prefetch={false} href="/#faq">常見問題</Link>
        <Link prefetch={false} href="/announcements">遊戲公告</Link>
        {privacyPolicyVisible() && <Link prefetch={false} href="/privacy">隱私權政策</Link>}
        <Link prefetch={false} href="/login">家長登入</Link>
        <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
      </div>
    </footer>
  );
}
