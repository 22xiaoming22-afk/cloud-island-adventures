const labels = {
  "A CAVE TO EXPLORE": "洞穴探險",
  "A little light. A friend to find.": "循著微光去找朋友。",
  "Attack": "攻擊",
  "Back to island": "回到空島",
  "Click to walk · Space to attack": "點地面走路，按空白鍵攻擊。",
  "Crystal King defeated!": "打敗水晶王了！",
  "Find the cave": "尋找洞穴",
  "Follow the amber lights.": "跟著琥珀色的燈走。",
  "Glow Cave": "微光洞穴",
  "Keep exploring": "繼續探索",
  "Leave cave": "離開洞穴",
  "Talk to Glowtail": "和亮尾巴說話",
  "UNDER THE ISLAND": "島嶼下方",
  "Your new friend is listening.": "新朋友正在聽你說話。",
  "MY ROOM BACKPACK": "我的房間背包",
  "Pick a picture": "選一張圖",
  "Pick a picture. Try it on!": "點一張圖，試穿看看！",
  "⚔️ Choose a weapon": "⚔️ 選武器",
  "🎒 My things": "🎒 我的物品",
  "Go home": "回家",
  "Snow Island": "雪島"
};

export function childLabel(english){
 try{if(sessionStorage.getItem("skysprig.phrase.chinese")==="off")return english;}catch{return english;}
 return labels[english]?english+" · "+labels[english]:english;
}
