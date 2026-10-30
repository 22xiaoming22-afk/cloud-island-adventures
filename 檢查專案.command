#!/bin/zsh
cd -- "${0:A:h}" || exit 1
npm run check
cloud_island_result=$?
echo
echo "這個按鈕不會提交、上傳或部署。"
read -r "cloud_island_close?按 Enter 關閉…"
exit "$cloud_island_result"
