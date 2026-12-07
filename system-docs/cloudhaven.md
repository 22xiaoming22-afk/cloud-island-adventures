# Cloudhaven、洞穴與雪島

雪島營地使用靠近起點時可見的靜態方向箭頭；藍路提示可重聽原英文或中文錄音。其他提示及獎勵不變。

[遊戲架構](../ARCHITECTURE.md) · [平衡規則](../GAME_BALANCE.md) · [即時傳輸細節](../LIVE-WORLD.md)

- **入口與模式**。Next 同源入口 [島嶼 route.ts](../src/app/island/[[...path]]/route.ts)，遊戲 [game.mjs](../outputs/sky-island-preview/game.mjs)。`attachCloudScene` 把線上快照接到 `mountWorldInput`，`mountTouchPilot` 管理手機和選單。舊本機模式走自己的資料存放和判定路徑。
- **分場景**。[cave-ui.mjs](../outputs/sky-island-preview/cave-ui.mjs) 的 `mountCaveAdventure`、[snowIslandUI.mjs](../outputs/sky-island-preview/rig/snowIslandUI.mjs) 的 `mountSnowIsland` 和 [realmUI.mjs](../outputs/sky-island-preview/rig/realmUI.mjs) 的 `mountRealms` 對應不同畫面。線上 [世界引擎](../src/modules/ServerProgress/world-engine.mjs) 判斷入口距離與行動合法性，場景不得直接改帳號狀態。
- **房屋與物件**。[construction.mjs](../outputs/sky-island-preview/construction.mjs) 驗證放置和編輯，[homestead.mjs](../outputs/sky-island-preview/homestead.mjs) 處理室內、樓層與互動。建造預覽的位置須和伺服器能接受的位置一致。
- **提示與回饋**。[layout.mjs](../outputs/sky-island-preview/layout.mjs) 的 `organizeInterface` 管理分頁。[hintPresentation.mjs](../outputs/sky-island-preview/rig/hintPresentation.mjs) 管理地圖圖卡與固定語音重播。戰鬥或進度畫面需分清本地回饋和寫入確認，慢 checkpoint 等待保留場景。
- **風險邊界**。導航、地圖 hit test、虛擬搖桿、暗屏載入和持久化都可能跨場景。手機版應測開關選單、觸控取消及按住方向鍵時的輸入中斷、慢連線，以及切換場景前後是否仍能正確操作；一般驗證維持麥克風關閉。

驗證使用 [世界引擎測試](../scripts/server-world-engine.test.mjs)、[建築測試](../scripts/server-world-buildings.test.mjs)、[雪島同步動作測試](../scripts/snow-connected-motion.test.mjs)、[隔離瀏覽器 QA](../scripts/server-world-browser-qa.mjs)。已有 `--touch`、`--cave-pocket` 及即時測試變體，先查腳本和 [LIVE-WORLD.md](../LIVE-WORLD.md)。實機覆蓋見 [KNOWN_ISSUES.md](../KNOWN_ISSUES.md)。
