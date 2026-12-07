# 資料庫與玩家存檔

權威來源為依時間排序的 [supabase/migrations](supabase/migrations)，包括後續重定義的函式。本文記錄 repo 可查到的 schema 和存取路徑。正式環境的已套用版本、開關及備份須另行核對。

## 帳號、進度與關聯

| 群組 | 表與關聯 | 入口與用途 |
| --- | --- | --- |
| 家長帳號 | Supabase `auth.users.id` 是帳號鍵。`public.parent_access` 保存家長存取狀態。私有 `invite_codes`、`invite_attempts` 與 `invite_campaigns` 保留歷史邀請機制。 | [家長動作路由](src/app/parents/actions/route.ts)；[初始存取 migration](supabase/migrations/20261031135733_parent_access.sql)；[驗證家長開放流程](supabase/migrations/20261126071007_open_verified_parent_access.sql)。 |
| 玩家名稱與工作階段 | `private.player_usernames` 與名稱限流表處理登入名稱。`private.game_session_head` 記錄帳號有效遊戲工作階段。 | [玩家名稱 migration](supabase/migrations/20261101111351_player_usernames.sql)；[單一帳號工作階段](supabase/migrations/20261102062324_single_account_adventure.sql)。 |
| 線上房間與故事 | `private.online_slots` 以帳號與 slot 保存版本化 JSON 狀態。`online_commands` 保存命令收據，`online_reward_events` 記錄獎勵事件。`online_catalog`、`online_questions` 支援伺服器驗證。日常單帳號線上流程走 Slot 1。 | [出處與 RPC](supabase/migrations/20261102014711_server_progress_authority.sql)；[進度 API](src/app/api/game-progress/route.ts)；[50 關題庫 migration](supabase/migrations/20261124122135_lantern_trail_fifty.sql)。 |
| 線上空島 | `private.world_checkpoint` 以帳號為主鍵，存 revision 與世界快照。`world_receipt` 依帳號與 request ID 記錄同一筆行動的結果，可關聯房間 revision。洞穴、雪島與房屋狀態依快照及命令處理。 | [checkpoint 與收據](supabase/migrations/20261102142045_server_world_checkpoints.sql)；[世界服務](src/modules/ServerProgress/world-service.mjs)；[共用金幣交易](supabase/migrations/20261204230000_shared_adventure_coins.sql)。 |
| 舊版帳號備份 | `private.game_admissions` 控制核准資格，`cloud_save_heads`／`cloud_save_versions` 按帳號、slot 及 revision 管理雲端副本。 | [雲端存檔 migration](supabase/migrations/20261101150347_account_cloud_saves.sql)；[CLOUD-SYNC.md](CLOUD-SYNC.md)。 |
| 營運與遊玩時間 | `private.ops_presence`、`ops_active_day`、`ops_insight_daily` 等記錄活動和診斷。`playtime_preference`、`playtime_visit` 等處理遊玩時間偏好與報表。 | [活動表](supabase/migrations/20261116154005_operator_readiness.sql)；[診斷表](supabase/migrations/20261124075322_ops_game_insights.sql)；[遊玩時間 migration](supabase/migrations/20261205114128_playtime_statistics.sql)。 |
| 口說試用與口說幣 | `private.adult_speaking_trials` 管理成人試用。`speaking_coin_access`、`speaking_coin_wallet`、`speaking_coin_run`、`speaking_coin_attempt`、`speaking_coin_event` 分別處理資格、錢包、任務、作答與異動。 | [成人試用表](supabase/migrations/20261102110449_adult_speaking_trial.sql)；[口說幣 migration](supabase/migrations/20261119034035_speaking_coin_wallet.sql)；[語音用量管理](supabase/migrations/20261119133813_speaking_coin_management.sql)。 |

私有表透過受限的伺服器角色或 RPC 使用。以實際 migration 核對每張表的 RLS、grants、外鍵與刪除行為。伺服器以已驗證的身分、工作階段與權限決定帳號。JSON 的實際欄位以型別、normalizer、RPC 與往返測試為準。

## 瀏覽器存檔與交易相容

- [Save/storage.ts](src/modules/Save/storage.ts) 的 `loadActiveSlot`、`normalizeSave` 及 [saveSafety.ts](src/modules/Save/saveSafety.ts) 管理本機 Slot、舊資料讀取和復原。[空島 persistence.mjs](outputs/sky-island-preview/persistence.mjs) 與 [slotStorage.mjs](outputs/sky-island-preview/rig/slotStorage.mjs) 管理本機世界相容。Parent Test 與真實存檔分開處理。
- 舊版備份與線上權威儲存並存。搬移或回復要核對帳號、slot、來源 revision 和目標是否已有進度。保留既有 ID 與舊資料，新增欄位提供版本相容或 normalization。
- 線上交易維持 revision 比對、同一 request ID 的重試行為，以及世界／房間獎勵的收據一致性。即時畫面收到更新與 checkpoint 寫入成功分別驗證。

## 遷移與驗證

新 schema 工作先核對目前 migration、目標專案與權限。原因、相容策略、資料保留、回復方法及驗證結果一起交接。已套用的版本保留原樣，以後續 migration 修正。正式 migration、權限或資料處理變更須有該次授權。測試從 [supabase/validation](supabase/validation) 和 [世界交易測試](scripts/server-world-persistence.test.mjs) 開始，搭配帳號切換、重複送出與舊存檔樣本的合成測試。

目前存在格式近似重複的本機 SQL 檔名和正式庫備份待查事項，見 [KNOWN_ISSUES.md](KNOWN_ISSUES.md)。
