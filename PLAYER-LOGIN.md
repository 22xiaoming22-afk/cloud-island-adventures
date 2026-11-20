# 玩家帳號與正式寄信

此文件描述本次來源實作及尚待人工啟用的部分，不是已部署或資安／法律合規證明。不建立真實玩家、不搬 Slot 1、不啟用網路口說、不購買付費方案。

## 玩家流程

1. 成年家長在 `/signup` 使用自己的信箱設定密碼；每個玩家使用不同家長信箱。
2. 在發出請求的同一 browser profile 開啟最新驗證信，PKCE 交換成功才繼續。
3. 帳號名稱服務已配置時，回到 `/account`，由家長設定 2–24 個英文字母、數字或底線的唯一名稱，以英文字母開頭，不分大小寫。名稱不能自行變更，保留系統名稱不能公開註冊。
4. 使用帳號＋原密碼登入；家長信箱登入仍保留。忘記密碼只輸入家長信箱，不公開名稱與信箱的對照。
5. 邀請資格、裝置所有權及登出機制不變；設定名稱不等於開通遊戲或取得任何管理權限。

這個登入名稱不是人物頭頂的暱稱。伺服器保存登入名稱、Auth UUID、同意版本／時間與短期防濫用計數；不複製 Auth 密碼或 email 到名稱表，不上傳孩子進度、逐字稿或錄音。

## 最小權限啟用

先審閱新 `player_usernames` migration、PGlite 測試與權限；取得明確核准後才對正確東京專案套用。private 不得加入 Data API exposed schemas。`skysprig_login` 僅可執行私有登入查找與限流函式，不能直接查 Auth／私表，也不是 service role。角色密碼與啟用由管理者親自設定，不由聊天傳送。

由 Supabase Connect 面板取得正確 pooler 主機與連線設定，依官方自訂角色格式使用專用角色。Render 只新增 server-only `PLAYER_LOGIN_DATABASE_URL`，**不能使用 postgres 管理者連線**。TLS 憑證驗證保持開啟，transaction pooler 不使用 prepared statements。連線字串由管理者直接輸入秘密環境欄位，不放 CLI、原始碼或截圖。若尚未設定，名稱登入保持關閉，既有 email 登入仍可使用。

名稱／全域／不透明來源桶有限流，未知名稱與錯誤密碼也消耗查找次數。過期桶由後續有效查找惰性清理，沒有新增定時刪除工作，另有數量硬上限。來源桶不是可信身分驗證；全域與名稱限額仍須生效。資料庫回傳預期失敗 JSON 以保留計數，伺服器不向瀏覽器回傳 email／UUID。未知名稱與已知名稱的回應耗時仍可能不同，不宣稱完全消除存在性推測；也不能取代主機層防 DDoS、Auth 註冊／密碼限流或獨立滲透測試。

migration 必須由已確認支援整份外層交易的工具套用；不要分段貼到 Dashboard 執行。PGlite 的回滾測試證明包在交易內可原子回滾，不代表任意遠端執行工具會自動使用交易。啟用前另查既有角色的雙向 membership、物件所有權、有效 ACL／PUBLIC 權限及連線限制；設定格式正確不等於實際資料庫／TLS 連線成功。

## Resend → Supabase SMTP

依 [Resend 官方 Supabase SMTP 指南](https://resend.com/docs/send-with-supabase-smtp)：先註冊 Resend 並驗證自己的寄信網域，再設定 Supabase Authentication → Email → SMTP Settings。

- Sender email：預定 `noreply@skysprig.com`；不必購買同名收信信箱。若需要接收家長回信，另設真實可收信地址。
- Sender name：`Skysprig 雲島冒險記`。
- SMTP host：`smtp.resend.com`，port `465`，username `resend`。
- SMTP password：專用 Resend API key，由家長親自填入 Supabase；不需要放入遊戲前端或 Render。
- DNS 只採 Resend 面板對此網域顯示的確切 DKIM／SPF／MX 等記錄，核准後添加。不猜數值、不覆寫網站 A／CNAME、不建立第二筆互相衝突的 SPF；需調整既有 SPF 時先審閱合併。
- 不為了快速登入關閉 email 確認，不放寬回呼 wildcard，不把點擊追蹤套到單次 Auth 連結。

註冊條款、新金鑰／密碼輸入與提交須由使用者親自完成。DNS／寄信權限變更先取得對該次變更的核准。設定畫面儲存、DNS 驗證成功與真的收信是三個不同里程碑。

## 尚待真人驗收

在隔離 browser profile，經家長同意用指定成人測試信箱完成：註冊 → 收信 → 同瀏覽器確認 → 設定名稱 → 名稱登入 → 兌換測試邀請 → 裝置確認 → 登出 → 重設密碼信 → 新密碼登入。測試密碼由家長親自輸入；不要使用或覆寫真實 Slot 1。再核對未驗證／未邀請／撤銷／錯誤密碼／未知名稱／超限與資料庫故障皆不放行。

## 口說不可用時

網路／production 口說仍關閉。必答 checkpoint 改為依既有可用性政策暫停，不累積不可用期間的時間／擊殺、不阻擋遊戲、不算答對、不發獎勵，也不覆寫各 Slot 原有開關。已開啟的必答視窗在可用性失去時關閉；恢復後從當下重新計時。這不是開啟兒童語音，API／麥克風安全限制完全保留。

發布需要另外核准 GitHub 上傳及 Render 部署；上傳程式不會自動套用 migration 或 SMTP。全站不收錄限制不變。
