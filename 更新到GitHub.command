#!/bin/zsh
cd -- "${0:A:h}" || exit 1
npm run sync
cloud_island_result=$?
echo
if [ "$cloud_island_result" -eq 0 ]; then
  echo "流程完成。可關閉此視窗。"
else
  echo "更新已停止，沒有略過失敗檢查。請把錯誤訊息交給協作者排查。"
fi
read -r "cloud_island_close?按 Enter 關閉…"
exit "$cloud_island_result"
