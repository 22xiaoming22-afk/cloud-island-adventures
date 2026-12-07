# Skysprig 技術架構

核對基準為 2026-12-07 的 main `0d09abe`。本文件是服務、入口和模組依賴的地圖。玩法見 [GAME_DESIGN.md](GAME_DESIGN.md)，資料模型見 [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md)，發布與工作樹狀態見 [CURRENT_STATUS.md](CURRENT_STATUS.md)。

## 執行方式與依賴

| 層 | 入口與責任 |
| --- | --- |
| 官網 | Next.js App Router 的 [src/app](src/app) 和 [Marketing](src/modules/Marketing)。`/`、`/about`、`/announcements`、`/privacy` 提供對外內容。收錄開關集中於 [site-indexing.mjs](src/modules/Marketing/site-indexing.mjs)。 |
| 家長存取與遊戲入口 | [proxy.ts](src/proxy.ts)、[ParentAccess](src/modules/ParentAccess) 和 [登入動作路由](src/app/parents/actions/route.ts)。`/play`、`/room` 和 `/island/` 在網路模式經過家長工作階段與權限檢查。 |
| 主選單與進度模式 | [OriginalAdventure.tsx](src/modules/Adventure/OriginalAdventure.tsx) 和 [ProgressModeBoundary.tsx](src/modules/ServerProgress/ProgressModeBoundary.tsx) 選擇對應畫面及存檔模式。`/api/game-progress` 負責線上遊戲進度讀寫。 |
| 空島及分場景 | [遊戲入口 game.mjs](outputs/sky-island-preview/game.mjs) 負責畫面、輸入與場景裝配。[world-engine.mjs](src/modules/ServerProgress/world-engine.mjs) 負責伺服器規則，並重用部分空島模組，包括建築、場景和戰鬥資料。 |
| My Room | [SharedRoom.tsx](src/modules/Room/SharedRoom.tsx) 和 [Room25D.tsx](src/modules/Room/Room25D.tsx) 呈現房間和裝備。線上裝備透過 [roomCommands.ts](src/modules/ServerProgress/roomCommands.ts) 進入帳號狀態，再由 `bindWorldRoom` 投影成空島所需資料。 |
| 燈籠小徑 | [StoryTrailAdventure.tsx](src/modules/PhraseAdventure/StoryTrailAdventure.tsx) 呈現故事與題目。[storyTrail.mjs](src/modules/PhraseAdventure/storyTrail.mjs) 配置故事與題型。線上作答由進度 API 和資料庫題庫驗證。 |
| Sky Palace 和口說 | [Sky Palace 路由](src/app/play/sky-palace/page.tsx)、[Cultivation](src/modules/Cultivation) 與 [Speaking](src/modules/Speaking) 分別處理場景、固定任務與受限口說。功能啟用條件見 [口說與 Sky Palace](system-docs/sky-palace-speaking.md)。 |
| 營運介面 | [Operations](src/modules/Operations)、[家長營運頁](src/app/parents/operations/page.tsx) 和 [營運 API](src/app/api/operations)。活動、遊玩時間和口說幣管理有各自的 API 與權限。 |

框架與啟動依賴以 [package.json](package.json)、鎖檔和 [render.yaml](render.yaml) 為準。開發可用 Next.js 和獨立 Node 島嶼服務。正式封裝由 [start-network.mjs](scripts/start-network.mjs) 讓網站與空島同源。建置先由 [build-island-client.mjs](scripts/build-island-client.mjs) 打包島嶼客戶端。正式部署地區的已確認資訊見 [CURRENT_STATUS.md](CURRENT_STATUS.md)。

## 線上資料流

1. 家長透過 Supabase Auth 驗證，Next.js 根據工作階段和存取條件開啟遊戲。
2. 房間或故事操作送往 [遊戲進度 API](src/app/api/game-progress/route.ts)，呼叫 `read_online_progress`／`command_online_progress`。交易端依帳號和 revision 更新狀態。
3. 空島瀏覽器提交行動意圖給 [遊戲世界 API](src/app/api/game-world/route.ts)。`executeWorld` 讀取 checkpoint、呼叫 `applyWorldIntent`、提交交易並傳回玩家可見的狀態。開啟即時傳輸時，`attachWorldSocket` 接手即時會話，checkpoint 仍經受限工作者持久化。
4. 帳號切換、斷線重連、存檔衝突和獎勵收據各有驗證。遊戲顯示收到即時動作與資料庫已確認持久化，是兩個不同節點。細節見 [空島世界](system-docs/cloudhaven.md) 和 [LIVE-WORLD.md](LIVE-WORLD.md)。

老版本地存檔、手動備份和線上權威進度的界線見 [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md)。功能是否可用要同時核對程式入口、環境開關、帳號資格與正式站驗收紀錄。

## 依賴與改動碰撞

- `game.mjs`、`rig/worldInput.mjs` 和 `rig/touchPilot.mjs` 會被多個空島場景共用。輸入、導航與畫面任務開始前先對齊負責人。
- `public/jade-ui.css` 跨官網 App Router 和島嶼入口載入。修改選擇器前先確認作用範圍，並檢查手機與桌面。
- 題庫、裝備與存檔存在共用 ID、生成檔或 SQL 對照。來源與生成方式看各系統文件。生成的素材基線由整合者在合併後重新核對。

[系統文件索引](system-docs/README.md) · [開發規範](DEVELOPMENT_RULES.md)
