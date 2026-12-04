// 草稿，需人工審閱後才能上線
import { notFound } from "next/navigation";
import { MarketingFooter, MarketingHeader, privacyPolicyVisible } from "@/modules/Marketing/MarketingNavigation";
import { SUPPORT_EMAIL } from "@/modules/Marketing/faq";
import { marketingPageMetadata } from "@/modules/Marketing/seo";
import { PRIVACY_POLICY_APPROVED } from "@/modules/Marketing/site-indexing.mjs";
import landing from "@/modules/Marketing/LandingPage.module.css";
import styles from "@/modules/Marketing/MarketingText.module.css";

export const metadata = marketingPageMetadata("/privacy", "隱私權政策", "了解雲島冒險記處理家長帳號和學習進度的方式。");

export default function PrivacyPage() {
  if (!privacyPolicyVisible()) notFound();

  return (
    <div className={landing.page} lang="zh-Hant">
      <a className={landing.skipLink} href="#main">跳至主要內容</a>
      <MarketingHeader page="privacy" />
      <main id="main" className={styles.main}>
        {!PRIVACY_POLICY_APPROVED && <p className={styles.draft}>草稿，需人工審閱後才能上線</p>}
        <h1>隱私權政策</h1>
        <p>本政策適用於雲島冒險記（Skysprig）。蒐集個人資料的營運者名稱【待確認】。遊戲由成年家長或監護人建立帳號。註冊時請填寫家長的電子郵件。</p>

        <section>
          <h2>蒐集的資料與使用目的</h2>
          <ul>
            <li><strong>家長帳號與登入</strong>。保存電子郵件、帳號識別碼、註冊與驗證時間、遊戲存取狀態及同意紀錄，用於帳號驗證、登入、找回密碼及確認家長已同意遊玩。設定玩家登入名稱時，會另存該名稱及同意紀錄。密碼交由帳號驗證服務處理。登入會使用工作階段 Cookie。用玩家登入名稱登入時，會以連線位址產生雜湊識別值，用於短期限流。</li>
            <li><strong>遊戲與學習進度</strong>。保存角色暱稱和外觀選擇、關卡進度、作答選項與結果、學會或複習過的項目，以及物品、獎勵、房間和島嶼存檔，用於續玩、結算獎勵、安排複習和讓家長查閱學習進度。設計上使用角色暱稱，註冊表單無須填寫孩子的真名、生日或電子郵件。</li>
            <li><strong>服務活動及品質診斷</strong>。相關功能啟用時，帳號會和最後活動時間、遊戲區域、活動日期、特定關卡里程碑及連線或讀取問題連結。連線診斷使用粗略的操作裝置類別，管理員用於排查遊戲問題及查看統計。這套診斷紀錄不含逐筆作答和錄音。正式環境實際啟用範圍【待確認】。</li>
            <li><strong>客服聯絡</strong>。家長主動來信時，會使用寄件地址及信中提供的問題內容回覆與處理。</li>
          </ul>
        </section>

        <section>
          <h2>保存與利用方式</h2>
          <p>線上模式把帳號和進度存放於 Supabase 的帳號驗證服務與資料庫。瀏覽器也可保存登入狀態、設定與部分練習紀錄。舊版的本機進度保留於原瀏覽器。家長主動啟用舊版雲端備份時，備份會隨家長帳號保存。正式站的網站與遊戲伺服器位於 Render 新加坡區，帳號與線上進度資料庫位於 Supabase 日本東京區。帳號、進度與診斷紀錄的保存期限【待確認】。正式資料庫備份頻率與留存期限【待確認】。</p>
          <p>上述資料只用於提供遊戲、帳號管理、安全防護、家長支援與服務診斷。家長可以選擇不建立帳號，仍可瀏覽官網及公告。未提供並驗證電子郵件時，無法以家長帳號登入、使用線上存檔或收取密碼重設信件。</p>
        </section>

        <section>
          <h2>資料提供對象</h2>
          <p>不出售個人資料，也不提供給第三方作廣告、行銷或其他獨立用途。為運作服務，Supabase 受託處理帳號驗證和資料庫，Render 提供網站與遊戲伺服器代管。Supabase Auth 發起信箱驗證與密碼重設信件。實際 SMTP 寄件供應商及其處理地區【待確認】。依法有提供義務時，依規定處理。</p>
        </section>

        <section>
          <h2>口說音訊與家長同意</h2>
          <p>一般遊玩以預錄音檔播放提示。現有受限口說測試將當次音訊經網站伺服器傳送給 OpenAI 評估。遊戲伺服器只在當次請求期間以記憶體處理音訊，沒有寫入原始錄音，因此遊戲端無原始錄音保存期限。OpenAI 音訊保存期限及實際處理地區【待確認】。正式站口說試用啟用狀態與開放對象【待確認】。</p>
          {!PRIVACY_POLICY_APPROVED && (
            <p><strong>流程設計建議（尚未上線）</strong>。首次使用口說功能前，請已驗證身分的家長或監護人在家長專區閱讀音訊用途、接收方、保存期限與處理地區，並主動勾選同意。勾選框預設留空。網頁須在取得同意後才請求麥克風權限，伺服器也須先核對同意紀錄才受理口說請求。僅記錄家長帳號、同意時間與告知版本。家長可以撤回同意，孩子仍可繼續聽音及作答。音訊處理方式有重大變更時，重新取得同意。</p>
          )}
        </section>

        <section>
          <h2>家長如何查詢、更正或刪除</h2>
          <p>家長可在登入後從遊戲的「家長專區 → 學習進度」查看學習摘要。家長或監護人可來信請求查詢或閱覽、製給複製本、補充或更正、停止蒐集、處理或利用，或刪除本人或孩子的個人資料。我們會先確認申請人身分及監護關係，再依法處理。正式的申請驗證、隨帳號一併清除的資料範圍與處理時程【待確認】。</p>
          <p>聯絡信箱 <a className={styles.link} href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>。來信時請說明希望查詢或處理的事項，請勿寄送密碼或孩子的身分證明文件。</p>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
