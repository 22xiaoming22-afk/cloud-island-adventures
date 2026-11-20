# 家長登入與邀請碼設定

來源已實作家長 email／密碼註冊、PKCE 信箱確認、登入、密碼復原、邀請碼啟用及登出。既有入口已部署至 `https://skysprig.com`，全站仍不開放收錄。2026-11-01 新增的自訂帳號名稱與口說關卡可用性修正尚未因此自動部署；新帳號 schema、受限登入角色、正式 SMTP 及真人收信／兌碼驗收仍須逐項完成。詳見 [PLAYER-LOGIN.md](PLAYER-LOGIN.md)。

## 已驗證的既有設定

- 東京資料庫版本為 `20261031135733_parent_access.sql`，來源與雲端歷史一致。
- Auth Site URL 已於後續上線工作改為 `https://skysprig.com`，正式同 origin 的 `/auth/confirm?flow=signup` 與 `/auth/confirm?flow=recovery` 已設定；本機精確回呼保留供開發使用。
- Data API 只公開 `public` 與 `graphql_public`，`private` 未公開；沒有替私表開啟用戶端讀寫。
- 真專案交易內合成驗收 11／11 通過，最後 ROLLBACK；另行確認人工 Auth、access、invite 與 attempts 資料均未留下。沒有真實帳號、可用邀請碼或孩子資料寫入。
- Security Advisors 沒有 WARN／ERROR；私有邀請表無 RLS 允許政策的 INFO 是刻意預設拒絕，不能為消除提示而開放。新索引未使用的 INFO 也不代表應刪除必要外鍵索引。

既有網站與 Supabase 已連接，不代表郵件送達、首次實際兌碼或新增帳號名稱功能已通過真人驗收；以下保留維護與再驗證流程。

## 哪些資料會在哪裡

- Supabase Auth 管理家長 email、密碼驗證與登入 session。孩子不需要提供自己的 email；公開頁不提供固定家庭或測試帳號清單。
- 應用程式資料庫只保存家長的存取狀態、同意版本／時間、邀請碼雜湊及每帳號兌換限流。
- 三個孩子 Slot 及 Parent Test 仍留在瀏覽器的 localStorage／IndexedDB。暱稱、學習紀錄、逐字稿、原始錄音與遊戲進度不會因家長登入而上傳。
- 換裝置、換網域或換 browser profile 不會自動帶回遊戲進度；這次沒有孩子雲端存檔或跨裝置同步。

## 1. 由家長設定本機環境

`.env.example` 只提供空白欄位。若尚無 `.env`，由家長在本機建立；已有檔案就補缺少欄位，不覆寫、不搬移舊金鑰，也不把檔案傳給協作者。

需要的三個 server-only 欄位：

```dotenv
SUPABASE_URL=
SUPABASE_PUBLISHABLE_KEY=
CLOUD_ISLAND_SITE_URL=
```

- `SUPABASE_URL`：預定使用的東京專案 API URL。
- `SUPABASE_PUBLISHABLE_KEY`：該專案有效的現代 publishable key，不是 `service_role` 或 secret key。這個程式由伺服器使用它，不用 `NEXT_PUBLIC_*` 傳進瀏覽器。
- `CLOUD_ISLAND_SITE_URL`：瀏覽器實際使用的網站 origin，只含協定、主機及必要的埠，不加路徑、query 或 hash。正式網站必須 HTTPS；本機測試只允許 loopback HTTP。`localhost` 與 `127.0.0.1` 是不同 origin，請固定使用同一個入口。

既有 email 登入不需要資料庫密碼或管理金鑰。新的帳號名稱查找另需經核准的專用受限角色連線，不能使用 `postgres`／管理者帳號或 project-wide secret key。不要將任何真值放入原始碼、命令列參數、URL、聊天、issue、截圖、測試報告或版本控制；私人 GitHub 也不能存放機密。保留 `.env.example` 的 `OPENAI_API_KEY` 空白欄位，登入功能不需要它。

更改環境後重啟對應本機服務。`npm run dev` 的保留雙埠 development 模式仍可在未設家長入口時使用；`npm run dev:network`、`npm run start:network` 與 production 都要求家長登入及邀請資格，缺少設定時會導向 `/parents/setup`，不會略過授權。

## 2. 核對 Supabase Auth 與回呼

在正確的東京專案檢查 Email／Password 登入與 email 確認設定。不要為了跳過驗證而關掉信箱確認；匿名登入或未確認 email 不會取得遊戲資格。

Auth 的 Site URL 應與 `CLOUD_ISLAND_SITE_URL` 一致，Redirect URLs 只加入這個網站需要的固定回呼：

- 網站 origin 後接 `/auth/confirm?flow=signup`
- 網站 origin 後接 `/auth/confirm?flow=recovery`

正式網站不要使用可導向任意網域的廣泛 wildcard。開發與正式網址須各自明確設定；更換網域後重新確認，不沿用別人的回呼。

此實作使用 PKCE code exchange，沿用預設確認郵件，不要求修改免費 SMTP 的 email template。家長必須在**發出註冊／密碼復原請求的同一個 browser profile** 開啟最新一封信；不要改用其他瀏覽器或無痕視窗。舊信、重複點擊、缺少 verifier 或交換失敗都不會借用既有登入 session 放行。失敗時回原瀏覽器重新申請，使用最新信件。

目前尚未驗證專案的郵件供應商、收件者限制、速率與送達率；免費預設 SMTP 不等於可向公眾大量寄信。正式測試／公開前需要確認實際寄信資格與容量，必要的自訂 SMTP 另行設定及核准，不因本文件自動開通付費服務。

## 3. 審閱並套用正式資料庫 migration

維護者先查 Supabase CLI 的 `--help`，再以 `supabase migration new parent_access` 建立正式 migration，檔名交由 CLI 產生，不自行拼寫 timestamp。審閱 SQL、確認既有結構與目標專案，完成安全檢查後才套用；不要將未審閱草稿直接執行，也不要為了處理衝突而刪除原資料。

資料庫細節與離線驗證見 [supabase/README.md](supabase/README.md)。最低安全條件：

- `public.parent_access` 啟用 RLS，只允許家長讀取自己的資料列，不能由用戶端直接新增或改資格。
- 私有邀請／嘗試紀錄不可由用戶端讀寫；`private` 不得列入 Data API exposed schemas。
- public 兌碼 RPC 是最小權限入口；私有實作再次驗證身分、email、同意版本、到期與限流，不相信 `user_metadata`。
- 每個新表／函式的 GRANT 與 RLS 分別核對。套用後重新跑 Advisors 及真專案唯讀結構驗收，不能只憑 UI 上「Healthy」就宣稱登入及兌碼通過。

這一步與 GitHub 上傳分開；`npm run sync` 不會自動連線或套用雲端資料庫變更。也不建立或修補 Supabase 管理的 Auth／Realtime 內部表。

## 4. 手動發出邀請

管理者明確要邀請一位家長時，先看工具說明：

```bash
node scripts/create-parent-invite.mjs --help
```

依說明在管理者本機產生單次邀請，將只含雜湊的 SQL 加入已核對的東京資料庫，再私下把邀請碼交給指定家長。一般網站不需要 service-role 金鑰來產生或兌換邀請。

一般產生操作會在終端顯示明文邀請碼，該份輸出是敏感資料：不要上傳、貼到聊天／issue、公開截圖、存入 CI log 或自動分析系統。`--help` 不會產生邀請；一般 `npm run check` 不產生真碼、不寄信、不建立真實家長帳號。

家長先註冊並確認 email，再登入 `/parents/invite` 輸入邀請碼及確認同意內容。邀請碼只能兌換一次，碼與存取權限有資料庫端查核；撤銷資格不能靠另一張碼或修改用戶 metadata 自行恢復。每帳號兌碼限流不等於 IP／跨帳號防濫用，也不涵蓋公開語音費用控制。

## 5. 同機資料保護與驗收

遊戲入口 `/play`、`/room`、所有 `/labs/` 頁面及 `/island/` 文件會在伺服器驗證登入與資格，不只依靠 Proxy 或瀏覽器畫面。首頁 `/` 是公開介紹。登入操作由伺服器處理，tokens 保存在 host-only HttpOnly cookies，前端 JavaScript 不讀取；授權回應不可共用快取。一般靜態素材不會每張都重新查家長登入。

讀取本機遊戲資料前，還會檢查 browser profile 的家長所有權。既有未綁定進度必須由家長明確認領；另一位家長不能自動讀到原家庭的進度，請改用原帳號或不同 profile。登出只處理登入 cookies，不清空孩子進度。

先執行 `npm run check`；它使用合成資料及離線驗證，不代替以下實際流程：

1. 維護者確認正式 migration、RLS／GRANT、private schema 未公開與 Advisors 結果。
2. 家長親自設定環境，在隔離測試 profile 完成註冊、收信、同瀏覽器確認、登入、邀請啟用及登出。
3. 驗證未登入、未確認 email、未啟用／已撤銷資格、錯誤碼與服務故障都不能進入遊戲；不同家長不能混讀本機進度。
4. 確認原三個 Slot／Parent Test 未被清除、覆寫或自動上傳。

## 尚未解除的公開營運限制

網站與正式網域／HTTPS 已部署；承載量、正式郵件容量及公開流量的用量／預算／併發防濫用仍需驗收。網路／production 即時語音仍關閉；家長帳號或同意勾選不等於已完成兒童隱私、法律適用或 ZDR／實際資料保留條件核實。固定示範錄音仍可播放，但不會自動把必答 speaking 關卡判對或略過。

不開麥克風進行例行 UI QA。真實語音、付費 API、對外部署、雲端存檔或額外收集資料都需要另外明確核准，限制以 [README.md](README.md) 為準。

流程依據：[Supabase PKCE 說明](https://supabase.com/docs/guides/auth/sessions/pkce-flow)、[SSR 與快取注意事項](https://supabase.com/docs/guides/auth/server-side/advanced-guide)、[免費方案 email template 變更](https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier)。服務設定與限制仍以實際專案及最新官方說明為準。

## 公開玩家入口與舊固定帳號停用

公開登入頁不得列出個別玩家名稱、測試帳號、預設登入提示或管理員入口。玩家暱稱不是公開導覽，也不授予任何管理權限；管理功能不能只靠隱藏網址保護。

舊家庭固定帳號機制已停用，對應的空白環境欄位與表單 helper 已移除。三個舊頁只安全導回一般登入／註冊／密碼協助；舊操作端點的 GET、HEAD、POST 一律回 410 與 private/no-store，且不讀取送入的帳密、不建立 Auth client、不發信、不改 cookies。即使環境仍留有舊欄位，也不會恢復該機制。

目前正式站的既有驗證仍是家長 email／密碼、PKCE 信箱確認與邀請資格。新的自訂帳號實作採「驗證家長信箱後設定唯一登入名稱」，保留舊信箱登入，避免鎖住舊帳號。程式、新 migration 與受限查找角色的操作說明見 [PLAYER-LOGIN.md](PLAYER-LOGIN.md)；未經核准套用與真人驗收前，不能宣稱此功能已在線上啟用。

後續 username 功能需另外審閱私有索引、最小權限的伺服器查找、註冊原子性、名稱保留、登入限流與防枚舉。家長 email 不得由匿名 RPC 回傳、放入 client props 或寫進日誌；密碼只由 Supabase Auth 管理，不新增另一套密碼儲存，也不因名稱授予管理角色。新 schema、權限或伺服器憑證須在套用前另行核准。

不同已驗證帳號仍須使用分開的瀏覽器使用者設定檔，以保留既有本機所有權隔離；沒有同 profile 跨帳號分區或雲端存檔。此修正不建立真實帳號、不搬移任何存檔、不啟用網路口說，也不代替實際收信、登入或邀請兌換驗收。
