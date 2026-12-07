# Cloud Island Adventures

Skysprig／雲島冒險記是私人原始碼專案，包含 Cloudhaven 空島、燈籠小徑、My Room 與 Sky Palace 原型。孩子透過探索、協助靈寵和建造完成英文任務。程式使用 Next.js、React、TypeScript 及 Node.js 島嶼服務。

正式測試站與候選版本見 [CURRENT_STATUS.md](CURRENT_STATUS.md)。本文後段保留舊本機／預覽模式的設定和隱私邊界。線上帳號式進度和舊備份的差異以 [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) 及對應程式為準。

## AI 與開發者接手

先讀 [AGENTS.md](AGENTS.md) 和 [HANDOFF.md](HANDOFF.md)，再依 [架構](ARCHITECTURE.md) 與 [系統文件](system-docs/README.md) 找任務入口。跨工具與多 AI 的分工、測試和維護流程見 [DEVELOPMENT_RULES.md](DEVELOPMENT_RULES.md)。近期上線日期見 [CHANGELOG.md](CHANGELOG.md)。

## 本機啟動

此 repo 是獨立遊戲的固定來源。並行工作請按交接規則使用指定 worktree；舊來源、金鑰與孩子進度保持隔離。

安裝依賴後執行一次 `npm run setup:local`，啟用此專案專用的 Git 上傳前檢查，不會修改全域 Git 設定。

平時可雙擊「檢查專案.command」只做本機檢查；需要同步時雙擊「更新到GitHub.command」。命令列分別為 `npm run check` 與 `npm run sync`。後者先檢查，通過才提交並上傳，Git 傳送前再保險複查；失敗就停止。沒有背景上傳或自動公開部署。詳細步驟見 [WORKFLOW.md](WORKFLOW.md)，協作規則見 [AGENTS.md](AGENTS.md)。

先閱讀 [SETUP.md](SETUP.md)。使用仍受支援的 Node.js 22 或更新版本與 npm，讓 Supabase SDK 與網站依賴使用相容的執行環境；套件的最低相容門檻不代表仍有安全維護。

```bash
npm ci
npm run dev
```

另一個終端機執行：

```bash
npm run island
```

主入口為 `http://localhost:3000`。Cloudhaven 使用 `http://localhost:3002`，請從主選單進入。請勿自行把既有 localhost 位址換成公開網域，或將開發／預覽服務直接轉發至網際網路。

未設定金鑰時，付費語音評估不可用。設定金鑰前，請先閱讀下方限制；一般介面檢查不需要開啟麥克風。

## 同網址網路預覽

第一階段已將主入口、My Room、Cloudhaven、洞穴與 speaking 視窗連線改為可使用同一網站 origin；島嶼位於 `/island/`。不需把原始碼裡的 localhost 逐一換成正式網域。

```bash
npm run build
npm run start:network
```

本機預設入口仍是 `http://localhost:3000`，但透過 `start:network` 時走同源 `/island/`。對外 HTTPS 必須由主機平台／反向代理提供，這個命令不會購買網域、申請憑證或自行部署。開發驗證可用 `npm run dev:network`。設定、限制及驗證方法見 [NETWORK-PREVIEW.md](NETWORK-PREVIEW.md)。

網路／production 模式會要求已確認 email 並完成家長聲明的家長登入；未設定 Supabase 伺服器環境時會導向設定說明，不會自動放行。舊本機雙埠 development 模式仍保留。詳見 [PARENT-ACCESS.md](PARENT-ACCESS.md)。

網路／production 預覽的即時語音暫時關閉，固定示範錄音仍可播放。家長登入程式不等於已完成公開流量的用量防護、兒童資料處理條件或 ZDR 核實，不能因此開放兒童雲端語音。口說完成、口說獎勵與必答關卡不會因為預覽而自動給分或跳過。

## 網站入口

SEO 的搜尋標題、社群分享與索引邊界見 [SEO.md](SEO.md)。目前收錄總開關保持關閉，包含介紹首頁在內均設定 noindex，不公告或提交網站地圖；配置不會自動發布、開放收錄或加入追蹤碼。

介紹首頁與遊戲入口分開，路徑只在原本 origin 內調整，不重新命名 localStorage／IndexedDB 鍵，也不自動搬移進度。

| 路徑 | 用途 |
|---|---|
| `/` | 公開的 Skysprig 介紹，不讀取帳號或孩子存檔 |
| `/login` | 玩家登入；目前仍使用家長信箱與密碼 |
| `/signup` | 家長協助註冊及信箱驗證 |
| `/forgot-password` | 家長密碼協助 |
| `/play` | 受保護的遊戲主選單 |
| `/room` | 受保護的房間入口 |
| `/island/` | 受保護的空島入口 |
| `/account` | 登入及邀請資格管理，不載入遊戲進度 |

舊 `/parents`、登入／註冊／復原書籤保留安全轉址。內部 `/parents/actions`、`/parents/session` 與兩條 `/auth/confirm?flow=...` 驗證信回呼不搬動。自訂帳號名稱的來源與啟用條件見 [PLAYER-LOGIN.md](PLAYER-LOGIN.md)。

## 測試入口

- 完整檢查使用 `npm run check`，包含 repo 私密資料掃描、測試、ESLint、型別、素材稽核和建置。
- 專項驗證可從 `node --test scripts/lantern-trail.test.mjs` 或 `node --test scripts/seo.test.mjs` 開始。其他測試入口依 [系統文件](system-docs/README.md) 選擇。
- UI 測試使用本機、合成存檔與獨立瀏覽器。授權及未覆蓋項目見 [開發規範](DEVELOPMENT_RULES.md)。

## 舊預覽的家長登入與邀請碼

來源已實作家長 email／密碼註冊、信箱確認、登入、復原密碼、邀請碼啟用及登出。孩子不需要提供自己的 email；公開頁只提供通用登入、註冊與密碼協助，不列出固定玩家或測試帳號。登入層不會自動上傳孩子資料；另外的手動雲端存檔功能見下方。

東京 Supabase 已套用正式資料庫 migration 並儲存兩條本機 Auth 回呼。仍須由家長親自在本機設定三個 server-only 環境欄位，完成真實 email／登入／邀請碼驗收；尚不可宣稱帳號服務已上線。已驗證項目、啟用步驟與限制見 [PARENT-ACCESS.md](PARENT-ACCESS.md)。

## 舊預覽紀錄與公開營運待核對項

- 家長登入與邀請碼來源、東京資料庫及本機 Auth 回呼已完成；實際伺服器環境、正式網域回呼、郵件供應商限制及真實使用者流程仍須設定與驗證。私人儲存庫、資料庫驗收或離線測試通過，都不等於已開放帳號服務。
- 網路模式已有同源 `/island/` 路由和嚴格 Origin 檢查；舊本機雙埠模式仍保留。正式 HTTPS、網域、主機及負載能力仍須部署時設定與驗證，尚未公開部署。
- 語音 API 使用伺服器的 OpenAI 金鑰，可能產生費用。目前沒有面向公開流量的伺服器端用量、預算及併發防濫用保護，不能直接開放公眾使用。
- 涉及兒童語音前，必須另行確認服務帳戶／專案設定、Realtime 的資料處理與保留條件、ZDR 適用性、家長同意及適用規範。本副本沒有核實或承諾兒童語音符合 ZDR；未確認前不應開放外部兒童語音使用。
- 這份來源副本不等同正式部署、資安稽核、商業／素材權利清查或兒童使用者驗收。

## 舊本機存檔與隱私相容

三個孩子存檔及 Parent Test 保存在各自瀏覽器的本機儲存空間；島嶼快照使用瀏覽器 IndexedDB。家長帳號不會自動提供孩子雲端存檔或跨裝置同步，改用新的網域或同源模式也不會自動移轉既有島嶼進度；舊雙埠存檔保留不動。新模式的背包／獎勵一次性橋接只在同一瀏覽器的 IndexedDB 中交換，不將暱稱、存檔或學習紀錄放進伺服器共享票券。

受保護模式會在讀取遊戲本機資料前檢查瀏覽器的家長所有權。既有未綁定進度需要家長明確認領；若換成另一位家長，會阻擋讀取並要求使用原帳號或不同瀏覽器 profile，不會清空原有進度。這是同機隔離措施，不是孩子資料的雲端備份或同步。

### 手動帳號雲端存檔

`/parents/game-access` 可讓管理者事先核准的、已驗證帳號由家長親自確認啟用；資格以 Auth UUID 綁定，不接受暱稱或可編輯 metadata 授權，撤銷帳號不能自行恢復。核准不是同意紀錄，也不會開啟兒童口說。

`/parents/cloud-save` 提供明確選擇的 Slot 1／2／3 手動上傳、最近三版下載、空白裝置還原與雲端刪除。上傳包含人物暱稱、房間、裝備、任務／通關與空島進度；排除 learner、口說逐字稿與錄音欄位。Parent Test 不上傳。沒有自動同步，換裝置必須手動還原；舊 localhost 的房間與空島需各自匯出同一 Slot 備份，來源不會被刪除。請先關閉其他遊戲分頁。

資料庫 migration 為 `20261101150347_account_cloud_saves.sql`。內容存於 private schema 的 RLS-deny 表，只能透過檢查實際登入者及遊戲資格的 RPC 存取。每 Slot 上限 4 MB、每天 100 次寫入、寫入至少間隔 10 秒，使用版本比較防止舊裝置覆蓋新存檔。刪除後只保留無內容的版本代號以防過期請求覆寫。還原遇到本機既有存檔或備份一律停止，不直接覆蓋；中途失敗保留本機復原副本。此功能不代表正式營運／兒童資料條件已全面驗收。

新副本不應包含真實孩子存檔、姓名清單、逐字稿、錄音、家長備份或 API 金鑰。遊戲設定不會主動儲存原始麥克風音檔；實際語音評估仍會把當次音訊傳往服務供應商，不能把「不在本機保存錄音」說成「沒有對外傳送」。

`package.json` 的 `private: true` 只防止意外發布 npm 套件，不管理 GitHub 的可見性或網站存取權限。

## 原始碼與素材

保留必要本機 runtime 圖片、字型、錄音、JSON manifest 及 generated 資料。不要以刪除所有 JSON 或改用遠端圖片的方式縮減副本。

請保留 [LICENSE-RETENTION.md](LICENSE-RETENTION.md) 列出的字型／音效授權與來源文件。內部費用 ledger、錄音審查、UI QA 報告及歷史設計文件不屬於預設上傳範圍。

本專案沒有替全部程式碼、素材或第三方內容宣告統一授權；不要因為檔案出現在私人副本就推定具有公開或商業散布權。
