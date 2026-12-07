# Cloud Island Adventures — 協作規則

## 專案與溝通

這是原創 Sky Palace、Cloudhaven 與 My Room 冒險遊戲。孩子應感覺自己在冒險，英文是完成任務的工具，不是長篇教學或自由聊天。

- 對家長使用繁體中文；遊戲指令與角色對話使用符合當前難度、短而清楚的英文。
- 以家長選定的固定私人 repo 為來源。多 AI 並行可用整合者分配的 Git worktree 與任務分支。各自在指定工作目錄內工作，保留舊來源、安裝版和備份。
- 保留既有未提交修改；不要把別人的改動當成自己的工作覆蓋。
- 先讀相關程式與現有 README／WORKFLOW，再做最小必要修改。不要加入無關系統或替換既有遊戲模式。

## 接手順序與知識管理

1. 接手先讀本檔、[HANDOFF.md](HANDOFF.md)、[CURRENT_STATUS.md](CURRENT_STATUS.md)、[DECISION_LOG.md](DECISION_LOG.md) 及 [相關系統文件](system-docs/README.md)。
2. 再確認 Git 分支、HEAD、未提交檔與工作目錄。追到實際程式入口、設定和測試，用證據核對文件。遇到落差先記錄現況與差異。
3. 完成開發、重要功能、重構或修復後，更新相關系統文件、CURRENT_STATUS 和 HANDOFF。有新決策更新 DECISION_LOG，有新問題更新 KNOWN_ISSUES。記下實際測試和結果、Git 基準、提交及未提交檔，留下可執行的下一步與驗收條件。
4. 多工具的分工、差異移交與各文件的維護範圍見 [DEVELOPMENT_RULES.md](DEVELOPMENT_RULES.md)。既有正式站、隱私、裝備和動畫限制仍以本檔及使用者當次指示為準。

## 檢查與上傳

1. 完成修改後執行 `npm run check`。這是對來源與遊戲進度的唯讀驗證，可產生必要編譯快取，但不得改資料、開麥克風、呼叫付費 API、讀真實孩子存檔或使用日常瀏覽器 profile。
2. 需要上傳時，由家長或已獲本次上傳授權的助理手動執行 `npm run sync`。
3. `sync` 必須重新執行檢查，全部通過後才可建立 commit 並 push 到已確認的私人 remote。失敗就停止；不得跳過檢查、強制推送或把失敗寫成成功。
4. 上傳前檢查將提交的檔案與差異，確認只有本次授權的來源／必要素材，沒有機密、孩子資料、內部報告或同步副本。

禁止背景自動推送、排程推送、監看檔案後自行上傳，或把完成一般修改當成上傳授權。`check`／`sync` 若尚未配置或無法完成，要清楚回報，不可換成空檢查。不得自行公開儲存庫或部署網站。

## 隱私與付費功能

- 不自動搬移舊 `.env`、憑證、瀏覽器資料、孩子存檔、逐字稿、錄音或家長備份。新環境的金鑰由家長自行在本機設定。
- 金鑰只供伺服器使用；不得進入前端、URL、版本控制、聊天、截圖或報告。私人 GitHub 同樣不能放機密或孩子個資。
- 三個孩子存檔與 Parent Test 必須保持隔離；既有 localStorage／IndexedDB 鍵名和進度不可重設。新增欄位須兼容舊存檔。
- 暱稱只作已核准的本機畫面與同機橋接顯示，不進入語音提示、URL 或上游 API。
- 任何真實語音端到端測試或付費生成都需要另外明確同意；一般驗證使用 synthetic fixture，且不保存原始麥克風音訊。
- 以 CURRENT_STATUS 確認正式測試站、HTTPS 和帳號入口。費用防濫用、兒童資料與 ZDR 以該功能實際核對結果為準，保留尚未驗證事項。

## 遊戲與內容品質

- 以意思是否回答當前問題判斷口說，不以完美文法或發音阻擋應得獎勵；沉默、亂答、反義或離題不能通過。
- 錯誤時給一句短、友善而具體的提示。固定任務不可被無關的即興問題取代。
- 角色名字、圖片、對話和獎勵要一致；選擇題須有唯一合理答案。
- 使用本機 runtime 素材；保留必要 manifest／generated JSON 與第三方授權，不把內部生成報告當成遊戲資料。

## 全專案動畫規範：禁止用變形補動作（強制）

- 適用於所有動作與顯示路徑，包括走路、待機、攻擊、道具使用、換裝示範頁、空島與洞穴實戰。不得用裁切後旋轉肢體、拉伸或壓縮身體、骨架或網格扭曲、局部縮放、拆接腰腿等手段代替缺少的姿勢格；也不得把上述做法保留為自動備援。
- 身體動作使用預先畫好的完整姿勢逐格播放。可替換的武器使用獨立圖層，依每格已定義的手掌握點、方向與遮擋順序疊放。握法不相容就另做姿勢，不移動手臂去湊武器。繪圖時可以整體等比例顯示、平移角色或定位道具，但不能因此改變人物比例或憑空製造動作。
- 示範頁、空島與洞穴對同一動作必須共用姿勢圖、握點資料與播放規則。缺少對應角色、服裝、方向或握法的素材就記為未完成；示範頁須明示缺項，實戰不得啟用該未完成動畫或偷偷改走變形路徑。既有變形程式碼不是新功能可沿用的例外。

### 角色攻擊動畫：先畫動作，再對握點

- 採用 RO 風格的分層逐格做法，使用本專案原創素材：先確認完整身體的備勢、出手、命中、收勢，再把武器圖層對到每格畫定的握點、朝向與前後遮擋。程式負責選格、播放和疊圖，不負責發明姿勢。
- 禁止裁手臂硬轉、拉伸身體、用程式旋轉錘子或反覆微調錘頭角度來補假動作。沒有合適的姿勢或透視格，就標明缺格並補畫；不得偷偷退回上述做法。已有合適逐格圖就沿用，不必為每個配件組合重畫人物。
- 依動作共用模板，不把所有武器套成揮劍。鐵錘必須畫出握柄、舉高、向面前目標由上往下敲、錘面先到、收回；走路持錘也是獨立姿勢，不得拿命中格當走路格。
- 獨立示範不等於已接入遊戲。交付前在不存檔的本機空島和洞穴，以男女角色實測四向走路接攻擊，逐格對照核准樣本的手、握點、武器落點和身體比例。方向鍵、幀數或自動檢查通過，不能取代實際畫面驗收；未驗的範圍要明列。

## 正式站裝備上架限制

使用者指示「暫時下架」持續有效，直到使用者明確指定該物品重新上架；「部署其他更新」不是重新上架的授權。不得因同步目錄、試打頁、快捷套裝或發布新動畫而重新開放。發布前以正式站候選版本檢查 My Room、商店、獎勵、裝備選單和快捷入口；仍能新取得或選用下架品時，不得放行。僅在 4326 隱藏不算通過。保留舊存檔的物品 ID、所有權及素材，不以刪存檔實作下架。

- 武器：斧頭（jade-training-axe）、三叉杖（cloud-trident）、鐵錘（bamboo-training-mallet）不得重新上架；既有下架武器清單也持續有效。
- 武器：Cloud Scoop（cloud-scoop）、Flower Mirror（lotus-hand-mirror）、Flower Disc（lotus-sun-disc）、Moon Wand（moon-scepter）暫時下架。Spirit charms（整個 aura 欄，含頭頂光圈、地板光圈與靈氣效果）暫停開放。保留既有 ID、所有權和素材。
- 武器：Flower Staff（lotus-wand）、Moon Glass（moon-magnifier）、Moon Lantern（moon-lantern）、Moon Sword（moon-practice-sword）暫時下架；Flower Sword（mist-flower-sword）與 Moon Drum（moon-tambourine）不在此次下架範圍。
- 武器：Wooden Sword 恢復上架；預設木劍（practice）及 My Room 的木劍（wooden-spirit-sword，舊名 Spirit Sword）均顯示為 Wooden Sword。同一個武器選單不重複列出；保留既有存檔 ID 與所有權。Moon Sword 仍下架。
- 可上架服裝僅 Cloud Robes（cloud-robes）及 Water Armor（waterfall-jade-armor，不是 jade-armor）；其他服裝全部暫時下架。保留既有資產與所有權。武器下架限制不變，不構成部署授權。
- 鞋維持先前的六套原配鞋範圍；Cloud Robes 服裝圖本身的鞋不受影響。
- 可上架頭飾僅 Bamboo Leaf Band、Silk Bow。披風及 Back 欄暫停開放；保留 Cloud Aura、Star Aura、Sun Guardian、Moon Guardian 的資料不代表授權重新開放 Back。

## 還原與交付

成功 commit 是可追溯的來源快照，不是孩子進度備份。需要還原時先保留未提交工作，優先用新的還原 commit；不得擅自清空工作目錄或改寫已上傳歷史。

交付時先說遊戲改了什麼，再簡述檢查結果與限制。沒有實際驗證就不要宣稱畫面、語音、效能或上傳已成功。

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
