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
- RootLayout 固定 noindex；介紹首頁也遵守關閉中的收錄總開關。日後明確核准啟用後，才只讓介紹首頁 index；帳號與遊戲頁維持不收錄。首頁 canonical 不放在全站 layout，避免其他頁被誤宣告為首頁。
- 登入、註冊、密碼協助、帳號、遊戲、房間、labs、parents、island、API、Auth 回應有 X-Robots-Tag；原本的認證、狀態碼、轉址、cookies、存檔所有權與語音封鎖不改。
- `/robots.txt` 允許抓取，讓爬蟲看得到 noindex；不把 robots 當作權限保護。停收錄期間不公告網站地圖且 sitemap 為空；只有核准開放後才列可收錄的正式首頁，永不列帳號、玩家、遊戲或票券網址，也不虛構更新時間。
- JSON-LD 只描述可見的 WebSite／WebPage 與品牌，安全序列化；沒有虛構評分、價格、評論、站內搜尋或尚未完成的功能。
- 繁中介紹文件用 `zh-Hant`，遊戲入口保持英文語言標記；尚無獨立英文介紹頁，不捏造 hreflang。
- 本機雙葉網站圖示與 Apple touch icon；未新增分析、廣告、錄影回放或第三方追蹤 SDK。

## 日後明確核准開放收錄時的手動步驟

目前不要執行以下開放步驟。需要先取得新的開放收錄決定，才可修改源碼開關、重新檢查並部署；不得由環境變數或日常更新自行解除。

1. 明確核准後才將收錄總開關改為 true，重新檢查並部署，核對 HTTPS、首頁 200、www／舊主機轉址與正式 canonical。只確認核准的介紹首頁改為 index，私人頁仍 noindex；維持暫停階段時不可套用這一步。
2. 由網域擁有者開啟 Google Search Console，建立 `skysprig.com` 的 Domain property，取得 Google 當次產生的 DNS TXT。
3. 審閱後，將該筆 TXT 加入 Namecheap。不要改動網站 A／CNAME、寄信 TXT／MX 或刪除其他紀錄；這份程式不會代為更動 DNS，也沒有填入假的驗證碼。
4. 驗證成功後，提交 `https://skysprig.com/sitemap.xml`，用網址審查檢查首頁並視需要要求建立索引。
5. 以 Search Console／Rich Results Test 檢視實際 HTML 與結構化資料；以社群平台預覽工具確認分享圖可公開讀取。不要把含驗證碼、玩家暱稱、slot 或票券的 URL 提交給外部工具。
6. 搜尋資料需要時間出現。網站地圖與結構化資料只是訊號，不保證收錄、特定標題、複合結果或排名。後續看實際索引、載入速度與內容品質，再擴充真正公開的介紹頁。

這份 SEO 配置不會建立 Search Console 資產、提交網站地圖、更新 DNS、啟用 Analytics 或自行發布正式站；正式部署仍須另外取得授權並完成驗證。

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
