# My Room

[架構](../ARCHITECTURE.md) · [數值來源](../GAME_BALANCE.md) · [裝備發布與動畫規範](../AGENTS.md)

- `/room` 進入 [SharedRoom.tsx](../src/modules/Room/SharedRoom.tsx) 與 [Room25D.tsx](../src/modules/Room/Room25D.tsx)，房景呈現和手機佈局分別看 [storybookScene.ts](../src/modules/Room/storybookScene.ts) 和 [readableInterface.css](../src/modules/Room/readableInterface.css)。
- 裝備與房間資料由 [catalog.ts](../src/modules/Room/catalog.ts)、[archivedGear.ts](../src/modules/Room/archivedGear.ts) 與 [roomCommands.ts](../src/modules/ServerProgress/roomCommands.ts) 接到本機或線上流程。確認預覽、穿戴和購買是否修改同一份玩家狀態。更換家具時比對位置、花費、所有權與存檔重載。
- [world-service.mjs](../src/modules/ServerProgress/world-service.mjs) 的 `bindWorldRoom` 把所需角色外觀與裝備投影到空島。空島的 Special finds 只列空島探索獎勵，完整房間裝備走 My Room。
- 靈寵聽力第二題由 [roomQuest.ts](../src/modules/Room/roomQuest.ts) 和 [RoomListening.tsx](../src/modules/Room/RoomListening.tsx) 提供。桌燈是題目的提示圖，桌子、床與椅子是可觸控或用鍵盤選擇的答案。沿用原錄音、輪替與學習紀錄。
- 動作相關入口包含 [authoredCombat.ts](../src/modules/Room/authoredCombat.ts)、[equipmentAction.ts](../src/modules/Room/equipmentAction.ts)、島嶼 [adventureRig.mjs](../outputs/sky-island-preview/rig/adventureRig.mjs)。更新原始姿勢與握點時查同步來源，按服裝、角色、四方向驗收；暫時下架的物品保留 ID 與舊所有權。

測試從 [上架限制](../scripts/released-gear.test.mjs)、[裝備預覽](../scripts/gear-attack-preview.test.mjs)、[房間素材](../scripts/room-scene-delivery.test.mjs) 開始。手機另測預覽時畫面可見、實際穿脫、返回不跳位、家具替換保留位置，以及相同裝備在各場景的外觀。
