# 遊戲數值與平衡

本文件是平衡規則的導覽。實際結算以對應模式的程式、資料表與測試為準。相同名稱在舊本機模式與正式線上模式可能使用不同結算路徑。

## 戰鬥與裝備

- [equipment.mjs](outputs/sky-island-preview/equipment.mjs) 的 `weapons` 設定武器範圍、冷卻及初始傷害。預設木劍 `practice` 的範圍是 1.85 格，冷卻 0.8 秒，初始傷害 1。Flower Sword 與 Star Sword 的資料範圍分別為 1.95 與 4 格，冷卻各 0.78 秒。投射物及各場景出招時序仍需讀各自的結算。
- [realmState.mjs](outputs/sky-island-preview/rig/realmState.mjs) 的 `rareDamage` 以 1 為基礎。持有並使用對應稀有劍時共用命中計數，每第 5 次結算為 2，計數歸零。`rareGuard` 在護甲生效時，每第 5 次符合條件的受擊擋一次。判定以呼叫這些函式的命中為準。
- 線上空島由 [world-engine.mjs](src/modules/ServerProgress/world-engine.mjs) 的 `applyWorldIntent` 驗證武器、冷卻、距離、碰撞和目標保護。戶外 `advanceOutdoorCombat` 的一般受擊減 1 HP，並設 2 秒免疫。洞穴和雪島各用 [caveAttack／caveStep](outputs/sky-island-preview/cave/caveEngine.mjs) 和 [attackSnow／stepSnow](outputs/sky-island-preview/cave/snowIsland.mjs)。飛劍另走 [world-flight.mjs](src/modules/ServerProgress/world-flight.mjs)。
- 裝備來源與數值是兩件事。是否允許取得或穿戴依 [AGENTS.md](AGENTS.md) 和 [archivedGear.ts](src/modules/Room/archivedGear.ts)。動畫握點與遮擋見 [My Room](system-docs/my-room.md)。

## 成長與回復

- [speakingHealth.ts](src/modules/Save/speakingHealth.ts) 的 `maxHeroHp` 為 5 加口說生命加成。符合條件且首次記錄的正確口說答案，依口說等級加 12、15、20 或 24 點。每 120 點增加 1 HP，加成上限 5 HP。能否取得口說生命加成依可用模式和資格確認。
- [adventureLevel.mjs](outputs/sky-island-preview/rig/adventureLevel.mjs) 以 `levelInfo` 從第 1 級開始累計，當級升級門檻為當級數乘 80 XP，上限第 10 級。獎勵來源與去重由 `advanceAdventureLevel` 處理，含獲救靈寵、回訪，以及符合條件的擊倒、建築和探索。
- [building.mjs](outputs/sky-island-preview/building.mjs) 的營火回復在符合暖區條件時每 3 秒加 1 HP，受角色最大 HP 限制。屋內、戰敗回家及各場景收尾另見 [空島世界](system-docs/cloudhaven.md)。

## 經濟與建築

- 一般冒險金幣與口說幣分開。正式帳號的冒險金幣由 [共用金幣 migration](supabase/migrations/20261204230000_shared_adventure_coins.sql) 中的 `credit_adventure_coin` 入帳。符合條件的野怪累計三隻、成功守夜、首次完成故事各可觸發 1 枚，共用 UTC 日上限 3 枚。重試不得重領，晚到收據仍受原日和入帳日上限。額度已滿時，原事件依原交易結束。
- 舊版 [economy.mjs](outputs/sky-island-preview/economy.mjs) 的 `countHunt`／`earnCoin` 維護按存檔與 UTC 日計算的收據，採創作模式或未連背包時跳過發放。不要將本機收據當成正式帳號的直接入帳證明。
- My Room 商品的價格從 [catalog.ts](src/modules/Room/catalog.ts)、各裝備目錄及線上 `online_catalog` 取得。調價須比對展示值、扣款及測試。口說幣另有資格、餘額和任務收據，見 [Sky Palace 與口說](system-docs/sky-palace-speaking.md)。
- 建造材料、合法地格、碰撞與編輯規則看 [construction.mjs](outputs/sky-island-preview/construction.mjs) 和 [homestead.mjs](outputs/sky-island-preview/homestead.mjs)。房屋總數與單棟樓層是不同限制。跨線上／本機入口的房數上限驗收見 [KNOWN_ISSUES.md](KNOWN_ISSUES.md)。

數值變更需有明確需求，並說明影響的場景、既有存檔、來源同步與驗收。每種武器完整數值按來源查閱。
