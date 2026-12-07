# 官網、家長帳號與營運

[網站架構](../ARCHITECTURE.md) · [資料庫](../DATABASE_SCHEMA.md) · [目前發布狀態](../CURRENT_STATUS.md)

- [Marketing](../src/modules/Marketing) 處理首頁、導覽、客服及 SEO。公告由 [announcements/page.tsx](../src/app/announcements/page.tsx) 維護。FAQ 與結構化資料共用來源 [faq.ts](../src/modules/Marketing/faq.ts)。公告使用可機讀的固定日期，與正式發布的台灣日期比對。[SEO.md](../SEO.md) 維護索引與 sitemap 的操作。
- [ParentAccess](../src/modules/ParentAccess) 負責家長登入、權限、對應裝置和模式。依程式檢查 [家長路由](../src/app/parents)、[現行驗證家長 migration](../supabase/migrations/20261126071007_open_verified_parent_access.sql) 及舊邀請相容的實際條件。[PARENT-ACCESS.md](../PARENT-ACCESS.md) 有早期設定紀錄。
- [Operations](../src/modules/Operations) 管理活動報表、統計和口說幣控制。[遊玩時間 API](../src/app/api/playtime/route.ts) 管理偏好及記錄。後台權限和報表資料與孩子遊戲分開驗收。
- 隱私頁在 [privacy/page.tsx](../src/app/privacy/page.tsx)。政策內容有確認與待核對事項，以 [KNOWN_ISSUES.md](../KNOWN_ISSUES.md) 登記落差。正式部署依 [WORKFLOW.md](../WORKFLOW.md) 的候選版與授權流程。

註冊頁說明每個家長信箱只能註冊一個玩家帳號。帳號頁共用頁尾只提醒不必填孩子的真名、生日或信箱，並連到既有的 `/privacy`。註冊的家長聲明仍在表單內；頁尾連結不是同意按鈕。

測試從 [SEO](../scripts/seo.test.mjs)、[帳號存取](../scripts/game-account-auth.test.mjs)、[遊玩時間](../scripts/playtime-statistics.test.mjs) 開始。正式驗收需區分公開內容、家長認證、個資動作，以及瀏覽器實際收到的版本。
