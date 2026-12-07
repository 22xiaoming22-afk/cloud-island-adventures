# Sky Palace 與口說

[遊戲設計](../GAME_DESIGN.md) · [決策紀錄](../DECISION_LOG.md) · [成人試用](../ADULT-SPEAKING-TRIAL.md)

- [Sky Palace 路由](../src/app/play/sky-palace/page.tsx) 接入 [Cultivation](../src/modules/Cultivation) 或線上 [OnlinePalace.tsx](../src/modules/ServerProgress/OnlinePalace.tsx) 的相應模式。官網目前標示 Coming soon，公開玩法範圍待定。
- [PhraseAdventure](../src/modules/PhraseAdventure) 和 [Speaking](../src/modules/Speaking) 以固定場景或任務控制練習。作答以語意是否符合目標判斷。錯誤提示依 AGENTS 短而具體。
- [即時語音 API](../src/app/api/realtime/route.ts)、[成人試用 API](../src/app/api/adult-speaking/route.ts) 與 [口說幣 API](../src/app/api/speaking-coins/route.ts) 的權限、開關和工作階段分開。對應試用使用 OpenAI 做評估，受限試用的處理範圍見程式與 [資料庫與存檔](../DATABASE_SCHEMA.md)。一般兒童流程的家長同意設計待確認與驗收。正式啟用狀態不可由路由存在推定。
- 一般介面驗證使用固定錄音和合成作答。麥克風、實際語音請求、付費素材生成都按本次授權處理。診斷紀錄只記所需的狀態證據，留存疑問放入 [KNOWN_ISSUES.md](../KNOWN_ISSUES.md)。

驗證用 [口說幣交易測試](../scripts/speaking-coins.test.mjs) 和 [題庫測試](../scripts/speaking-coins-catalog.test.mjs)，搭配固定題目的語意、重試、資格和額度測試。
