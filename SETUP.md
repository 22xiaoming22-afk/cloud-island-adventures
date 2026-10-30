# 本機設定與驗證

這份文件只說明本機來源副本，不會建立帳號、部署網站、開通邀請制或變更既有 Origin／localhost 橋接。

## 1. 安裝依賴

確認 Node.js 與 npm 可用，並使用仍受支援、符合目前 Next.js 需求的版本。現有 Next.js 套件宣告 `node >=20.9.0`；請勿將最低相容門檻當成維護或安全保證。

在副本根目錄執行：

```bash
npm ci
```

請保留 `package-lock.json`；不要以刪除 lockfile 或任意更新套件解決尚未查明的錯誤。

## 2. 可選的伺服器金鑰

不測語音時可以先略過這一步。需要語音評估時，複製新建立的空白 `.env.example` 為本機 `.env`，再以本機文字編輯器設定自己的 `OPENAI_API_KEY`。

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

開啟 `http://localhost:3000`，再由主選單進入 Cloudhaven。島嶼橋接依賴 3000／3002 及明確的 Origin 檢查，不支援直接換成任意網域。

島嶼預覽程式目前明確綁定 loopback。Next.js 的一般啟動命令未在這份副本中改成僅綁本機；請另外確認監聽位址、防火牆及網路環境，不要假設所有介面都只能由本機連入。請勿對外轉發這些服務。

## 4. 基本檢查

```bash
npm run lint
npx tsc --noEmit
npm run build
```

若已套用可選的 package metadata 建議，也可使用 `npm run typecheck`。這個別名只呼叫 `tsc --noEmit`，不改遊戲行為。

完成 build 後，可用 `npm run start` 取代主程式的開發伺服器；Cloudhaven 仍須另外執行 `npm run island`。

這個安全副本不預設包含原工作區的全部稽核工具、生成來源或 QA 報告；不能僅憑上述命令完成就宣稱已通過完整內容、資安或兒童使用者驗收。

## 5. 隱私安全的介面檢查

- 使用全新隔離瀏覽器 context，以及明確標示的 synthetic fixture；不要讀取家中正在使用的瀏覽器 profile。
- 一般 UI 檢查禁止啟動麥克風、Realtime session 或付費 API。
- 只確認本機畫面、選單、存檔隔離及無付費功能；真實語音端到端測試需要另外得到明確同意。
- 若需要備份真實進度，存放在儲存庫以外；來源版本控制不是孩子存檔備份機制。
