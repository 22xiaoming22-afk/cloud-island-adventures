# 家長邀請與存取權限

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
