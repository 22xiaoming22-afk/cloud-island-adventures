const optionPictures:Readonly<Record<string,string>>={
 box:'/assets/cultivation/word-window-v2/box.webp',fire:'/assets/ui/jade-v1/fire.svg',lake:'/assets/cultivation/word-window-v2/pond.webp',cup:'/assets/cultivation/word-window-v2/cup.webp',
 bed:'/assets/ui/jade-v1/bed.svg',puddle:'/assets/cultivation/word-window-v2/puddle.webp',door:'/assets/cultivation/lantern-starter-v1/door.webp',
 cat:'/assets/cultivation/lantern-starter-jade-v2/cat.webp',banana:'/assets/cultivation/lantern-starter-v1/banana.webp',
 ice:'/assets/cultivation/beginner-options-v1/ice.svg',hungry:'/assets/cultivation/beginner-options-v1/hungry.svg',darkness:'/assets/cultivation/beginner-options-v1/darkness.svg',
 cold:'/assets/cultivation/beginner-options-v1/cold.svg',fish:'/assets/cultivation/beginner-options-v1/fish.svg',milk:'/assets/cultivation/beginner-options-v1/milk.svg',air:'/assets/cultivation/beginner-options-v1/air.svg',
 people:'/assets/cultivation/beginner-options-v1/people.svg',quiet:'/assets/cultivation/beginner-options-v1/quiet.svg',right:'/assets/cultivation/beginner-options-v1/right.svg',four:'/assets/cultivation/beginner-options-v1/four.svg',
 boat:'/assets/cultivation/beginner-options-v1/boat.svg',
};
// Pictures describe the written object/action, not whether an answer is right.
export function beginnerChoicePicture(label:string){
 const text=label.toLowerCase();
 const words:Record<string,string>={apple:'🍎',cake:'🍰',sun:'☀️',moon:'🌙',star:'⭐',home:'🏠',house:'🏠',wood:'🪵',tired:'😴',map:'🗺️',bag:'🎒',scarf:'🧣',boot:'🥾',mat:'▧',flag:'🚩',cloth:'🧺',sunlight:'☀️',kite:'🪁',hot:'♨️',book:'📖',bird:'🐦',birds:'🐦',broom:'🧹',mud:'🟤',shell:'🐚',toy:'🧸',goat:'🐐',peach:'🍑',peaches:'🍑',tree:'🌳',sharpener:'✏️',towel:'🧺',wind:'🌬️',green:'🟢',button:'🔘',bread:'🍞',three:'3️⃣',blue:'🔵',yellow:'🟡',red:'🔴',target:'🎯',rope:'🪢',lid:'🫙',loud:'🔊',left:'⬅️',two:'2️⃣',pump:'🏀',raincoat:'🧥',twig:'🌿',twigs:'🌿',berries:'🫐',sunstone:'☀️',lantern:'🏮',water:'💧',leaf:'🍃',table:'🪑',bridge:'🌉'};
 const key=text.replace(/[.!?]/g,'').trim().replace(/^(?:a|an|the)\s+/,'');
 if(Object.hasOwn(optionPictures,key))return optionPictures[key];
 if(Object.hasOwn(words,key))return words[key];
 if(key==='chair')return '🪑';
 if(key==='pencil'||key==='pencils')return '✏️';
 if(key==='cups')return optionPictures.cup;
 if(key==='fan')return '🪭';
 if(/sharp.*(?:crystal|path)/.test(text))return '💎';
 if(/smooth.*(?:stone|path)/.test(text))return '🪨 🐾';
 if(/deep water/.test(text))return '🌊';
 if(/water|drink/.test(text))return '🥤';
 if(/lantern|lamp/.test(text))return '🏮';
 if(/stone|rock/.test(text))return '🪨';
 if(/bowl/.test(text))return '🥣';
 if(/blanket/.test(text))return '/assets/room/decorations/folded-quilt-v1.png';
 if(/wall/.test(text))return '🧱';
 if(/pull.*(?:tail|hard)/.test(text))return '✊';
 if(/leaf/.test(text))return '🍂';
 return '👀';
}
export const beginnerExampleBlocked=(state?:string)=>!!state&&!['idle','error'].includes(state);
// Only shorten a written turn when the word still communicates its actual
// goal. Invitations, reasons and safety plans retain their useful short phrase.
export function beginnerExampleText(turnId:string,hint:string){
 return turnId==='help-water-g1-1'?'Water.':hint;
}
