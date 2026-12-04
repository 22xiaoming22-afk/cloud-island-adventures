// Product difficulty, not an age, school placement or vocabulary assessment.
export type SpeakingLevel = 1 | 2 | 2.5 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export const SPEAKING_LEVELS = [
  {level:1,label:'看圖說單字',detail:'一個具體單字；先看圖、聽示範。'},
  {level:2,label:'聽懂並選擇',detail:'從場景中的兩個選項，說出有用的那個。'},
  {level:2.5,label:'用短詞組回答',detail:'聽一句情境問題，試著用兩三個字回應。意思說清楚就可以。'},
  {level:3,label:'說一句短語',detail:'一句短邀請、請求或幫忙的話。'},
  {level:4,label:'生活短句・有提示',detail:'原 Grade 1 場景，圖片及回答示範先打開。'},
  {level:5,label:'生活短句・自己說',detail:'相同生活能力，先自己回答，需要時再看提示。'},
  {level:6,label:'描述與步驟・有提示',detail:'原 Grade 2 場景，練描述、比較及簡單步驟。'},
  {level:7,label:'描述與步驟・自己說',detail:'先獨立回答，再按需要取得支援。'},
  {level:8,label:'線索與原因・有提示',detail:'原 Grade 3 場景，根據已給的線索解釋。'},
  {level:9,label:'線索與原因・自己說',detail:'先自己組織想法，不要求完美文法。'},
  {level:10,label:'小小計畫',detail:'把同一場景的做法和理由連起來。'},
] as const;
export function isSpeakingLevel(value:unknown):value is SpeakingLevel {
  return typeof value==='number'&&(Number.isInteger(value)||value===2.5)&&value>=1&&value<=10;
}
export function speakingLevelLabel(level:SpeakingLevel){return level===2.5?'2A':String(level);}
export function legacySpeakingLevel(grade:unknown):SpeakingLevel {return grade===3?9:grade===2?6:4;}
export function normalizeSpeakingLevel(value:unknown,fallback:SpeakingLevel=1):SpeakingLevel {return isSpeakingLevel(value)?value:fallback;}
export function speakingGrade(level:SpeakingLevel):1|2|3 {return level<=5?1:level<=7?2:3;}
export function supportedSpeakingLevel(level:SpeakingLevel){return level<=4||level===6||level===8;}
export function speakingLevelFromLink(query:URLSearchParams,saved:unknown,preview=false):SpeakingLevel {
  // A real task follows the child's saved parent choice, not a stale popup URL.
  if(!preview&&isSpeakingLevel(saved))return saved;
  const requested=Number(query.get('level'));
  return isSpeakingLevel(requested)?requested:legacySpeakingLevel(Number(query.get('grade')));
}
