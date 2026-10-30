// Authored local dialogue. No microphone, network, answer grading or rewards.
import {homes} from './homestead.mjs';
const personalities=`Cloud Fox|Fluffy clouds make me smile.|Shall we follow that little cloud?
Moon Bunny|I count stars before bed.|Can you spot the moon with me?
Leaf Deer|New leaves tickle my nose.|Shall we look for a green leaf?
Fire Bird|My warm feathers glow at sunset.|Shall we watch the sunset?
Stone Cub|I like smooth, round stones.|Can you find a round stone?
Mist Otter|I splash with my paws.|Shall we visit the water?
Jade Owl|I listen with my eyes wide open.|Can we listen to the trees?
Lantern Lynx|My little light shines in the dark.|Shall we find a cozy path?
River Turtle|Slow steps help me enjoy the view.|Can we take a slow walk?
Bamboo Panda|Crunchy bamboo is my favorite snack.|Shall we rest by the bamboo?
Star Cat|I chase little spots of light.|Can you spot something shiny?
Wind Crane|I stretch my wings in the breeze.|Shall we watch the clouds?
Dew Frog|Dewdrops sparkle on my pond.|Can we look for a tiny puddle?
Peach Panda|Peaches smell so sweet.|Shall we have a pretend picnic?
Pearl Koi|I make small circles in the water.|Can you see the ripples?
Snow Lamb|My soft wool keeps me warm.|Shall we find a cozy corner?
Amber Beetle|I shine like a drop of honey.|Can you find something yellow?
Cloud Pup|My curly tail bounces when I run.|Shall we take a little walk?
Plum Turtle|Plum flowers look like tiny stars.|Can we look at the flowers?
Moss Raccoon|I wash my paws before a snack.|Shall we find clean water?
Petal Squirrel|I keep petals in my little nest.|Can you find a fallen petal?
Dew Hedgehog|Tiny drops sit on my spines.|Shall we check the garden?
Rain Dragon|I love the sound of soft rain.|Can we listen for water?
Dawn Phoenix|Morning light warms my wings.|Shall we greet the new day?
Jade Qilin|I step gently around small flowers.|Can we take the garden path?
Honey Bee|I hum while I visit flowers.|Shall we find a bright flower?
Acorn Mouse|One little acorn feels huge to me.|Can we look under a tree?
Fern Gecko|I like cool leaves and quiet walls.|Shall we find some shade?
Coral Crab|I do a funny sideways walk.|Can we walk by the shore?
Crystal Snail|My shiny shell is always with me.|Shall we take our time?
Lantern Moth|Warm lights make me curious.|Can we look at a lantern?
Lotus Duck|Lotus leaves make lovely little roofs.|Shall we visit the pond?
Reed Ferret|I peek through tall reeds.|Can we find a narrow path?
Sun Capybara|A warm patch of grass is enough for me.|Shall we sit in the sun?
Maple Bat|I hang upside down to rest.|Can we find a quiet tree?
Silver Seal|I clap my flippers when I feel happy.|Shall we visit the lake?
Plum Parrot|I like making up silly little songs.|Shall we hum a happy tune?
Jade Pangolin|I curl up when I need a rest.|Can we find a safe corner?
Silk Spider|I weave one tiny thread at a time.|Can you spot a neat pattern?
Tide Axolotl|My frilly gills wiggle in the water.|Shall we watch the pond?
Sand Meerkat|I stand tall to look around.|Can we find a good lookout?
Berry Hamster|My cheeks are full of pretend snacks.|Shall we pack a picnic?
Mint Koala|I love a long, quiet nap.|Can we rest in the shade?
Amber Kangaroo|My big feet love a little hop.|Shall we take the open path?
Apricot Monkey|I swing my tail when I feel playful.|Can we look at the tall trees?
Clover Alpaca|Soft grass makes a lovely bed.|Shall we find a green patch?
Cocoa Wombat|I like a snug little place to sleep.|Can we visit our cottage?
Daisy Duckling|My tiny feet go pat, pat, pat.|Shall we walk together?
Hazel Chipmunk|I count nuts before I hide them.|Can we look near the roots?
Ink Tanuki|I dream of painting with soft brushes.|Can you spot a pretty shape?
Lilac Hippo|Cool water feels nice on my toes.|Shall we visit the lake?
Maple Beaver|I love a tidy stack of wood.|Can we look at our buildings?
Mint Tapir|My little nose finds lovely smells.|Shall we visit the garden?
Moss Sloth|I like to do one thing at a time.|Can we take a very slow walk?
Peach Goat|I like a path with a lovely view.|Shall we look at the hills?
Peach Piglet|A warm mud bath sounds fun.|Can we find a soft patch of ground?
Pebble Badger|I keep my little home neat.|Shall we check our cottage?
Pebble Penguin|I wobble, but I keep going.|Can we walk side by side?
Petal Elephant|My trunk can wave hello.|Shall we greet our friends?
Rose Flamingo|I like resting on one leg.|Can we look at the pond?
Rust Red Panda|My big tail is my cozy blanket.|Shall we find a shady tree?
Willow Pony|My mane dances in the breeze.|Can we explore the meadow?`;
export const spiritDialogue=new Map(personalities.split('\n').map(row=>{const[name,detail,question]=row.split('|');return['spirit-'+name.toLowerCase().replaceAll(' ','-'),{name,detail,question}];}));
export function dialogueFor(id){return spiritDialogue.get(id==='guide'?'spirit-cloud-fox':id)||null;}
export function conversation(id,topic='hello',context={}){
 const p=dialogueFor(id);if(!p)return null;
 const urgent=context.hp<=2?'You look tired. Let us rest somewhere safe.':context.phase==='night'?'Stay close. We can chat after the danger passes.':context.phase==='dusk'?'The sky is getting dark. Let us head home.':null;
 const text=topic==='feel'?(urgent||`I feel happy with you. ${p.detail}`):topic==='home'?(context.hasHome?'Our village feels cozy. I am glad we have a home.':'A small cottage would be lovely. We can build one together.'):
 topic==='explore'?(urgent||p.question):`${context.phase==='dawn'?'Good morning!':'Hello, friend!'} ${p.detail}`;
 return{name:p.name,text,choices:[{label:'Sounds nice!',reply:'That makes me smile. I like being with you.'},{label:'Let us rest.',reply:'Good idea. A little rest can help.'},{label:'Let us go!',reply:urgent||'Together, one little step at a time!'}]};
}
export function mountSpiritChat(panel,getState,getDefense){
 const box=document.createElement('section');box.className='spirit-chat';box.innerHTML='<h3>💬 A little chat</h3><label>Choose a friend <select aria-label="Choose a friend"></select></label><p class="chat-line" role="status"></p><button class="listen-line" type="button">🔊 Listen</button><details class="chat-more"><summary>More topics</summary><div class="chat-topics"></div></details><div class="chat-choices" aria-label="Choose a reply"></div><small>Listen, then choose a reply. No microphone needed.</small>';panel.prepend(box);
 const select=box.querySelector('select'),line=box.querySelector('.chat-line'),choices=box.querySelector('.chat-choices');let last='',target='guide',revision=0;
 const listen=box.querySelector('.listen-line');let utterance=null;
 function stopReading(){if(utterance){utterance.onend=utterance.onerror=null;window.speechSynthesis?.cancel();utterance=null;}listen.textContent='🔊 Listen';}
 listen.onclick=()=>{if(!('speechSynthesis' in window)){listen.textContent='Reading aloud is not available here';return;}stopReading();utterance=new SpeechSynthesisUtterance(line.textContent);utterance.lang='en-US';utterance.rate=.85;listen.textContent='🔊 Reading…';utterance.onend=utterance.onerror=()=>{listen.textContent='🔊 Listen again';};window.speechSynthesis.speak(utterance);};
 function allowed(id){return id==='guide'||getState().backpack?.spirits?.some(s=>s.id===id);}
 function say(topic='hello'){stopReading();if(!allowed(target))target='guide';const s=getState(),entry=conversation(target,topic,{hp:s.hp,phase:getDefense().phase,hasHome:homes(s).length>0});if(!entry)return;const token=++revision;line.textContent=`${entry.name}: ${entry.text}`;choices.replaceChildren();for(const choice of entry.choices){const b=document.createElement('button');b.textContent=choice.label;b.onclick=()=>{if(token!==revision||!allowed(target))return;stopReading();revision++;line.textContent=`${entry.name}: ${choice.reply}`;choices.replaceChildren();};choices.append(b);}}
 for(const[topic]of [['hello','Hello!'],['feel','How are you?'],['home','Your home'],['explore','Let us explore']]){const b=document.createElement('button');b.textContent=({hello:'👋 Say hello',feel:'😊 How are you?',home:'🏠 Your home',explore:'🧭 Explore'})[topic];b.onclick=()=>{say(topic);box.querySelector('.chat-more').open=false;};box.querySelector('.chat-topics').append(b);}
 select.onchange=()=>{target=select.value;say();};
 function update(){const s=getState(),friends=(s.backpack?.spirits||[]).filter(f=>dialogueFor(f.id)),key=JSON.stringify([s.backpack?.slot,friends.map(f=>f.id)]);if(key===last)return;last=key;target='guide';select.replaceChildren(new Option('Cloud Fox · Guide','guide'));for(const f of friends)select.append(new Option(dialogueFor(f.id).name,f.id));select.value=target;say();}
 update();return{update,talk(id){update();target=allowed(id)&&dialogueFor(id)?id:'guide';select.value=target;say();box.scrollIntoView({block:'nearest'});}};
}
