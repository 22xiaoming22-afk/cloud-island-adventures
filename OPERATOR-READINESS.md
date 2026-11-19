# 正式後台第一階段（尚未啟用）

- 管理頁：`/parents/operations`。測試環境先用空白 Supabase 專案、兩個合成帳號；不得匯入正式存檔。環境必須啟用 `SKYSPRIG_OPERATOR_ENABLED=1`，伺服器的 `SKYSPRIG_OPERATOR_USER_ID` 與資料庫 `private.ops_admin` 必須指向同一個已驗證的 Auth UUID。不要放信箱、密碼或金鑰到來源。
- 註冊統計排除匿名和已刪除帳號。活動資料按台灣日切分；和「近兩分鐘在線」分開。只有同時開啟伺服器活動旗標 `SKYSPRIG_ACTIVITY_ENABLED=1` 和管理員資料列 `activity_enabled` 才會紀錄。同一人只有一列，時間由資料庫產生，位置採固定分類，不記自由文字、IP、URL 參數或錄音。現在接遊戲入口、房間、情境片語及口說頁；空島和洞穴的獨立畫布尚未掛接。
- 口說讀現有的 `SPEAKING_ALLOWED_USER_IDS` 和已驗證、已啟用的家長帳號。不發放口說權限、也不改成人試用或正式雲端語音限制。將來把修改權限接到資料庫時，授權與稽核必須是同一筆交易。伺服器用量來源未接前顯示「尚無紀錄」；用戶端計時及冷啟動不是帳單或可靠的語音秒數。
- 備份列沒有預設成功值。等備份工作在私人 R2 核對實際物件後，以專用範圍的憑證將結果回報；不要從「工作已排程」推論物件已寫入。

## 口說幣單帳號試行（尚未發布）

- 錢包與題目解鎖紀錄獨立於玩家存檔；migration 不新增帳號、不發幣、不匯入存檔，也不開啟語音。後台人工發幣沒有金流，不能購買或兌現。
- 伺服器旗標與資料庫權限預設關閉。等整套驗收後，只允許指定且已驗證的 Auth UUID：伺服器的 `SKYSPRIG_SPEAKING_COIN_PILOT_USER_ID` 必須與 `SKYSPRIG_OPERATOR_USER_ID` 一致，而且資料庫的 `private.ops_admin` 和 `private.speaking_coin_access` 都須允許該帳號發放。不要把信箱或 UUID 寫進程式，不批次授權。
- 正式遊戲三個口說入口共用整題錢包：Sky Palace、洞穴救援、空島同伴（含新手引導）。伺服器從原題庫重建問題，不接受瀏覽器指定評分或增加進度。扣幣、續做及拒絕跨帳號以合成帳號和本機資料庫驗證；不使用孩子的真實錄音或遊戲資料。
- 語音另外預設關閉。經獨立測試和資料保留條件核對後，才在正式站配置只可呼叫口說幣後端函式的 `skysprig_coin` 連線及語音旗標。不能用專案的管理金鑰替代受限連線。沒有正式語音能力時不能開新題扣幣；不以有幣取代口說權限。

## 驗收順序

1. 執行 `node scripts/operator-readiness.test.mjs`，以合成帳號在本機 Postgres 驗證隔離、逾期、台灣日切分及無紀錄狀態。
2. 在獨立測試環境用兩個測試帳號登入，確認拒絕非管理員、回訪不冒充在線，後台頁沒有用戶端權限密鑰。
3. 語音權限、正式語音驗收及發布包核對通過後，再開放單帳號試行。可信用量來源和 R2 回報應在接妥前保持「尚無紀錄」。

## Tokyo 正式庫準備紀錄（2026-11-19）

- 只套用 `operator_readiness`（遠端版本 `20261119103124`）與 `speaking_coin_wallet`（遠端版本 `20261119103137`）；本機檔案時間戳不同，不要直接重跑遷移或推送其他待處理遷移。
- 套用後確認 10 張新私有表啟用 RLS，管理員、試行白名單、錢包及流水均為空。專用角色是 `NOLOGIN`，只有三個口說幣後端函式的執行權，沒有錢包表的直接權限。沒有授權、發幣、變更玩家存檔或發布遊戲。

### Render 專用連線驗收

- 口說語音沿用伺服器上已有的 `OPENAI_API_KEY`，不要把本機金鑰搬到其他環境。以下只針對 Tokyo 的 `skysprig_coin` 專用登入；不使用 `postgres` 管理帳密或 Supabase 管理金鑰替代。
- 專用角色的密碼由家長在私下設定，以 Render 的秘密環境變數 `SKYSPRIG_SPEAKING_COIN_DATABASE_URL` 保存，不放 Git、聊天、指令引數或截圖。從本人 Terminal 用 `psql` 連上 Tokyo（管理密碼用互動提示輸入），確認目標是 Tokyo 且角色仍未開放登入，再用 `\password skysprig_coin` 互動設定獨立強密碼，成功後才執行 `alter role skysprig_coin login;`。這不更動權限範圍或任何玩家資料。不把含明文密碼的 SQL 貼到 Supabase SQL Editor。
- 若採 Supabase 共享 session pooler，端點用 Tokyo 專案的「Connect」資訊，登入名為 `skysprig_coin.<project-ref>`，不是 `postgres.<project-ref>`。Render 先用 **Save only**，不觸發部署。
- 專用連線在伺服器上使用 Supabase Dashboard 下載的公開 CA（`src/modules/Speaking/coinSupabaseCA.ts`），並驗證主機名稱；不使用系統信任庫替代，也不關閉憑證驗證。Supabase 輪替 CA 時需更新該公開憑證並重驗 TLS。
- 開放旗標維持關閉，直到專用 TLS 連線、單一帳號限制、既有語音與正式候選版本都驗過。遊戲狀態及開始題目前，伺服器會以唯讀查詢確認實際登入角色與三個口說幣函式的權限；連不上或權限不足時，不新增解鎖、不扣幣。這只驗資料庫，不取代成人實際麥克風測試。
- 遊戲麥克風預設封鎖。只有已通過 Auth 與有效遊戲會話核對、與唯一試行 UUID 相符、且通過錢包權限檢查的使用者，可在 HTTPS 同源的 Sky Palace、洞穴救援、空島同伴與新手引導使用。試打參數與其他頁面不開放；若瀏覽器回報該頁被政策封鎖，前端不送出解鎖扣幣。
