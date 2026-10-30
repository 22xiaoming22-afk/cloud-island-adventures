export type AnswerSupport='independent'|'hint'|'model';
export const supportValue=(value:unknown):AnswerSupport|undefined=>value==='independent'||value==='hint'||value==='model'?value:undefined;
export function mergeAnswerSupport(previous:unknown,next:AnswerSupport):AnswerSupport{
 const rank={independent:0,hint:1,model:2};const before=supportValue(previous)||'independent';return rank[next]>rank[before]?next:before;
}
export const supportLabel=(value:unknown)=>({independent:'自己完成',hint:'詞語／圖片提示',model:'跟著示範',unknown:'舊紀錄・未分類'}[supportValue(value)||'unknown']);
const WORD_HELP:Record<string,{picture:string;meaning:string}>={
 what:{picture:'❓',meaning:'Asks for a thing or an idea.'},where:{picture:'📍',meaning:'Asks for a place.'},why:{picture:'💭',meaning:'Asks for a reason.'},how:{picture:'🐾 →',meaning:'Asks for a way to do it.'},which:{picture:'① ❓ ②',meaning:'Asks you to choose.'},
 jug:{picture:'jug',meaning:'A container for pouring water.'},from:{picture:'🫗 → 🥤',meaning:'Where something comes from.'},land:{picture:'🌳 🐾',meaning:'The ground, not the water.'},water:{picture:'💧',meaning:'A clear drink.'},pour:{picture:'🫗 → 🥤',meaning:'Let water flow into something.'},slowly:{picture:'🐢',meaning:'Not fast.'},
 hungry:{picture:'🍎 → 🙂',meaning:'Needs food.'},thirsty:{picture:'💧 → 🙂',meaning:'Needs a drink.'},dry:{picture:'☀️',meaning:'Not wet.'},wet:{picture:'💧',meaning:'Has water on it.'},
 shallow:{picture:'💧 🦶',meaning:'Not deep.'},deep:{picture:'🌊',meaning:'A long way down.'},safe:{picture:'🛡️',meaning:'Away from danger.'},danger:{picture:'⚠️',meaning:'Something may hurt you.'},
 first:{picture:'① → ② → ③',meaning:'Before the others.'},next:{picture:'① → ②',meaning:'The one after this.'},last:{picture:'① → ② → ③',meaning:'After all the others.'},before:{picture:'① → ②',meaning:'Happens earlier.'},after:{picture:'① → ②',meaning:'Happens later.'},
 under:{picture:'⬇️ 📦',meaning:'Below something.'},behind:{picture:'🌳 🐾',meaning:'At the back.'},between:{picture:'🌳 🐾 🌳',meaning:'In the middle.'},together:{picture:'🤝',meaning:'With each other.'},
 share:{picture:'🍎 → 🐾',meaning:'Give some to a friend.'},offer:{picture:'🤲 🍎',meaning:'Ask if a friend wants it.'},pick:{picture:'✋ 🍎',meaning:'Take it in your hand.'},carry:{picture:'🤲 📦',meaning:'Hold it and move.'},
 roots:{picture:'🌱 ↓',meaning:'The parts growing under a plant.'},shade:{picture:'☀️ 🌳',meaning:'Out of the hot sun.'},cool:{picture:'🌳 🙂',meaning:'Not too hot.'},hot:{picture:'☀️',meaning:'Very warm.'},
 reason:{picture:'💭',meaning:'Why something happens.'},because:{picture:'💭 → 💬',meaning:'Tells us why.'},empty:{picture:'🥣',meaning:'Nothing inside.'},full:{picture:'🥣 🍎',meaning:'No more room inside.'},
 open:{picture:'🚪 →',meaning:'Make a way in.'},close:{picture:'🚪',meaning:'Shut it.'},help:{picture:'🤝',meaning:'Do something kind.'},home:{picture:'🏠',meaning:'The place where you live.'},
 tired:{picture:'😴',meaning:'Needs a rest.'},rest:{picture:'🛏️',meaning:'Stop and feel better.'},gentle:{picture:'🤲 🐾',meaning:'Soft and careful.'},careful:{picture:'👀 🐾',meaning:'Look and move safely.'}
};
export const wordSupport=(word:string)=>WORD_HELP[word.toLowerCase()]||null;
/** Use the written example, never an invented replacement answer. */
export function helpWords(hint:string){
 const stop=new Set('a an the i you he she it we they me my your our their is am are was were be been to of for and or but this that these those can could should would will do does did have has had please'.split(' '));
 const words=hint.match(/[A-Za-z]+(?:'[A-Za-z]+)?/g)||[];return [...new Set(words.map(w=>w.toLowerCase()))].filter(w=>w.length>2&&!stop.has(w));
}
