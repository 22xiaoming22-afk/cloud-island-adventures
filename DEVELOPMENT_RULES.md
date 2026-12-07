# 開發與多 AI 協作規範

[AGENTS.md](AGENTS.md) 是所有工具的共同規則入口。本文件補充分工、交接、文件維護與驗收。實際上傳與還原步驟以 [WORKFLOW.md](WORKFLOW.md) 為準。

## 換工具或多人並行

1. 把同一個私人儲存庫交給新工具，先指定基準 commit 與任務。若工具只讀自己的規則檔，將 `請先閱讀根目錄 AGENTS.md 與交接文件` 放在任務第一行。任何工具專用規則只做入口連結。
2. 由整合者建立任務，填上任務編號、預期結果、驗收步驟、基準 SHA、分支、worktree 路徑、預計改動檔案和可用權限。工作分支可用 `task/<簡短名稱>`。使用同一工作副本時由單一 AI 持有寫入權。
3. 以模組分工，例如空島輸入、燈籠題庫、My Room、美術與文件。共用輸入檔、全域外觀、migration、素材基線和發版文件先指定一位整合者。遇到重疊先同步分工再繼續。保留並查明原有的未提交檔。
4. 工作 AI 可依任務授權留本機分支、提交或差異。交接提供**確切 SHA** 或差異位置。本機未提交修改必須原地接手或由原負責人交付明確的差異；只 clone repo 只能取得已上傳的版本。
5. 整合者逐項閱讀差異、核對檔案範圍和測試，再於獨立候選版本整合。現有 `npm run sync` 和 pre-push hook 限制在指定私人 repo 的 `main`。需要遠端任務分支時先由整合者安排符合專案保護的流程，保留現有檢查，不自行改 hook。正式環境變更需有當次明確授權。

## 測試、資料與安全

- 從 [scripts/check.mjs](scripts/check.mjs) 判斷完整檢查。功能修改按 [AGENTS.md](AGENTS.md) 執行 `npm run check`。文檔修改驗證 Markdown、路徑與查核結果，發版前照常跑候選版本檢查。
- 以固定題庫與既有相容邏輯為準。角色、裝備、故事 ID、資料庫規則及獎勵不在無關任務內調整。動畫與下架限制直接引用 AGENTS 中的原規則。
- 本機與測試使用合成資料和獨立瀏覽器環境。憑證、正式玩家資料、口說資料、備份及費用資料留在核准環境，不進 Git、測試資料及交接文件。真實語音測試、付費生成、資料庫更動和正式部署各自依授權辦理。
- 測試結果記實際命令、對應版本、結果和限制。手機尺寸模擬、實機、離線資料庫和正式站結果分開描述。

## 各文件的權威範圍

| 文件 | 由它維護的內容 |
| --- | --- |
| [AGENTS](AGENTS.md) | 行為限制、遊戲規範與閱讀順序 |
| [README](README.md)／[SETUP](SETUP.md)／[WORKFLOW](WORKFLOW.md) | 本機入口、設定步驟與上傳操作 |
| [ARCHITECTURE](ARCHITECTURE.md)／[DATABASE_SCHEMA](DATABASE_SCHEMA.md) | 模組與資料流、schema 與存檔相容 |
| [GAME_DESIGN](GAME_DESIGN.md)／[GAME_BALANCE](GAME_BALANCE.md) | 產品玩法和數值結算入口 |
| [系統文件](system-docs/README.md) | 模組細節、跨模組入口與專項測試 |
| [DECISION_LOG](DECISION_LOG.md)／[ROADMAP](ROADMAP.md) | 決策理由、歷史與優先順序 |
| [CURRENT_STATUS](CURRENT_STATUS.md)／[HANDOFF](HANDOFF.md) | 功能狀態、目前工作樹與接手步驟 |
| [KNOWN_ISSUES](KNOWN_ISSUES.md)／[CHANGELOG](CHANGELOG.md) | 風險與待查事項、已確認發布日期及內容 |

文件與程式不一致時，先記來源與影響到 KNOWN_ISSUES，將真實行為和期望分開驗收。決策改變時追加新記錄，舊項增加關聯和狀態，保留原理由。

系統文件收在 `system-docs/`，可隨程式進入 Git。既有 `docs/` 是私密報告保留目錄，受 `.gitignore` 與上傳前安全掃描保護。

## 任務收尾清單

1. 核對相關系統文件，修改受影響內容，並在交接記錄核對過的文件。
2. 更新 CURRENT_STATUS 和 HANDOFF。填入基準版本、分支、實際提交或未提交檔、責任人與工作目錄。
3. 有決策就追加 DECISION_LOG，有新問題就更新 KNOWN_ISSUES。已確定發布日期才列入 CHANGELOG 的發布區。
4. 記測試命令、結果、未驗範圍、復原線索，以及下一個 AI 可直接執行的任務與通過條件。

狀態詞按情境使用 **已實作、已確認待實作、提案、已否決、已廢棄**。另分開標示發布證據和測試覆蓋。
