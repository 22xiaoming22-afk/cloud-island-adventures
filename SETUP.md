# 本機設定與驗證

這份文件說明既有本機雙埠模式；同網址網路預覽另見 [NETWORK-PREVIEW.md](NETWORK-PREVIEW.md)，家長登入與邀請碼設定另見 [PARENT-ACCESS.md](PARENT-ACCESS.md)。啟動服務不會自動替家長註冊帳號、產生邀請資格或公開部署網站。

## 1. 安裝依賴

確認 Node.js 與 npm 可用，使用仍受支援的 Node.js 22 或更新版本，以符合 Supabase SDK 及網站依賴需求。請勿將套件的最低相容門檻當成維護或安全保證。

在副本根目錄執行：

```bash
npm ci
```

請保留 `package-lock.json`；不要以刪除 lockfile 或任意更新套件解決尚未查明的錯誤。

## 2. 本機伺服器環境

只使用保留的本機雙埠 development 模式、且不測語音時，可以先略過這一步。若尚未有 `.env`，由家長以空白 `.env.example` 建立本機 `.env`；若已有 `.env`，只補缺少的欄位，不覆寫或搬移舊金鑰。

網路／production 的家長入口需要 `SUPABASE_URL`、`SUPABASE_PUBLISHABLE_KEY` 及 `CLOUD_ISLAND_SITE_URL`。三者只由伺服器讀取，實際內容由家長親自在本機設定。一般網站不需要 `service_role`、Supabase secret key 或資料庫密碼；不要提供這些管理憑證。完成 Auth 回呼及資料庫設定前，入口會保持關閉，詳見 [PARENT-ACCESS.md](PARENT-ACCESS.md)。

`OPENAI_API_KEY` 與家長登入無關；只有需要已另行核准的本機語音評估時才設定。不會因為填入金鑰就解除網路／production 語音封鎖。

- 不要把金鑰放進 `NEXT_PUBLIC_*`、React 元件、URL、截圖、聊天、issue、README 或測試報告。
- 不要將 `.env`、憑證或真實孩子資料加入版本控制；私人儲存庫同樣適用。
- 不要把現有電腦的金鑰檔或孩子備份複製進來源副本。
- 設定金鑰不代表已具有公開服務的費用防護或兒童資料合規。ZDR 與實際資料保留設定仍須另行確認。

## 3. 啟動兩個本機服務

第一個終端機：

```bash
npm run dev
```

第二個終端機：

```bash
npm run island
```

開啟 `http://localhost:3000`，再由主選單進入 Cloudhaven。這是保留舊存檔來源的雙埠模式；正式網域請使用同源網路模式，不要直接把這兩個開發服務轉發到外網。

島嶼預覽程式目前明確綁定 loopback。Next.js 的一般啟動命令未在這份副本中改成僅綁本機；請另外確認監聽位址、防火牆及網路環境，不要假設所有介面都只能由本機連入。請勿對外轉發這些服務。

## 4. 基本檢查

```bash
npm run lint
npx tsc --noEmit
npm run build
```

完整來源交付請執行 `npm run check`；`npm run typecheck` 先執行 `next typegen`，再執行 `tsc --noEmit`，不改遊戲行為。一般檢查使用合成資料，不替真實家長註冊帳號、寄信或向雲端寫入資料。

完成 build 後，可用 `npm run start` 取代主程式的開發伺服器；Cloudhaven 仍須另外執行 `npm run island`。Production 及 `dev:network`／`start:network` 都要求家長登入與邀請資格，未完成設定時會顯示家長設定頁。Production 與網路預覽暫停即時語音，保留固定示範播放；需要原本已核准的本機語音時使用雙埠 development 模式。

這個安全副本不預設包含原工作區的全部稽核工具、生成來源或 QA 報告；不能僅憑上述命令完成就宣稱已通過完整內容、資安或兒童使用者驗收。

## 5. 隱私安全的介面檢查

- 使用全新隔離瀏覽器 context，以及明確標示的 synthetic fixture；不要讀取家中正在使用的瀏覽器 profile。
- 一般 UI 檢查禁止啟動麥克風、Realtime session 或付費 API。
- 只確認本機畫面、選單、存檔隔離及無付費功能；真實語音端到端測試需要另外得到明確同意。
- 若需要備份真實進度，存放在儲存庫以外；來源版本控制不是孩子存檔備份機制。

## 選用：家庭獨立帳號密碼

若啟用 nicolas／GM 的 username 登入，除了三個既有 Supabase／站台環境欄位，還需由家長在本機填寫 `GAME_ACCOUNT_NICOLAS_EMAIL`、`GAME_ACCOUNT_GM_EMAIL` 兩個不同且可收信的家長地址。密碼不放 `.env`，由家長在 `/parents/game-signup` 分別親自設定。原本 email 登入保持可用；未填家庭欄位時，不顯示可送出的家庭帳號表單。

兩個獨立帳號目前使用不同瀏覽器使用者設定檔，不能以普通分頁代替。這保留原有進度所有權檢查，不是同一瀏覽器的跨帳號存檔切換。詳見 [PARENT-ACCESS.md](PARENT-ACCESS.md) 的家庭帳號段落。新增入口不會建立真實帳號、搬移 Slot 1、公開部署或解除網路口說限制。

預設 SMTP 並非一般用戶郵件服務，只接受專案團隊成員的確切地址。兩個家長地址／別名能否收驗證與復原信仍須設定及驗收；一般用戶需適當的自訂寄信服務，不以加入孩子為專案團隊成員或關閉信箱確認解決。
