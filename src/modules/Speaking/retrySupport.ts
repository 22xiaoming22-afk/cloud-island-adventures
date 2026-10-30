export type RetrySupport = {turnId:string;message:string;attempts?:number;modelAnswer?:string};
const plain=(value:unknown)=>typeof value==='string'?value.replace(/\s+/g,' ').trim():'';
export function sceneClue(prompt:string,hint:string,context=''){
 // Later questions must not inherit an earlier action from the story opening.
 void context;
 const text=`${prompt} ${hint}`.toLowerCase();
 if(/\b(boots|shoes)\b/.test(text)&&/\b(wipe|mat|muddy)\b/.test(text))return{picture:'🥾 → ▧',caption:'Look at the muddy boots and the mat.'};
 if(/\b(spilled|spill.*floor)\b/.test(text)||/\b(wipe|mop)\b/.test(text)&&/\b(water|wet|puddle)\b/.test(text))return{picture:'🧽 → 💦',caption:'Look at the spilled water and the cloth.'};
 if(/\b(cup|dish|bowl)\b/.test(text)&&/\b(wash|washing|sink)\b/.test(text))return{picture:'🥤 → 🚰',caption:'The used cup needs washing.'};
 if(/\b(brush|paint)\b/.test(text)&&/\b(wash|rinse|clean)\b/.test(text))return{picture:'🖌️ → 💧',caption:'Look at the paint on the brush.'};
 if(/\b(handle|door)\b/.test(text)&&/\b(pull|toward)\b/.test(text))return{picture:'🚪 → 🫵',caption:'The door opens toward you.'};
 if(/\b(handle|door)\b/.test(text)&&/\b(push|away from)\b/.test(text))return{picture:'🫷 → 🚪',caption:'The door opens away from you.'};
 if(/\b(door|curtain)\b/.test(text))return{picture:/curtain/.test(text)?'🪟 ☀️':'🚪',caption:/curtain/.test(text)?'Look at the curtain and the light.':'Look at the door.'};
 if(/\b(leaf|leaves)\b/.test(text)&&/\b(nest|rain|dry)\b/.test(text))return{picture:'🌧️ → 🍃 → 🪺',caption:'The big leaf keeps rain off the nest.'};
 if(/\b(nest)\b/.test(text)&&/\b(broken|hole|twigs|fix)\b/.test(text))return{picture:'🌿 → 🪺',caption:'Look at the hole in the nest and the twigs.'};
 if(/\b(fold|roll)\b/.test(text)&&/\b(mat|shirt|clothes)\b/.test(text))return{picture:'📐 → 📦',caption:'Make it small enough to put away.'};
 if(/\b(shirt|clothes)\b/.test(text)&&/\b(basket|laundry)\b/.test(text))return{picture:'👕 → 🧺',caption:'Look at the dirty clothes and the laundry basket.'};
 if(/\b(shoes|straps)\b/.test(text))return{picture:'🦶 → 👟',caption:'Look at the shoes and your feet.'};
 if(/\b(cold|shivering|warm now)\b/.test(text))return{picture:'🥶 → ☀️',caption:'Think about feeling cold or warm.'};
 if(/\b(deep|jump|stay out|stay on land)\b/.test(text)&&/\b(water|lake)\b/.test(text))return{picture:'🌊 ⚠️ 🐾',caption:'The deep lake is not a safe place to jump in.'};
 if(/bright or dark/.test(prompt.toLowerCase()))return{picture:'🕳️ → 🌑',caption:'Look inside the cave.'};
 if(/sun.*moon.*star|tablet|stone pictures/.test(text))return{picture:'☀️ → 🌙 → ⭐',caption:'Look at the pictures.'};
 if(/blue flowers|marked path|mist/.test(text))return{picture:'🐾 → 🌼 → 🌼',caption:'Look for the path.'};
 if(/flowers?|garden|roots?|soil/.test(text))return{picture:'🌼 + 💧',caption:'Look at the flowers.'};
 if(/water|jug|thirsty|drink/.test(text))return{picture:'💧 → 🥤',caption:'Think about a drink.'};
 if(/hungry|apple|food|eat/.test(text))return{picture:'🍎 → 🥣',caption:'Think about food.'};
 if(/bridge|boards?|wood/.test(text))return{picture:'🪵 → 🌉',caption:'Look at the bridge.'};
 if(/shade|hot|sun|cool/.test(text))return{picture:'☀️ → 🌳',caption:'Look for shade.'};
 if(/home|tired|rest/.test(text))return{picture:'🐾 → 🏠',caption:'Think about going home.'};
 if(/dark|light|lantern/.test(text))return{picture:'🏮 → ✨',caption:'Think about a light.'};
 return{picture:'👀 → 💬',caption:'Look at the scene.'};
}
export function retryMessage({prompt,feedback,heardText,goal='',hint=''}:{prompt:string;feedback:unknown;heardText:unknown;goal?:string;hint?:string}){
 const text=plain(feedback),heard=plain(heardText);
 if(!heard||/^(?:\[?inaudible\]?|\(?silence\)?|\.{1,3})$/i.test(heard))return 'I could not hear clear words. Try one word.';
 const generic=/^(?:(?:let[’']?s|please)\s+)?(?:try(?:\s+that)?\s+again|one more try|keep trying|you can do it)[.!]?$/i;
 const formOnly=/\b(pronounc\w*|grammar|past tense|full sentence|complete sentence|speak clearly|say it correctly|good job|great|perfect|well done|correct answer)\b/i;
 if(text&&text.length<=140&&text.split(' ').length<=16&&!generic.test(text)&&!formOnly.test(text))return text;
 const question=prompt.toLowerCase();
 // Use the current written turn, not the whole story: a later garden step
 // must not inherit an earlier hungry friend's food clue.
 const scene=`${question} ${goal} ${hint}`.toLowerCase();
 if(/hungry|food|apple|eat/.test(scene)&&!/\bwhere\b|\bwhy\b/.test(question))return /\b(water|drink)\b/i.test(heard)?'Your friend is hungry. What food can you give?':'Tell your friend what food you can give.';
 if(/thirsty|drink/.test(scene)&&!/\bwhere\b|\bwhy\b/.test(question))return /\b(apple|cake|food)\b/i.test(heard)?'Your friend is thirsty. What can they drink?':'Tell your friend what they can drink.';
 if(/flowers?|garden/.test(scene)&&/water/.test(scene)&&!/\bwhere\b|\bwhy\b/.test(question))return 'Tell me what the dry flowers need.';
 if(/\bwhy\b/.test(question))return 'Tell me why. One reason is enough.';
 if(/\bwhere\b/.test(question)&&/\b(cup|dish|bowl)\b/.test(scene)&&/\b(wash|washing|sink)\b/.test(scene))return 'Name a place where we can wash the cup.';
 if(/\bwhere\b/.test(question)&&/\b(pour|soil|roots)\b/.test(scene))return 'Tell me where the water should go.';
 if(/\bwhere\b/.test(question))return 'Name the place where we should go.';
 if(/\b(first|next|last|order)\b/.test(question))return 'Tell me which step comes now.';
 if(/\boffer\b/.test(question))return 'Tell your friend what you can give.';
 if(/\binvite\b/.test(question))return 'Ask your friend to come with you.';
 if(/\bask\b/.test(question))return 'Ask your friend a question.';
 if(/\bhow\b/.test(question))return 'Tell me what we can do to help.';
 if(/\bneed\b/.test(question))return 'Name what your friend needs.';
 return 'Tell me one idea that helps in this scene.';
}
