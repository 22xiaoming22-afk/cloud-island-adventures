# AI 開發交接

本機候選已加入第 40–42 關讀句示範與填空續玩複習。已用瀏覽器測過三個示範的播放與出題，以及第 9、50 關續玩、複習、返回與作答。845 項測試及建置通過，尚未部署。

本機候選已加入填空前的例句示範。第 9 關雨傘題已在手機與桌面尺寸確認完整句顯示、自動播放及重聽；843 項測試及建置通過。尚未部署。

燈籠小徑題圖置中與 water 插圖已修改。以合成存檔在手機和桌面寬度逐關驗收 50 關的看圖找字，另驗第 2 關 water 聽音題。尚未發布。

本機候選（基準 `0d09abe`）：主選單、第一關預習及雪島營地改為圖像指引，旁白可手動重聽。一般與複習題目、既有發音、進度規則不變。隔離副本 838 項測試、型別、素材與建置通過。未提交或部署。

燈籠小徑地圖版面已在本機驗收，基準為 `0d09abe`。手機與桌面可從首屏進入建議關卡，838 項測試與建置通過。此項尚待發布。

更新日 2026-12-07（台灣時間）。這份文件只記最新交接，決策歷史留在 [DECISION_LOG.md](DECISION_LOG.md)，正式發布歷史留在 [CHANGELOG.md](CHANGELOG.md)。

## 接手順序

讀 [AGENTS.md](AGENTS.md)、本頁、[CURRENT_STATUS.md](CURRENT_STATUS.md)、[DECISION_LOG.md](DECISION_LOG.md) 和 [相關系統文件](system-docs/README.md)。再在指定工作目錄查 Git 和實際入口。若別的工具讀到上一次的快照，以目前 Git 和程式核對差異。

```bash
git status --short --branch
git rev-parse --short HEAD
git worktree list
git diff --stat
git log -8 --oneline
```

## 最新開發交接

- My Room 靈寵聽力將吊掛燈籠圖換成透明底桌燈，第二題只需點桌子、床、椅子其中一張。改動在 [RoomListening](src/modules/Room/RoomListening.tsx)、[roomQuest](src/modules/Room/roomQuest.ts) 與 [圖卡](public/assets/room/furniture-preview-v1/quiz-table-lamp-v1.webp)，保留錄音、答題記錄與輪替。基準 `main`／`0d09abe`，尚未提交或發布，既有工作樹差異保留。`npm run check` 全套 843 項及建置通過。用 390px Chrome 與合成角色確認三種位置題、錯誤重聽、答對後完成及新圖載入。發布後用三次 My Room 靈寵拜訪驗收全部位置。

- 燈籠小徑逐關核對了 50 關的關後播放內容，14 關用單字複習標題、10 關用短句複習標題，地圖重聽與跳過按鈕同步。基準 `main`／`0d09abe`，本項尚未提交或發布，區分規則在 [燈籠小徑元件](src/modules/PhraseAdventure/StoryTrailAdventure.tsx)。18 項相關測試及 `npm run check` 全套 841 項與建置通過。390px Chrome 實際答完第一關，驗收中文標題、跳過至完成頁、從地圖重聽。發布後重跑第一關與一關短句複習，並確認有連貫情節的關卡仍使用故事標示。

- 燈籠小徑 50 關預習的中文改為英文開場句的對應翻譯。基準 `main`／`0d09abe`，尚未提交或發布，其他既有工作樹差異保留。修改 [題庫](src/modules/PhraseAdventure/storyTrail.mjs) 與型別、[預習元件](src/modules/PhraseAdventure/StoryTrailAdventure.tsx)、[回歸測試](scripts/story-trail-assessment.test.mjs) 及素材檢查指紋。音檔、題目與進度鍵未改。29 項相關測試及 `npm run check` 全套 840 項與建置通過。390px Chrome 實測第一關中英句配對與中文提示開關通過。發布後以第 1 關及任一後續關的預習畫面驗收。

- 註冊頁修正家長信箱說明。基準 `main`／`0d09abe`，本項仍未提交或發布。修改 [AccountPages.tsx](src/modules/ParentAccess/AccountPages.tsx) 與 [帳號 UI 測試](scripts/game-account-ui.test.mjs)。本機 `/signup` 已顯示新文案，正式 `/signup` 仍顯示舊句。帳號 UI 12 項及 `npm run check` 全套 839 項與建置通過。發布後驗收公開註冊頁顯示新句，兩種登入模式的補充說明均保留。

- 燈籠小徑新增同關「上一題」。本機 `main` 基準為 `0d09abe`，本項尚未提交及發布。變更在 [題目元件](src/modules/PhraseAdventure/StoryTrailAdventure.tsx)、[樣式](src/modules/PhraseAdventure/TrailAdventure.module.css)、[回歸測試](scripts/story-trail-assessment.test.mjs) 與素材檢查的元件指紋。題庫與素材清單相同。
- 工作樹另有既有的燈籠小徑地圖整理、家長頁、公告與交接文件修改。相關元件包含既有地圖差異，整合時依任務審閱。
- 16 項燈籠小徑測試與全套 838 項測試通過。私密資料掃描、TypeScript、素材檢查通過。Lint 有 3 項既有警告。完整檢查最後一階段首次遇到建置鎖，單獨重跑 npm run build 通過。以獨立 Chrome 設定檔、390px 寬度和合成角色，實際從第 1 關第 3 題回看第 2 題並返回第 3 題。沒有瀏覽器例外。
- 候選驗收可重跑第 1 關第 3 題回看、休息畫面第 10／11 題切換，以及回地圖後續玩。進度只由實際答題改變，且回看可播放原題音訊。

## 前次文件整理快照

- 專案為 Skysprig 的 Cloud Island Adventures 私人 repo。基準分支 `main` 和基準提交 `0d09abe`。查核時本機追蹤的 `origin/main` 與 HEAD 一致。最近一次已查證的正式 commit 及時間見 [CURRENT_STATUS.md](CURRENT_STATUS.md)。
- 本輪只新增或整理 Markdown，內容包括架構、玩法、資料、平衡、規則、決策、路線圖、狀態、風險、發布紀錄和系統文件。
- 前一項尚未提交的是 [公告頁](src/app/announcements/page.tsx) 與 [公告樣式](src/app/announcements/announcements.module.css)，包含台灣上線日期及近期公告。另有六個先前即存在的未追蹤檔，為島嶼 `touchPilot`、`worldInput`、`style` 各自的 `3`／`4` 編號副本。用途未確認。交接時保留原檔，暫存或發布前由持有人確認範圍。
- 本次沒有接觸遊戲、戰鬥、數值、schema、存檔或正式設定。本輪文件與公告差異仍留在本機，尚未提交、推送或部署。

## 測試證據與限制

- 12 月 7 日另於 `main@0d09abe` 上調整 `ParentForm.tsx` 與其 CSS 的共用隱私頁尾，未部署。帳號 UI 測試 `node --test scripts/game-account-ui.test.mjs` 11 項通過，涵蓋登入、註冊、密碼協助頁的短文和連結；未使用真實帳號。公告及其他工作樹差異不屬於此修改。

- 公告任務以 SEO fixture 加上公告日期與排序檢查，22 項通過。這是本機 SSR 驗證。
- 前輪石紋與地圖選單有隔離手機尺寸測試；832 項完整檢查曾在該隔離候選環境通過。此數字屬先前候選版本。
- 本輪 20 份 Markdown 可納入版控，272 個相對連結皆可解析。`git diff --check` 和 `npm run audit:security` 通過，私密資料掃描沒有發現項目。`node --test scripts/seo.test.mjs scripts/check-repository-security.test.mjs` 共 42 項通過。
- 本輪沒有執行完整建置、真實登入、玩家存檔、資料庫遷移、錄音或正式瀏覽器流程。
- 已知落差與未驗證項目見 [KNOWN_ISSUES.md](KNOWN_ISSUES.md)。

## 下一位 AI 可直接接的任務

1. **文件移交**。在新工具開啟同一私人 repo，核對本頁基準與實際 Git。通過條件是讀到本批 Markdown、能定位對應模組，並釐清公告與副本各由誰持有。只有確定文件已交付到新工作目錄，才算工具切換完成。
2. **公告候選驗收**。由整合者在授權範圍整理公告兩檔，使用本機 `/announcements` 核對四則日期、排序與窄版排列。通過條件是日期和發布記錄吻合，工作樹沒有夾帶無關副本。正式發布另走 [WORKFLOW.md](WORKFLOW.md)。
3. **手機回歸**。在合成環境重跑空島、洞穴、雪島和 My Room 場景，再依測試授權用 iPhone Safari 驗收。通過條件見 [ROADMAP.md](ROADMAP.md) 的手機和連線品質項。

## 下次更新本頁時填寫

任務／負責人、基準分支和 SHA、另有工作的檔案、這次改動檔、測試命令及結果、已知風險、待確認項目、下一步和通過條件。如已提交，附實際 commit；如未提交，附可追蹤的工作目錄或差異位置。
