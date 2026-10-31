# 同網址網路預覽

同源連線架構及家長登入／邀請碼程式已實作，但不代表已公開上線。東京 Supabase 已套用正式 migration 並儲存本機 Auth 回呼；遊戲仍須完成本機伺服器環境、正式網域與實際流程驗收。啟動命令不會自動註冊家長、發出邀請、搬移孩子存檔或開通付費服務。

## 啟動

使用仍受支援的 Node.js 22 或更新版本，先依 [PARENT-ACCESS.md](PARENT-ACCESS.md) 由家長在本機設定 server-only 環境，並核對 Supabase Auth 與資料庫。網路／production 未完成設定時會導向家長設定頁，不會為了預覽而略過授權。

```bash
npm ci
npm run build
npm run start:network
```

預設主入口 `http://localhost:3000`，Cloudhaven 為 `/island/`，新手入口為 `/island/starter.html`；My Room 與 speaking 頁面維持原來 app 路徑。對外使用同一個 HTTPS 網址，不再要求玩家電腦上有 localhost:3002。

開發可用 `npm run dev:network`。要與日常本機遊戲隔離，可用 `PORT=3004 CLOUDHAVEN_PORT=3006 npm run dev:network`。這些是非機密的啟動選項，不必複製舊 `.env`。主程式對外監聽，島服務只綁定 loopback，由 Next.js 轉送；不要另將島埠對外公開。Launcher 只關閉自己啟動的子程序，不會清除被其他服務占用的埠。

主機需支援一個常駐 Node.js 程序以及它的島服務子程序，部署完整 `public/` 與 `outputs/sky-island-preview/`，提供對外 HTTPS 及必要 WebSocket／HTTP 轉送。這不是只上傳靜態 HTML 或直接塞入 serverless function 就完成的部署方式。這次選用 Render 準備技術測試；尚未因此建立服務或購買主機，不要把 `next dev` 作為公開正式服務。

## Render 技術測試部署

根目錄 `render.yaml` 提供單一 Node Web Service 設定，不新增 Render 資料庫、磁碟、背景 worker 或付費副本。預設新加坡、Free compute 與關閉自動部署；只有準備好並明確執行部署時才建立／更新服務。未經家長另行同意，不因記憶體不足、限額或建置失敗而升級付費方案。

- Build：`npm ci && npm run build`；Start：`npm run start:network`。不能使用平台偵測到的 `npm start`，否則不會啟動島服務。
- `NODE_VERSION=22` 固定 Node major，避免平台預設升級造成差異；`HOSTNAME=0.0.0.0` 明確監聽公開入口。保留 Render 提供的 `PORT`，不要設定同值的 `CLOUDHAVEN_PORT`；島預設 3002，僅綁定 loopback，不建立第二個公開服務。
- 健康檢查使用 `/parents/game-login`。未設定帳號環境時只回傳設定提示，不會解鎖遊戲；這只能確認網站活著，不能取代島嶼、登入及權限驗收。
- 首次技術部署不需要 OpenAI 金鑰，也不在 YAML 放入 Supabase 金鑰、家長信箱或孩子資料。不要把本機 `.env` 上傳到 GitHub 或使用 Import .env。先由 Render 取得實際 HTTPS 網址，再由家長在服務的 Environment 設定 server-only 欄位；`CLOUD_ISLAND_SITE_URL` 必須是該精確 HTTPS origin，不能沿用 localhost，也不要假設環境欄位會展開 shell 變數。
- 遊戲登入所需欄位見 `PARENT-ACCESS.md`。使用既有東京 Supabase，不另建立 Render Postgres；正式回呼、驗證信與帳號流程需要個別核准及驗收。設定環境並不會自動建立 nicolas／GM 或搬移 Slot 1。
- 上傳必須先核對待提交差異並通過 `npm run sync` 的檢查，保留私人儲存庫；Render 的 GitHub 安裝只授權指定遊戲儲存庫。完成登入、GitHub 授權、條款或付費步驟時由家長親自確認。
- Free 有記憶體、流量、建置與閒置休眠限制，只適合成人技術驗證。尚未量測本遊戲在 Render 的記憶體或下載量，不能以本機建置通過保證免費或低價方案足以正式營運。有綁付款方式時超額用量可能計費，不能把 Free 或帳單提醒當作總費用硬上限。
- 網路即時語音仍拒絕請求；每日免費題組、伺服器用量／併發／預算保護與兒童資料條件仍待完成。這份部署設定不是可供孩子完整遊玩的公開版，也不是雲端存檔。

官方設定與限制：[Blueprint](https://render.com/docs/blueprint-spec)、[Node 版本](https://render.com/docs/node-version)、[Free 限制](https://render.com/docs/free)、[流量計費](https://render.com/docs/outbound-bandwidth)。

## 存檔與連線安全

- 舊 `npm run dev`＋`npm run island` 的精確 localhost 3000／3002 入口仍保留，三個 Slot、Parent Test、localStorage／IndexedDB 的存檔鍵名不重設。
- 同源模式以瀏覽器 IndexedDB 的短效一次性票券交換 allowlist 背包與獎勵。票券放 URL fragment，不放暱稱或完整存檔；60 秒失效，上限 16 個，消耗與刪除在同一交易完成。
- 網路島服務停用舊的 process-wide 房間、獎勵與島嶼搬移票券端點，不讓不同家庭共用伺服器記憶體的票券池。儲存被封鎖時報錯，不把資料改送雲端。
- 視窗／iframe 回傳仍驗證實際來源、視窗、nonce、slot 與任務身分；不信任網址查詢提供的任意 Origin。
- 網路／production 遊戲文件要求已確認 email 並取得邀請資格的家長登入；根頁、labs 與島嶼文件也各自作伺服器驗證，不只依靠 Proxy。這仍不是多人遊戲或防作弊後端；不要把本機金幣與回傳訊息當成伺服器可信經濟資料。
- 同一 browser profile 的家長所有權會在讀取遊戲資料前檢查。舊進度需家長明確認領，換另一位家長不會自動讀到或清空原進度；這不是雲端同步，孩子暱稱、學習紀錄與存檔不會因此上傳。

不同網址／通訊協定／埠的瀏覽器存檔原本就分開。切至 `/island/` 後，舊 localhost:3002 的島不會自動出現，並不是刪除；原入口與備份仍保留。遷移真實進度需家長另行選擇匯出／匯入，這次不讀取或自動搬移。

## 語音與下一階段

Production 及 network launcher 都先拒絕即時語音請求，前端在請求麥克風前顯示提示。固定示範錄音與一般畫面可驗證，不能完成需要真實口說評估的任務，也不給假完成／假獎勵。自動 speaking 關卡維持原規則；成人測試可在既有家長設定關閉 speaking checks，或於暫停面板的 For grown-ups 中確認關閉，不會記成答對或發獎勵。因此這只是成人技術測試，不是已可讓孩子完整遊玩的公開測試。

家長帳號與邀請資格的程式、東京資料庫及本機回呼已完成；實際環境、正式網域回呼、郵件送達與登入／兌碼驗收仍待完成，詳見 [PARENT-ACCESS.md](PARENT-ACCESS.md)。尚未完成公開流量的伺服器端用量／併發／費用上限、完整個資告知與撤回流程，供應商兒童資料處理、資料保留與 ZDR 適用性也仍須核實。即使接上資料庫，跨裝置存檔仍需另外設計衝突、備份與移轉。請勿只設定 API key 或開通家長登入，就對外解鎖語音。

## 驗證與維護

`npm run check` 檢查來源、URL／Origin／一次性橋接回歸、私密資料、素材、型別與建置，不用麥克風或付費 API。`scripts/sync-site-runtime.mjs` 保持主程式與島端的網址／瀏覽器橋接實作一致；改來源後需同步並重跑測試。

本機 HTTP 測試能驗證路由，不等於實際 HTTPS 網域、主機限制、效能、資安或兒童法遵已通過。
