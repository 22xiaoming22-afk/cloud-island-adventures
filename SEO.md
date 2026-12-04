# Skysprig／雲島冒險記 SEO 設定

這份配置準備搜尋引擎與社群分享的技術基礎，不代表已發布、完成正式帳號／口說驗收，或保證搜尋排名與收錄。

## 目前狀態：暫停搜尋收錄

依家長目前決定，唯一的源碼開關 `src/modules/Marketing/site-indexing.mjs` 保持 `SITE_INDEXING_ENABLED=false`，不從環境變數、Host 或網址參數讀取。

- 包含介紹首頁在內，HTML robots／Googlebot 皆為 noindex、nofollow。
- 全域 HTTP headers 與 Proxy 都附不收錄標記；全域設定也涵蓋未經 Proxy 的框架靜態資源，不更動原有 Auth、cookies 或回應狀態。
- `/robots.txt` 仍允許抓取，讓 Google 看得到 noindex，但不公告網站地圖；`/sitemap.xml` 暫為合法空內容。
- 不提交網站地圖、不要求建立索引，也不因為一般更新或更換環境設定就自行解除。
- 搜尋標題、canonical、分享圖及結構化資料保留備用。noindex 不等於封站，知道網址的人仍可依原本的登入規則存取；既有搜尋結果需要爬蟲重新讀取才會更新，不能保證立即消失。

本機配置只有在明確核准並部署後，才會套用到正式網站。每次發布須核對已檢查的 commit、Render Live 狀態與正式網址的實際回應；部署授權不代表同意開放搜尋收錄。

## 已準備的程式配置

- 唯一正式 origin：`https://skysprig.com`。Metadata 不以 Host、query、帳號或存檔產生網址。
- 首頁有獨立的繁體中文搜尋標題、描述、canonical、Open Graph 與 Twitter 大圖；分享圖是本機素材產生的 1200×630 PNG。
- RootLayout 以 noindex 為預設值。收錄開關啟用後，只有首頁、遊戲介紹、遊戲公告及已審核的隱私權政策會切換為可收錄。各頁使用自己的 canonical。
- 登入、註冊、密碼協助、帳號、遊戲、房間、labs、parents、island、API、Auth 回應有 X-Robots-Tag；原本的認證、狀態碼、轉址、cookies、存檔所有權與語音封鎖不改。
- `/robots.txt` 允許抓取，讓爬蟲看得到 noindex；不把 robots 當作權限保護。停收錄期間不公告網站地圖且 sitemap 為空；只有核准開放後才列這四個允許收錄的正式頁面，帳號、玩家、遊戲與票券網址持續排除。
- 首頁 JSON-LD 描述 WebSite、WebPage 與 FAQPage。畫面和 FAQPage 直接共用問答文字。
- 繁中介紹文件用 `zh-Hant`，遊戲入口保持英文語言標記；尚無獨立英文介紹頁，不捏造 hreflang。
- 本機雙葉網站圖示與 Apple touch icon；未新增分析、廣告、錄影回放或第三方追蹤 SDK。

## 上線切換清單

1. 先核對 `src/app/privacy/page.tsx` 的待確認事項，補上正式營運者、利用地區及保存與刪除流程。由營運者審閱後，把 `src/modules/Marketing/site-indexing.mjs` 中的 `PRIVACY_POLICY_APPROVED` 改為 `true`。測試站可以在 `SITE_INDEXING_ENABLED=false` 時先發布審閱完成的政策。
2. 確認手機實機支援範圍後，在 `src/modules/Marketing/faq.ts` 更新「可用什麼裝置？」。首頁 FAQ 和 FAQPage JSON-LD 會一起更新。
3. 取得開放搜尋收錄的指示後，才把 `site-indexing.mjs` 中的 `SITE_INDEXING_ENABLED` 改為 `true`。測試階段維持 `false`。
4. `src/app/robots.ts`、`src/app/sitemap.ts`、`src/modules/Marketing/seo.ts`、`src/proxy.ts` 和 `next.config.mjs` 會隨同一開關切換。sitemap 在政策審核後應恰好列出 `/`、`/about`、`/announcements` 和 `/privacy`。搜尋引擎可抓取頁面以讀取索引指示。
5. 使用 `npm run check` 重新檢查，按專案流程部署。上線後查這四頁的狀態碼、canonical、網頁 robots meta 與 HTTP 索引標頭。確認 `/play`、`/login`、`/signup`、`/account`、`/parents`、`/room` 等仍有 `noindex, nofollow`。確認首頁分享圖 `/share-image` 可由訪客取得。
6. 若已設定 Search Console，確認正式網址後提交 `https://skysprig.com/sitemap.xml`。需要建立網域資源時，由網域擁有者在 Search Console 取得 DNS TXT 並設定。首度分享更新後可用 FB／LINE 檢查實際預覽。

## 分享圖維護

`/share-image` 只讀固定本機美術與 SVG 字形輪廓，不接受使用者輸入、不讀金鑰，也不在 runtime 載入遠端字型。中文輪廓來自現有 Noto Sans TC、英文來自 Inter，必須保留：

- `public/fonts/NotoSansTC-OFL.txt`
- `public/fonts/Inter-OFL.txt`

固定 SVG 文字不是新的字型產品；使用基本字形加少量同色描邊，不宣稱為已驗證的可變字型 600 字重。修改名稱或分享文案時要同步更新輪廓、重新渲染，並確認中文字、尺寸與授權保留。

## 官方參考

- [Next.js Metadata](https://nextjs.org/docs/app/api-reference/functions/generate-metadata)
- [Next.js JSON-LD](https://nextjs.org/docs/app/guides/json-ld)
- [Google：noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing)
- [Google：建立與提交網站地圖](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- [Google：網站名稱](https://developers.google.com/search/docs/appearance/site-names)
