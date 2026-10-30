// Pictures describe the written object/action, not whether an answer is right.
export function beginnerChoicePicture(label:string){
 const text=label.toLowerCase();
 const words:Record<string,string>={apple:'🍎',cake:'🍰',sun:'☀️',moon:'🌙',star:'⭐',home:'🏠',house:'🏠',wood:'🪵',tired:'😴',map:'🗺️',bag:'🎒',scarf:'🧣',boot:'🥾',mat:'▧',flag:'🚩',cloth:'🧺',sunlight:'☀️',kite:'🪁',hot:'♨️',book:'📖',bird:'🐦',birds:'🐦',broom:'🧹',mud:'🟤',shell:'🐚',toy:'🧸',goat:'🐐',peach:'🍑',peaches:'🍑',tree:'🌳',sharpener:'✏️',towel:'🧺',wind:'🌬️',green:'🟢',button:'🔘',bread:'🍞',three:'3️⃣',blue:'🔵',yellow:'🟡',red:'🔴',target:'🎯',rope:'🪢',lid:'🫙',loud:'🔊',left:'⬅️',two:'2️⃣',pump:'🏀',raincoat:'🧥',twig:'🌿',twigs:'🌿',berries:'🫐',sunstone:'☀️',lantern:'🏮',water:'💧',leaf:'🍃',table:'🪑',bridge:'🌉'};
 const key=text.replace(/[.!?]/g,'').trim();if(words[key])return words[key];
 if(/sharp.*crystal/.test(text))return '💎';
 if(/smooth.*stone.*path/.test(text))return '🪨 🐾';
 if(/deep water/.test(text))return '🌊';
 if(/water|drink/.test(text))return '🥤';
 if(/lantern|lamp/.test(text))return '🏮';
 if(/stone|rock/.test(text))return '🪨';
 if(/bowl/.test(text))return '🥣';
 if(/blanket/.test(text))return '/assets/room/decorations/folded-quilt-v1.png';
 if(/wall/.test(text))return '🧱';
 if(/pull.*tail/.test(text))return '✊';
 if(/leaf/.test(text))return '🍂';
 return '👀';
}
export const beginnerExampleBlocked=(state?:string)=>!!state&&!['idle','error'].includes(state);
// Only shorten a written turn when the word still communicates its actual
// goal. Invitations, reasons and safety plans retain their useful short phrase.
export function beginnerExampleText(turnId:string,hint:string){
 return turnId==='help-water-g1-1'?'Water.':hint;
}
