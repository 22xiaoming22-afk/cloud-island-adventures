# 家長邀請與存取權限

## 單一帳號進度與登入裝置（未部署）

`20261102062324_single_account_adventure.sql` 排在既有雲端與新制交易 migration 之後。用經簽署的 `auth.jwt().session_id` 與 `auth.sessions` 核對最新登入；每個帳號只記已接受的最新登入時間與 session ID，不收裝置指紋。舊登入不能藉刷新 token、重開遊戲或新裝置登出而取回權限。原交易中的資料庫授權同時檢查登入，非第一份進度的 RPC 被拒絕；舊存檔資料列只封存，不改寫。應先在隔離 Supabase 驗證權限及登入流程，確認可回復版本，再另行核准部署；未套用 schema 前新版伺服器會拒絕遊玩，不會降級為多裝置。

## 伺服器交易核心（尚未啟用）

`20261102014711_server_progress_authority.sql` 由 CLI 建立，只在記憶體 PGlite 以合成資料測試，尚未套用東京專案。所有新表在 private schema 啟用 RLS 且無用戶端讀寫權限；只能呼叫以 `auth.uid()`、已驗證信箱及 active 遊戲資格授權的狹窄 RPC。正式權限與 Advisors、多連線鎖競爭及成本仍待驗證。

- `online_rollout` 預設不開啟任何人；網站環境開關亦預設 `0`。不得拿名字或 user metadata 授權。
- 轉換採人工核對的 `approved_revisions`（各 Slot 對應既有雲端版本）。有既存雲端存檔但未核對版本時拒絕轉換；版本已消失時停止，不另選新版本。有核准清單才讀取原始伺服器備份，不接受客戶端傳起始金幣、裝備或 save。
- 啟用 rollout 後立即凍結該帳號的舊快照寫入；已建立新制 Slot 後即使暫停 rollout，舊快照也不能覆蓋新帳本。舊備份仍可讀。**仍禁止直接啟用：房間已接入交易，但島嶼、戰鬥與獎勵路徑尚未切換，提前啟用會阻擋這些遊戲內容。**
- 每筆交易依帳號／Slot 鎖與 expected revision 執行；同一 UUID、同一指令重送返回原結果和最新帳本，改用同一 UUID 傳不同內容則拒絕。另一裝置的過期版本不自動重播購買。
- 僅允許初始化、購買、穿戴／卸除、擺放、選擇已有同伴、人物顯示資料、音樂／音效偏好、固定片語答案及領取已簽發獎勵。不得提供任意修改 coins/inventory、覆寫 snapshot 或回報「打贏」的通道。人物名稱不是身分或權限判定依據，也不送往語音服務。
- `online_reward_events` 只能由受信任伺服器未來的任務評估／戰鬥模擬簽發；API 使用者不能新增、修改或讀取此表。事件 source key 唯一且只能領取一次，領獎、金幣／物品更新與交易回執同一交易完成。目前還沒有接上實際事件生產者，不會憑空發獎。
- 接受的交易上限為每 Slot 每 UTC 日 5,000 次、每分鐘 60 次；重送回執不再扣次數。這不是全站 IP 防濫用方案。回執與獎勵事件目前保留到帳號刪除，必須先設計容量預算／安全歸檔政策再對外啟用。
- `src/modules/ServerProgress/client.mjs` 使用立即同源請求、小型持久指令佇列與 Web Locks。斷線保留原 UUID／版本，沒有確認不當作成功；錯誤帳號、關閉中的頁面與損毀佇列不套用回應。佇列不讀寫舊 Slot 儲存鍵，不含語音、逐字稿或學習觀察。

驗證指令：`node --test scripts/server-progress.test.mjs scripts/server-progress-client.test.mjs scripts/server-progress-routes.test.mjs scripts/server-progress-integration.test.mjs`。測試包括實際客戶端對記憶體 SQL 的遺失回覆重試、兩裝置版本衝突、介面指令轉換、帳號撤銷及只顯示已確認資料。PGlite 的 Promise 排程測試不是獨立 PostgreSQL 多連線併發壓力測試；即使離線測試全通過，也不可宣稱全遊戲已切換或防作弊已完成。

`OriginalAdventure` 現在於任何舊存檔 hook 執行前分流。新制 `OnlineAdventure` 只投影已確認狀態，實際共用房間與片語畫面送出小型指令；舊 `persistSave` 合併路徑不會被掛載。島嶼的舊同步啟動前也查核模式，新制帳號不會誤啟動本機存檔。

後續仍必須完整盤點並替換 `caveRescueSave`、`cloudhavenCredit` 以及島嶼各戰鬥／建築／採集路徑的本機獎勵寫入。保留本機畫面預測不等於信任本機進度；目前新制只供隔離合成驗收，所有正式開關維持關閉。`/labs/transaction-check/integration` 僅開發模式可用，需獨立合成 SQL 測試服務，不讀取正式帳號或孩子進度。

要重現房間整合驗收，先執行 `npm run dev -- --webpack --hostname 127.0.0.1 --port 3173`，在另一個終端執行 `node scripts/server-progress-browser-qa.mjs`，開啟 `http://127.0.0.1:3174/labs/transaction-check/integration`。不要啟用正式環境開關。測試有獨立的人工帳號、記憶體資料庫與 20 枚測試金幣；按「Lose the next reply」可檢查同筆購買僅扣一次，「Sign in on device B」可檢查舊裝置的寫入被拒，以及前景頁在下一次驗證後鎖定。結束時以 Ctrl-C 停止這兩個程序，不保留人工存檔。

## 2026-11-01 新增帳號名稱來源（尚待雲端核准）

`20261101111351_player_usernames.sql` 是 CLI 建立的新 migration，尚未因加入來源而套到東京專案。它只新增私有登入名稱／短期限流與本人 RPC，保留既有邀請 schema；專用 `skysprig_login` 初始為 NOLOGIN，沒有密碼或新憑證。詳細啟用、權限、TLS、交易與 Resend SMTP 步驟見 [PLAYER-LOGIN.md](../PLAYER-LOGIN.md)。

`node --test scripts/player-usernames-database.test.mjs scripts/player-login-server.test.mjs` 使用合成資料，不能取代真專案權限目錄、Advisors、pooler 連線或真人寄信／登入驗收。下文原始 parent-access 驗收說明只適用既有邀請功能，不代表新帳號名稱 migration 已上線。

這一層只保存家長帳號的存取狀態、同意版本／時間、邀請碼雜湊及兌換限流。沒有兒童帳號、暱稱、學習歷程、逐字稿、原始錄音或遊戲雲端存檔。Supabase Auth另行管理家長登入與email驗證；本migration不建立真實帳號或自動連線。

正式migration由Supabase CLI建立，套用後與東京雲端回傳的歷史版本對齊為 `supabase/migrations/20261031135733_parent_access.sql`；只有這一份正式版本，SQL內容未因對齊而更動。正式檔不自行BEGIN或COMMIT，由migration工具的外層交易整份套用。東京已套用並通過交易內合成驗收，但不等於實際郵件／登入／兌碼全流程或公開上線。

## 首次設定

1. 在自己管理的Supabase專案開啟email確認，核對Auth設定與允許的回呼網址。
2. 東京第一份正式migration已套用，不必重建或再次套用。其他環境須完成安全檢查、Advisors與核准後，才以受控migration工具及其外層交易套用。維護者日後新增schema變更時，先確認 `supabase migration new --help`，再透過CLI建立下一份migration；不自行捏造檔名，也不改寫已套用歷史。離線PGlite檢查不取代真專案Advisors或部署驗收。
3. migration由工具以單一外層交易執行，重跑不刪除既有資料。它假設標準Supabase `auth.users`、`auth.uid()`、`anon`及`authenticated`已存在。首次套用前請確認沒有同名但不同結構的自建資料表／額外政策；不要為了通過錯誤而刪除原資料。
4. `private`不能列入Data API exposed schemas。PUBLIC與anon沒有private schema或函式權限。authenticated只有private schema的USAGE（無CREATE），以及單一兌換實作的EXECUTE；**沒有私表權限**。public RPC是SECURITY INVOKER wrapper，只有private內的實作是SECURITY DEFINER，並在函式內再次查核身分、email、同意與限流。

PostgreSQL的全域預設會給PUBLIC新函式的EXECUTE權限，僅在private schema設定REVOKE不能抵銷它。因此migration也對**執行migration的角色所建立的未來函式**撤銷全域預設PUBLIC／anon／authenticated EXECUTE；未來要公開的RPC應各自明確GRANT。這不改其他建立者的預設。另僅在偵測到Dashboard的 `public.rls_auto_enable()` event-trigger handler時，撤銷API角色對該管理函式的EXECUTE，保留自動RLS事件觸發器；沒有修改Auth／Realtime服務內部結構。

一般網站伺服器不需要service_role金鑰來產生或兌換邀請碼；請勿把管理金鑰放入前端、URL、CLI參數或版本控制。

## 產生一張邀請碼

明確需要邀請一位家長時，管理者手動執行：

```bash
node scripts/create-parent-invite.mjs --help
node scripts/create-parent-invite.mjs
node scripts/create-parent-invite.mjs --days 3
```

`--help`不產生碼。一般執行使用 `crypto.randomBytes(16)` 產生32個小寫hex字元，顯示為8組4碼，預設7天有效；可選1–30天。

工具只向stdout顯示一份給家長的明文碼，以及**不含明文碼**的SHA256雜湊INSERT SQL。它不讀 `.env`、不建立檔案、不連線資料庫、不呼叫API，也不需要service_role。將SQL部分貼到自己專案的Dashboard SQL Editor；私下把顯示碼交給指定家長。

**整段stdout包含敏感的單次邀請碼，不可commit、放入issue、聊天紀錄、公開截圖、分析系統或CI log。** 不要以 `npm run check` 自動產生碼；測試只使用注入的固定人工entropy。若碼外洩，可由管理者按雜湊提早設定 `expires_at`；不必把明文存進資料庫。

## 網站呼叫契約

家長登入並確認email後，呼叫：

```ts
supabase.rpc('redeem_parent_invite', {
  invite_code: normalizedCode,
  policy_version: 'parent-access-v1-20261031',
  consent: true,
});
```

UI可接受8組4碼的顯示格式，呼叫前只移除破折號、修剪頭尾空白並轉小寫；RPC只接受恰好32個小寫hex字元。不要把任意非hex符號全部刪掉以「修好」輸入。不要把碼放進URL。

呼叫者不能指定user_id；資料庫只使用Supabase驗證後的 `auth.uid()`，且再次檢查 `auth.users.email_confirmed_at`。不採信 `user_metadata` 中的state、role或同意旗標。

回應皆為JSONB：

| reason | ok | 意義 |
| --- | --- | --- |
| `ok` | true | 成功，或此家長原本已active，不消耗另一張碼 |
| `unauthenticated` | false | 已進入函式但沒有有效uid；anon本身無EXECUTE權限 |
| `email_unconfirmed` | false | 找不到已確認email的家長 |
| `consent_required` | false | 同意不是true，或版本不精確符合 |
| `access_revoked` | false | 已撤銷；新碼及metadata不能自行恢復 |
| `invalid_code` | false | 格式不符、未知、過期或已兌換；不區分原因 |
| `rate_limited` | false | 10分鐘內已嘗試5次；另有整數 `retryAfterSeconds` |

`parent_access`只允許authenticated讀自己的資料列，沒有用戶端INSERT／UPDATE／DELETE權限。撤銷後仍能讀自己的revoked狀態，供網站顯示說明；不能看到其他家長。

## 單次兌換與限流

同一位家長的呼叫先鎖定私有attempt資料列；同一張邀請碼再以 `FOR UPDATE` 鎖定。新增active存取與標記碼已用是同一交易，不會讓兩位家長各消耗同一張碼。已active且同意／版本正確的重試不消耗額外碼或次數；revoked帳號不會被覆寫。

只有已驗證email的家長可嘗試兌換。每位家長每10分鐘最多5次，格式錯誤或未同意的請求也計入；達限後不查碼，視窗屆滿才重設。即使透過直接SQL呼叫private實作，也會執行同一組查核與限流；private不公開於Data API，USAGE／EXECUTE並不允許讀取或修改私表。這是**每帳號**限流，不是IP／跨帳號防濫用，不能取代上線前的註冊控制及伺服器防護。

預期失敗以JSON返回、不RAISE，所以正常RPC交易會commit失敗計數；並非宣稱PostgreSQL能越過外層ROLLBACK。連線中斷、資料庫故障或外層交易回滾仍遵循PostgreSQL交易語意。不要在應用程式收到 `{ok:false}` 後刻意回滾同一個資料庫交易。

## 管理者撤銷

在受信任的Dashboard SQL Editor使用實際家長Auth UUID：

```sql
update public.parent_access
set state = 'revoked'
where user_id = '<parent-auth-uuid>'::uuid;
```

只影響家長入口權限，不刪除這個瀏覽器的孩子本機進度。恢復必須是經人工核准的管理操作，RPC不能恢復。刪除Auth帳號會cascade移除access與attempt資料列；已用邀請碼仍保留已用時間，不會因帳號刪除而再次生效。

## 免費離線驗證

```bash
node --test scripts/parent-database.test.mjs
```

測試使用dev dependency `@electric-sql/pglite` 的真正記憶體PostgreSQL，不提供資料庫路徑，不連線Supabase。它建立人工Auth schema／roles，實際執行migration、RPC、RLS及權限測試，包括匿名／未驗證email、不同家長隔離、過期／重播／撤銷、限流失敗計數、單次兌換與hash-only CLI。缺少PGlite會失敗，不跳過資料庫驗證。單引擎排隊交易測試不是外部多連線壓力測試；並行安全仍依賴SQL資料列鎖與同一交易的原子更新。

設計依據：[官方函式權限說明](https://supabase.com/docs/guides/database/functions#secure-a-database-function)、[Data API安全邊界](https://supabase.com/docs/guides/api/securing-your-api)。public表的本人RLS查詢使用主鍵索引，兌換碼雜湊為主鍵，`redeemed_by`外鍵另有索引，避免刪除家長帳號時掃描整張邀請表。

## 管理者審閱用驗收草稿

東京已使用 `parent-access.no-ddl.rollback.sql` 完整交易驗收，11／11 通過且最後ROLLBACK；隨後確認人工Auth、存取、邀請與限流資料均為0。此版本不執行DDL，不建立TEMP表。對應 `scripts/parent-database-no-ddl.test.mjs` 也在離線引擎實際執行並確認回滾。以下保留其他環境執行前的審閱條件，不可因此對任意專案自動重跑。

`supabase/validation/parent-access.catalog.sql`完全唯讀，只查物件、權限、RLS、索引及所需Auth欄位的中繼資料，不讀家長或邀請資料列。它也列出private現有物件，避免在共享schema有其他功能時盲目套用全schema權限調整。

catalog中的 `pgrst.db_schemas`只是資料庫可見的hint；NULL或沒有role setting不能證明private未公開。須另外由管理者以Dashboard／唯讀平台設定核對Data API exposed schemas，**private不可列入**。檢視實際專案的Advisors、函式owner及額外policy後，再決定是否套用CLI正式migration。

`supabase/validation/parent-access.rollback.sql`是另一份**尚未授權執行的驗收草稿，不是migration**。主代理／管理者審閱後才可在已核准專案以單一完整交易執行；它不建立或修改Auth服務擁有的schema／table／function／trigger結構。僅在交易內插入沒有email、密碼或session的人工UUID，所有邀請都已過期或初始即標記已使用，沒有新的可兌換邀請碼。

執行前還要檢查catalog稿列出的非internal `auth.users` triggers及其他Auth hooks。若已有未知的外部HTTP、email或其他副作用，先停止並人工核對；SQL的ROLLBACK不能撤回已發出的外部請求。本草稿不會自行檢視未知函式body／trigger參數，避免讀到其中可能誤放的機密。

這份稿驗證匿名拒絕、本人RLS、私表與client寫入拒絕、active冪等、未驗證email／revoked／過期／已用碼拒絕，以及wrapper與private實作共用的DB限流。11項結果只回傳名稱、通過與否及一般說明，不輸出UUID、碼或任何既有使用者內容；最後固定ROLLBACK。不可改成COMMIT，也不要分段執行；若工具不顯示ROLLBACK前的SELECT結果，先確認工具的多結果支援，不可為取得結果而移除ROLLBACK。發生SQL錯誤時，應先在同一連線ROLLBACK再離開。

正向首次兌換及競爭同碼的單次性仍只在記憶體PGlite驗證；若要在雲端測這些正向分支，需要另行核准交易內短期合成邀請。驗收稿不能證明跨多連線併發、email送達、實際登入或整個網站授權已通過。離線套件也實跑兩份驗收SQL並檢查ROLLBACK前後人工資料數量與角色一致。

這些檢查不代表已部署、獨立資安稽核、完整身分驗證驗收或兒童語音／ZDR合規確認；語音與其他公開營運限制仍依主README。
