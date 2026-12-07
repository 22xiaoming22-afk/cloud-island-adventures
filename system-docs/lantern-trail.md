# 燈籠小徑

第 40–42 關以固定故事 ID 指定先後、原因及位置例句。進入讀句題組前播放例句，接著由孩子點「換我試試」。續玩填空時，「先複習這組句子」讀取本關實際五題的完整句；可隨時回到原題。示範與複習均不寫入作答紀錄。

看圖找字答對後，依當關的作答詞取出後續填空的完整例句，顯示並播放既有句子錄音。填空答對時也補成整句並可重聽。驗收用第 9 關雨傘的兩道題。

正式故事題的題圖與選項區水平置中。water 在選關縮圖、單字學習及作答時使用水滴，cup 和 jug 保有各自的器皿圖。驗收可用第 2 關第 4、13 題比對。

主選單和第一關預習各可點中文或 English 重聽操作。第一關的整張圖卡播放原單字錄音；定義收在展開區。教學音檔位於 `public/assets/cultivation/first-steps-v1`，不加入答題選項或提示答案。

地圖先顯示建議下一關與選關卡片。玩法說明及拼讀徽章圖鑑放在關卡下方，預設收合。驗收時確認手機首屏可按建議關卡，展開收藏可見徽章進度。

[玩法](../GAME_DESIGN.md) · [進度儲存](../DATABASE_SCHEMA.md) · [金幣](../GAME_BALANCE.md)

- 從 `/play` 的燈籠小徑入口開啟 [StoryTrailAdventure.tsx](../src/modules/PhraseAdventure/StoryTrailAdventure.tsx)。[storyTrail.mjs](../src/modules/PhraseAdventure/storyTrail.mjs) 的 `storyLevels` 由生命主題題庫順序形成，`storyById` 以穩定 ID 索引。顯示關序只供導覽。新故事和題型切換保留既有 ID 和進度對應。
- `storyQuestionMode` 決定聽音與線索題類。橋接、拼讀和早期回顧分別參考 [storyTrailBridges.mjs](../src/modules/PhraseAdventure/storyTrailBridges.mjs)、[lanternPhonics.mjs](../src/modules/PhraseAdventure/lanternPhonics.mjs) 與 `earlierReviewStory`。避免用顯示數字取代故事關聯。
- 預習頁的中文提示使用 `openingZh`，用固定故事 ID 對應英文開場句與既有錄音。`intro` 保留故事摘要用途。新增故事時一併補上開場句翻譯。
- 關後播放按固定故事 ID 區分單字、短句與連貫情節。單字／短句頁用「跳過複習」，地圖的重聽入口顯示對應內容。改動播放內容時一併確認標題。
- 約定的題目和故事內容以源題庫、音訊 manifest 與對應資產為準。圖、字、答案和錄音要一併核對。[故事音檔驗證](../scripts/story-trail-marin.test.mjs) 是其中一個檢查入口。
- 同一關可用「上一題」回看已答題目與發音。回看位置與目前作答位置分開，不提交答案、重複計分或更改續玩位置。回地圖再進入時承接作答位置。休息畫面也可回看前一題。
- 線上答題由 [進度 API](../src/app/api/game-progress/route.ts) 和 [50 關 migration](../supabase/migrations/20261124122135_lantern_trail_fifty.sql) 對照題庫。本機由 [phraseAdventureProgress.ts](../src/modules/Save/phraseAdventureProgress.ts) 保存。複習和徽章以固定 ID 讀取。口說／辨音與故事金幣依各自功能的實際資格結算。

驗證使用 [故事題庫](../scripts/story-trail.test.mjs)、[聽讀評量](../scripts/story-trail-assessment.test.mjs)、[早期回顧](../scripts/early-review-account.test.mjs)。改題或換序時用有舊紀錄的合成帳號驗證回顧開放、拼讀在正確故事後、建議下一關和舊進度，並用新紀錄驗證新故事從 0 開始。
