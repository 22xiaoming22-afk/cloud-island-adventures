import { notFound } from "next/navigation";
import { MarketingFooter, MarketingHeader, privacyPolicyVisible } from "@/modules/Marketing/MarketingNavigation";
import { SUPPORT_EMAIL } from "@/modules/Marketing/faq";
import { marketingPageMetadata } from "@/modules/Marketing/seo";
import { PRIVACY_POLICY_APPROVED } from "@/modules/Marketing/site-indexing.mjs";
import landing from "@/modules/Marketing/LandingPage.module.css";
import styles from "@/modules/Marketing/MarketingText.module.css";

export const metadata = marketingPageMetadata("/privacy", "隱私權政策", "了解雲島冒險記如何使用家長帳號、保存遊戲進度，以及如何申請刪除資料。");

export default function PrivacyPage() {
  if (!privacyPolicyVisible()) notFound();
  return (
    <div className={landing.page} lang="zh-Hant">
      <a className={landing.skipLink} href="#main">跳至主要內容</a>
      <MarketingHeader page="privacy" />
      <main id="main" className={styles.main}>
        {!PRIVACY_POLICY_APPROVED && <p className={styles.draft}>草稿，需人工審閱後才能上線</p>}
        <h1>隱私權政策</h1>
        <p>營運者：雲島冒險記</p>
        <p>最後更新日期：<time dateTime="2026-12-05">2026 年 12 月 5 日</time></p>
        <p>請由成年家長或監護人使用自己的電子郵件建立帳號。孩子使用角色暱稱，不必提供真名、生日、學校、照片或電子郵件。不提供電子郵件就無法建立帳號，但仍可瀏覽官網與公告。</p>
        <section>
          <h2>我們使用哪些資料？</h2>
          <ul>
            <li><strong>家長帳號：</strong>電子郵件、帳號識別碼、註冊與驗證時間、遊戲資格及同意紀錄，用於登入、找回密碼和管理權限。選用玩家登入名稱時也會保存該名稱。登入會使用 Cookie；為避免反覆猜密碼，系統會將連線位址轉成雜湊值，短暫用於限制登入次數。</li>
            <li><strong>遊戲與學習：</strong>角色暱稱、外觀、關卡、作答結果、單字複習、物品、房間與島嶼進度，用於續玩、發獎勵、安排複習，以及讓家長查看學習摘要。</li>
            <li><strong>活動與診斷：</strong>啟用營運紀錄時，系統會記錄帳號的活動日期、最後活動時間與遊戲區域。關卡里程碑、重試、載入過慢、斷線與存檔錯誤等每日統計也可能連結帳號，並區分粗略的裝置類型。這些不是匿名資料；不包含逐題答案或錄音，也不用於廣告追蹤。</li>
            <li><strong>客服：</strong>家長主動聯絡時，我們使用寄件地址和來信內容處理問題。</li>
          </ul>
        </section>
        <section>
          <h2>遊玩時間統計</h2>
          <p>這項統計預設開啟，協助我們調整關卡長度和遊戲節奏。家長可以到「帳號設定 → 遊玩時間統計」關閉或重新開啟。關閉後仍可玩遊戲，所有裝置都停止記錄，並清除這個帳號已有的遊玩時間統計。</p>
          <p>遊戲約每十秒估計一次有效遊玩時間。切到背景、遊戲暫停或連續 90 秒沒有操作時停止計時。連續 30 分鐘沒有有效遊玩，或跨過台灣午夜，下一次遊玩另算一次。我們計算每次遊玩的時長區間，以及燈籠小徑、雲島、My Room 和其他場景的時間比例。不記錄個別點擊、移動路線、裝置定位、錄音或逐字稿，也不用於廣告。</p>
          <p>近期紀錄會與帳號識別碼連結，以免多裝置重複計時，並供家長申請刪除。按台灣日期保留最近 30 天，每日清理。對於從註冊起即有完整統計的新帳號，另保留遊玩次數直到第一次使用遊戲幣購買 My Room 物品、關閉統計或刪除帳號。首購當天的次數統計也保留最近 30 天。營運後台只向管理員顯示彙總數字，不列出個別孩子的姓名或遊玩時間表。</p>
        </section>
        <section>
          <h2>資料存在哪裡？</h2>
          <p>家長帳號與線上遊戲進度的主要資料庫位於 Supabase 日本東京區；網站與遊戲連線經由 Render 新加坡區的伺服器處理。東京是主要資料庫所在地，不代表所有資料都只在日本處理。</p>
          <p>Supabase Auth 發起帳號驗證信與密碼重設信，由 Resend 寄到家長信箱。依 Resend 的資料處理說明，郵件資料主要在美國處理，信件內容與投遞紀錄存放在美國。寄信伺服器的發送區域與資料保存地點是兩回事。加密的遊戲存檔備份存放於 Cloudflare R2 歐盟區。我們不販售個人資料，也不提供給第三方作廣告行銷。</p>
        </section>
        <section>
          <h2>帳號、進度和備份各留多久？</h2>
          <ul>
            <li><strong>帳號和線上進度：</strong>在帳號存續期間保存，供家長和孩子繼續使用。沒有設定「幾天沒玩就自動刪檔」。家長可以申請刪除。</li>
            <li><strong>每日診斷與關卡統計：</strong>保留最近 30 個台灣日曆日；系統在寫入新事件時清理較舊的資料，不是到第 30 天午夜立即清空。帳號的最後活動時間和遊戲存檔不適用這個 30 天規則。</li>
            <li><strong>災難復原備份：</strong>每天排程一次，將東京資料庫中指定的存檔、進度與獎勵等資料加密，傳到私人備份空間，並讀回核對。這不是整個資料庫的備份。每份存入 Cloudflare R2 的每日輪替備份自建立起滿 30 天到期，通常在到期後 24 小時內自動刪除。刪除線上資料不會立即抹去已存在的備份；30 天從各份備份建立時計算，不是從家長提出刪除申請時計算。這項規則只適用於每日輪替備份，不涵蓋另行匯出的手動副本。</li>
            <li><strong>裝置上的資料：</strong>設定、部分練習紀錄及舊版本機存檔可能留在原瀏覽器。刪除線上帳號不會遠端清除裝置；如有需要，可來信詢問如何移除。</li>
          </ul>
        </section>
        <section>
          <h2>聽力現在可用；一般玩家的口說功能之後上線</h2>
          <p>一般家庭帳號的兒童目前只開放聽力，不開放錄音。取得口說幣不會開啟麥克風，也不會取得錄音判題權限。點喇叭、聽故事或做聽力題只會播放預錄語音，不會開啟麥克風，也不會把孩子的聲音送出去。</p>
          <p>目前另有受邀且已獲准的成人試用，不對兒童開放。成人首次使用口說功能前須先同意；只有開始作答時，當次語音才經遊戲伺服器傳給 OpenAI 判題。遊戲伺服器不保存原始錄音。依 <a className={styles.link} href="https://developers.openai.com/api/docs/guides/your-data">OpenAI 的 API 資料政策</a>，該服務預設可能為防止濫用保留相關紀錄最多 30 天，依法需更久者除外；這不等於錄音只在東京處理，也不代表本服務已啟用零留存。</p>
          <p>未來若開放兒童口說，會先向家長說明錄音用途、接收方、處理地區、保留時間及撤回方式，再另外取得同意。現在註冊或繼續玩聽力，不等於同意未來錄音。</p>
        </section>
        <section>
          <h2>政策修改</h2>
          <p>更新本政策時，我們會在官網公告並標示最後更新日期。若有重大變更，例如開放兒童錄音或新增資料用途，我們會寄信到家長的註冊信箱，說明變更內容與生效時間。若需要家長另行同意，會在功能開放前取得同意。</p>
        </section>
        <section>
          <h2>家長如何查詢、更正或刪除？</h2>
          <p>查看學習摘要可到「家長專區 → 學習進度」。如要查詢、取得複製本、更正、要求停止使用或刪除資料，請從註冊信箱寄至 <a className={styles.link} href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>，說明要處理帳號、線上存檔或哪一類紀錄。我們會回信核對身分及申請範圍；請勿寄密碼、孩子的照片、錄音或身分證件。</p>
          <p>受理後，查詢、閱覽或取得複製本的申請，於 15 日內回覆處理決定；更正、停止使用或刪除的申請，於 30 日內回覆處理決定。必要時依法延長並以書面告知原因。這是回覆決定的期限，不是所有備份消失的日期。</p>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
