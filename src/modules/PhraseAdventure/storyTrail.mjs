import art from './wordArt.json' with {type:'json'};
import {bridgeStories} from './storyTrailBridges.mjs';
import life from './storyTrailLife.json' with {type:'json'};

const lifeArt='/assets/cultivation/lantern-life-v1/';

const starterArt={
 water:'/assets/cultivation/lantern-phonics-v1/water.svg',
 apple:'/assets/cultivation/lantern-starter-jade-v2/apple.webp',
 car:'/assets/cultivation/lantern-starter-jade-v2/car.webp',
 cat:'/assets/cultivation/lantern-starter-jade-v2/cat.webp',
 dog:'/assets/cultivation/lantern-starter-jade-v2/dog.webp',
 banana:'/assets/cultivation/lantern-starter-v1/banana.webp',
 bread:'/assets/cultivation/lantern-starter-v1/bread.webp',
 pencil:'/assets/cultivation/lantern-starter-v1/pencil.webp',
 backpack:'/assets/cultivation/lantern-starter-v1/backpack.webp',
 chair:'/assets/cultivation/lantern-starter-v1/chair.webp',
 door:'/assets/cultivation/lantern-starter-v1/door.webp',
 umbrella:'/assets/cultivation/lantern-starter-v1/umbrella.webp',
 bus:'/assets/cultivation/lantern-starter-v1/bus.webp',
 basketball:'/assets/cultivation/lantern-starter-v1/basketball.webp',
 toothbrush:'/assets/cultivation/lantern-starter-v1/toothbrush.webp',
 towel:'/assets/cultivation/lantern-starter-v1/towel.webp',
 boots:'/assets/cultivation/lantern-starter-v1/boots.webp',
};
const terms={
 apple:['蘋果','a round fruit with a crisp bite'],car:['汽車','a small road vehicle'],cat:['貓','a pet that meows'],dog:['狗','a pet that barks'],
 banana:['香蕉','a long, curved fruit'],bread:['麵包','food made from baked dough'],pencil:['鉛筆','a tool for writing or drawing'],backpack:['背包','a bag worn on your back'],
 chair:['椅子','a seat for one person'],door:['門','something you open to enter a room'],umbrella:['雨傘','a cover you hold over your head in the rain'],
 bus:['公車','a large vehicle for many people'],basketball:['籃球','a ball you bounce and throw through a hoop'],toothbrush:['牙刷','a small brush for cleaning teeth'],
 towel:['毛巾','a piece of cloth for drying off'],boots:['靴子','shoes that cover your ankles'],water:['水','a clear liquid we drink'],cup:['杯子','a small container to drink from'],
 jug:['水壺','a container with a handle for pouring'],book:['書','pages you can read'],bag:['袋子','a soft container for carrying things'],
 box:['盒子','a container with sides and usually a lid'],table:['桌子','furniture with a flat top'],window:['窗戶','an opening you can see through'],basket:['籃子','a container made for carrying things'],
 paper:['紙','a thin material for writing or drawing'],clock:['時鐘','something that tells the time'],blanket:['毯子','a soft cover that keeps you warm'],
 sun:['太陽','the star that gives us daylight'],cloud:['雲','a white or gray shape in the sky'],rain:['雨','water that falls from clouds'],wind:['風','air that moves'],
 bird:['鳥','an animal with feathers'],nest:['鳥巢','a home built by a bird'],tree:['樹','a tall plant with a trunk'],bunny:['兔子','a rabbit'],fox:['狐狸','a wild animal with a bushy tail'],deer:['鹿','a hoofed animal that often lives in the woods'],
 leaf:['葉子','a flat green part of a plant'],seed:['種子','a small part that can grow into a plant'],soil:['土壤','earth that plants grow in'],plant:['植物','a living thing that grows in soil or water'],flower:['花','the part of a plant that can bloom'],
 path:['小路','a narrow way to walk'],bridge:['橋','a structure for crossing over water or a road'],river:['河流','a long, moving stream of water'],pond:['池塘','a small area of still water'],
 cart:['手推車','a small vehicle for carrying things'],wheel:['輪子','a round part that turns to help something move'],hill:['小山','an area of land higher than the land around it'],
 stone:['石頭','a hard piece of rock'],wood:['木頭','the hard material from a tree'],roof:['屋頂','the top cover of a building'],wall:['牆','a tall flat side of a room or building'],
 gate:['大門','a door in a fence or wall'],map:['地圖','a picture that shows where places are'],arrow:['箭頭','a mark that points a direction'],lantern:['燈籠','a light you can carry'],
 moon:['月亮','the bright object you often see in the night sky'],home:['家','the place where you live'],cave:['洞穴','a natural opening in rock'],
 net:['網子','a material with holes used to catch or hold things'],puddle:['水窪','a small pool of water on the ground'],twig:['細樹枝','a very small branch'],sand:['沙子','very small grains of rock'],
 paw:['動物的腳掌','the foot of an animal such as a cat'],hand:['手','the part at the end of your arm'],ear:['耳朵','the part you hear with'],
 clip:['夾子','a small object that holds things together'],scroll:['卷軸','a long sheet of paper that rolls up'],spring:['泉水','a place where water comes out of the ground'],
};
export const lifeStoryWords=life.chapters.flatMap(chapter=>chapter.beats.map(beat=>beat.word));
export const storyWords={
 ...Object.fromEntries(Object.entries(terms).map(([word,[zh,en]])=>[word,{zh,en,image:starterArt[word]??art.kinds[word]}])),
 ...Object.fromEntries(life.chapters.flatMap(chapter=>chapter.beats.map(({word,meaning,definition})=>[
  word,{zh:meaning,en:definition,image:word==='pig'?'/assets/cultivation/lantern-phonics-v1/pig.svg':lifeArt+word+'.webp'},
 ]))),
};

// Each row is an authored story in five beats. Brackets mark exactly one concrete teaching word per beat.
const chapters=[
 ['story-trail-1','A Picnic for Cloud Fox','雲狐的野餐','An [apple].|A [car].|A [cat].|A [dog].|A [basket].','一顆蘋果。|一輛汽車。|一隻貓。|一隻狗。|一個籃子。','雲狐準備野餐，帶著蘋果坐車出發，遇見貓和狗。'],
 ['story-trail-2','A Snack to Share','一起吃點心','A [banana].|Some [bread].|A [cup].|Some [water].|A [table].','一根香蕉。|一些麵包。|一個杯子。|一些水。|一張桌子。','把點心帶到桌上，和朋友一起吃。'],
 ['story-trail-3','Ready for School','上學準備好了','My [backpack].|My [book].|My [pencil].|My [chair].|My [paper].','我的背包。|我的書。|我的鉛筆。|我的椅子。|我的紙。','整理書包，再到座位畫第一張圖。'],
 ['story-trail-4','A Rainy Ride','下雨天搭公車','I see [rain].|Take an [umbrella].|Put on your [boots].|Open the [door].|Here is the [bus].','我看到雨。|帶一把雨傘。|穿上你的靴子。|打開門。|公車來了。','下雨了，先穿好雨具再出門搭車。'],
 ['story-trail-5','Time for Bed','該睡覺了','Get your [toothbrush].|Find your [towel].|Close the [window].|Look at the [clock].|Take your [blanket].','拿你的牙刷。|找到你的毛巾。|關上窗戶。|看看時鐘。|拿你的毯子。','刷牙、擦乾手、關窗，準備睡個好覺。'],
 ['story-trail-6','Play with Friends','和朋友一起玩','I have a [basketball].|I see a [dog].|The dog lifts a [paw].|Put the ball in the [box].|Let us go [home].','我有一顆籃球。|我看到一隻狗。|狗抬起一隻腳掌。|把球放進盒子裡。|我們回家吧。','打完球，和小狗道別，把球收好再回家。'],
 ['story-trail-7','A Window for a Bird','窗外的小鳥','Open the [window].|Look at the [tree].|There is a [nest].|I see a [bird].|The bird has a [twig].','打開窗戶。|看看那棵樹。|有一個鳥巢。|我看到一隻鳥。|小鳥有一根細樹枝。','從窗邊看看小鳥怎麼築巢。'],
 ['story-trail-8','A Walk in the Sun','陽光下散步','The [sun] is out.|I see a [cloud].|We can take this [path].|Here is a [bunny].|The bunny is by the [pond].','太陽出來了。|我看到一朵雲。|我們可以走這條小路。|這裡有一隻兔子。|兔子在池塘旁邊。','沿著小路走，去池塘找兔子。'],
 ['story-trail-9','A Seed for Tomorrow','種下明天的種子','Put the [soil] in the cup.|Put a [seed] in the soil.|Give it some [water].|Look at the little [plant].|Now we have a [flower].','把土放進杯子裡。|把一顆種子放進土裡。|給它一點水。|看看這株小植物。|現在我們有一朵花了。','照顧一顆種子，看它發芽開花。'],
 ['story-trail-10','The Market Basket','市場的小提籃','Please take the [basket].|Can I have an [apple]?|I would like some [bread].|Put it in my [bag], please.|Can I have a [banana], too?','請拿籃子。|可以給我一顆蘋果嗎？|我想要一些麵包。|請把它放進我的袋子。|我也可以要一根香蕉嗎？','在市場學會有禮貌地買點心。'],
 ['story-trail-11','A Drink for a Friend','給朋友一杯水','My friend needs some [water].|Could you bring me a [jug]?|Please pour it into this [cup].|Set it on the [table].|The [fox] can drink now.','我的朋友需要一些水。|你可以拿一個水壺給我嗎？|請把它倒進這個杯子。|把它放到桌上。|狐狸現在可以喝水了。','朋友口渴了，請人幫忙倒杯水。'],
 ['story-trail-12','Find the Right Way','找到正確的路','Let us look at the [map].|Follow the [arrow] to the left.|Walk up the [hill].|Look for the blue [gate].|The [path] starts there.','我們來看地圖。|沿著箭頭向左走。|走上小山。|找那扇藍色的大門。|小路從那裡開始。','看地圖，沿著指標走到藍色大門。'],
 ['story-trail-13','Across the River','過河去找朋友','The [river] is wide today.|We can cross on the [bridge].|Do not step in that [puddle].|The [deer] is on the other side.|Its [ear] moves when it hears us.','今天的河面很寬。|我們可以從橋上過去。|不要踩進那個水窪。|鹿在另一邊。|牠聽見我們時耳朵動了。','避開水窪，過橋去見小鹿。'],
 ['story-trail-14','The Little Delivery','小小送貨員','Put the [box] on the cart.|One [wheel] will not turn.|Move that [stone] out of the way.|Now the [cart] can move.|Leave the box by the [door].','把箱子放上推車。|有一個輪子轉不動。|把那顆石頭移開。|現在推車可以走了。|把箱子放在門旁。','石頭卡住推車，移開它才能把包裹送到。'],
 ['story-trail-15','Shelter from the Rain','找個地方躲雨','The [wind] is getting strong.|The [umbrella] keeps us dry.|That [roof] can keep the rain off.|Wait beside the [wall] with me.|The [rain] will stop soon.','風變大了。|雨傘讓我們不被淋濕。|那個屋頂能擋雨。|和我一起在牆邊等。|雨很快就會停。','風雨變大了，和朋友找個地方等雨停。'],
 ['story-trail-16','A Note for a Friend','給朋友留張紙條','We need a piece of [paper].|Use your [pencil] to write a note.|Put the note in the [book].|Use a [clip] to hold it in place.|Leave the book on the [chair].','我們需要一張紙。|用鉛筆寫張紙條。|把紙條放進書裡。|用夾子固定它。|把書留在椅子上。','朋友還沒來，留張紙條告訴他要去哪裡。'],
 ['story-trail-17','Things by the Shore','在岸邊找東西','Draw a line in the [sand].|Pick up the [net] by the water.|A [leaf] is caught in it.|Set the leaf beside the [stone].|Keep your [boots] out of the water.','在沙子上畫一條線。|撿起水邊的網子。|有片葉子卡在裡面。|把葉子放到石頭旁。|別讓你的靴子碰到水。','到岸邊收網，順便找片葉子。'],
 ['story-trail-18','A Warm Welcome','給朋友溫暖的招待','There is an empty [chair] for you.|Would you like a [blanket]?|Let me pour you a [cup] of water.|Put your [backpack] beside the chair.|We can read a [book] while we wait.','有張空椅子可以給你坐。|你想要一條毯子嗎？|我幫你倒一杯水。|把你的背包放到椅子旁。|等待時我們可以看一本書。','邀請朋友進門，給他座位和一杯水。'],
 ['story-trail-19','The Lost Backpack','找回不見的背包','I left my [backpack] on the bus.|Can we ask the [bus] driver for help?|My [book] is inside the bag.|There is a [pencil] in the front pocket.|Here it is! Please take your [bag].','我把背包留在公車上了。|可以請公車司機幫忙嗎？|我的書在包裡。|前面的口袋裡有一枝鉛筆。|在這裡！請拿回你的包。','用包包裡的物品描述自己的失物。'],
 ['story-trail-20','A Garden Sign','給小花園做標牌','The [seed] needs time to grow.|Draw a [flower] on the sign.|Set the sign near the [plant].|Cover the roots with [soil].|Give the plant [water] before you go.','種子需要時間長大。|在牌子上畫一朵花。|把標牌放在植物旁。|用土蓋住根部。|走之前幫植物澆水。','做一塊小標牌，提醒大家照顧花園。'],
 ['story-trail-21','Before It Gets Dark','天黑以前','Check the [clock] before we leave.|The [sun] is going down.|Can you see the [moon] yet?|We should take a [lantern] with us.|Let us follow the [path] together.','出門前看看時鐘。|太陽快下山了。|你已經看見月亮了嗎？|我們應該帶一盞燈籠。|我們一起沿著小路走。','天快黑了，帶上燈籠再出發。'],
 ['story-trail-22','A Door That Will Not Close','關不上的門','The [door] will not close all the way.|There is a piece of [wood] under it.|Move the wood beside the [wall].|Can you push the [chair] back, too?|Now the [window] can stay open.','門沒有辦法完全關上。|門下面有一塊木頭。|把木頭移到牆邊。|你也可以把椅子推回去嗎？|現在窗戶可以繼續開著。','找出卡住門的東西，順手收好椅子。'],
 ['story-trail-23','A Trail of Clues','沿著線索找朋友','A little [paw] made this mark.|It stops beside a [tree].|A torn [leaf] points toward the path.|There is a [fox] behind that bush.|Hold out your [hand] and wait.','小小的腳掌留下了這個印記。|印記到樹旁就停了。|一片破葉指向小路。|那叢灌木後面有一隻狐狸。|伸出你的手等一下。','從腳印和樹葉找出躲起來的狐狸。'],
 ['story-trail-24','The Lantern Festival','準備燈籠節','Hang a [lantern] where people can see it.|Put the [basket] beside the entrance.|We can share [bread] while we wait.|The [moon] will rise above the roofs.|Meet me by the [gate] when the lights come on.','把燈籠掛在大家看得見的地方。|把籃子放在入口旁。|等的時候可以分麵包吃。|月亮會從屋頂上方升起。|亮燈時在大門旁跟我碰面。','一起準備燈籠節，也約好見面地點。'],
 ['story-trail-25','Choose a Safer Crossing','選一條安全的路','The [river] is higher after the rain.|The low [bridge] is wet and slippery.|Use the [map] to find another way.|The upper [path] stays dry.|Let us meet on the [hill] instead.','下雨後河水漲高了。|低處的橋又濕又滑。|用地圖找另一條路。|高處的小路還是乾的。|我們改在小山上碰面吧。','橋面太滑，改走安全的小路。'],
 ['story-trail-26','A Rest for the Little Fox','讓小狐狸休息','The [fox] is tired from the long walk.|There is shade beside that [tree].|Use a [blanket] so the ground feels softer.|Bring a [cup] of water, but stay quiet.|We can head [home] when our friend is ready.','走了很久，狐狸累了。|那棵樹旁有陰影。|鋪一條毯子，地面會軟一點。|拿一杯水過來，但請保持安靜。|等朋友準備好，我們就可以回家。','小狐狸走累了，先找地方讓牠休息。'],
 ['story-trail-27','The Message in the Cave','洞裡的留言','A cool breeze comes from the [cave].|Take the [lantern] so we can see the floor.|Look under the flat [stone] near the wall.|A [scroll] tells us where the spring is.|Mark the [spring] on your map before we leave.','一陣涼風從洞裡吹出來。|帶上燈籠，這樣才能看見地面。|看看牆旁那塊扁平的石頭下面。|卷軸告訴我們泉水在哪裡。|出發前把泉水標在地圖上。','用燈籠看清洞裡的線索，找到泉水。'],
 ['story-trail-28','A Roof for the Birds','替小鳥擋雨','The [wind] blew the cover away last night.|We can make a new [roof] from light wood.|Leave room for the [bird] to fly in.|Do not move the [nest] while we work.|When the [rain] stops, we can check our work.','昨晚風把遮蓋吹走了。|我們可以用輕木頭做一個新屋頂。|留些空間讓小鳥飛進來。|做的時候不要移動鳥巢。|雨停之後，我們可以檢查做好的地方。','鳥巢需要遮雨，動手時也要留空間給小鳥。'],
 ['story-trail-29','One More Thing to Pack','還要多帶一樣東西','Pack a [towel] in case we get wet.|The [umbrella] can fit beside the towel.|Check the [clock] so we do not miss the bus.|If the [bus] is late, we can wait by the gate.|Keep the [map] where you can reach it easily.','帶一條毛巾，以防我們被淋濕。|雨傘可以放在毛巾旁。|看看時鐘，才不會錯過公車。|如果公車晚到，我們可以在門旁等。|把地圖放在容易拿到的地方。','為戶外旅行做準備，也想好公車晚到怎麼辦。'],
 ['story-trail-30','Bring the Lantern Home','帶著燈籠回家','When you reach the [bridge], look for the lights.|If you see an [arrow], follow it toward the village.|Our friends are waiting with a [basket] of food.|Put the [lantern] by the door so others can find us.|We are finally [home], and there is room for everyone.','走到橋邊時，找找那些燈光。|如果看到箭頭，就沿它往村子走。|朋友帶著一籃食物在等我們。|把燈籠放在門旁，其他人就找得到我們。|我們終於到家了，而且每個人都有位置。','完成最後一段路，點亮燈籠迎接大家回家。'],
];

const openings={
 'story-trail-1':"Cloud Fox has a picnic.",
 'story-trail-2':"We have a snack to share.",
 'story-trail-3':"We are ready for school.",
 'story-trail-4':"We need to catch the bus in the rain.",
 'story-trail-5':"It is time for bed.",
 'story-trail-6':"Let us play with our friends.",
 'story-trail-7':"Look out the window with me.",
 'story-trail-8':"Let us go for a walk.",
 'story-trail-9':"We can grow something from a seed.",
 'story-trail-10':"Let us buy a snack at the market.",
 'story-trail-11':"Our friend is thirsty.",
 'story-trail-12':"We need to find the blue gate.",
 'story-trail-13':"Our friend is across the river.",
 'story-trail-14':"We have a box to deliver.",
 'story-trail-15':"Let us find a dry place.",
 'story-trail-16':"Our friend is not here yet.",
 'story-trail-17':"Let us see what is by the water.",
 'story-trail-18':"Come in and sit with us.",
 'story-trail-19':"I left my bag on the bus.",
 'story-trail-20':"Let us make a sign for the garden.",
 'story-trail-21':"It will get dark soon.",
 'story-trail-22':"Can you help me close the door?",
 'story-trail-23':"Something left a little mark here.",
 'story-trail-24':"We need to get ready for the festival.",
 'story-trail-25':"Can we cross the river safely?",
 'story-trail-26':"Our friend needs a rest.",
 'story-trail-27':"There may be a clue inside the cave.",
 'story-trail-28':"The birds need a dry place.",
 'story-trail-29':"Let us pack for our trip.",
 'story-trail-30':"We can follow the lights home.",
};
// The first six displayed chapters reuse their familiar pictures and exact
// recorded lines. Each line names only one of the possible picture answers.
const picnicSentences={
 apple:{text:'I see an apple.',zh:'我看到一顆蘋果。'},
 car:{text:'I see a car.',zh:'我看到一輛汽車。'},
 cat:{text:'I see a cat.',zh:'我看到一隻貓。'},
 dog:{text:'I see a dog.',zh:'我看到一隻狗。'},
 basket:{text:'I see a basket.',zh:'我看到一個籃子。'},
};
const schoolSentences={
 backpack:{text:'Where is my backpack?',zh:'我的背包在哪裡？'},
 book:{text:'Where is my book?',zh:'我的書在哪裡？'},
 pencil:{text:'Where is my pencil?',zh:'我的鉛筆在哪裡？'},
 chair:{text:'The chair is here.',zh:'椅子在這裡。'},
 paper:{text:'Put down the paper.',zh:'請把紙放下。'},
};
const snackSentences={
 banana:{text:'Can I have a banana?',zh:'可以給我一根香蕉嗎？'},
 bread:{text:'Can I have some bread?',zh:'可以給我一些麵包嗎？'},
 cup:{text:'Can I have a cup?',zh:'可以給我一個杯子嗎？'},
 water:{text:'Here is water for you.',zh:'這是給你的水。'},
 table:{text:'The table is there.',zh:'桌子在那裡。'},
};
const starterSentences={
 'story-trail-1':picnicSentences,'story-trail-2':snackSentences,'story-trail-3':schoolSentences,
 'story-trail-31':{...schoolSentences,basket:{text:'Please take the basket.',zh:'請拿籃子。'}},
 'story-trail-32':picnicSentences,
 'story-trail-33':{...schoolSentences,cup:{text:'Put down the cup.',zh:'請把杯子放下。'}},
};
export const storyStages=[['Listen and find','聽音找圖'],['Look and read','看圖找字'],['Finish the sentence','選字補句'],['Read the story','讀句選圖'],['Find the clue','聽懂線索'],['Listen to a short sentence','聽短句選圖']];
const listeningStories=new Set(['story-trail-1','story-trail-2','story-trail-3','story-trail-31','story-trail-32','story-trail-33','story-trail-41','story-trail-42']);
const clueStories=new Set(['story-trail-38','story-trail-39','story-trail-40']);
export const phonicsAfterStory='story-trail-42';
export const earlierReviewStory='story-trail-13';
export const earlierReviewShownFrom='story-trail-12';
export const glowtailStory='story-trail-27';
export const firstStory='story-trail-1';

export function storyQuestionMode(storyId,stage){
 if(listeningStories.has(storyId))return [0,0,1,5][stage];
 return clueStories.has(storyId)?[0,1,3,4][stage]:stage;
}
export function storyCheckpointAfter(storyId,answered){
 return listeningStories.has(storyId)?answered===10:answered>0&&answered<20&&answered%5===0;
}
function makeLevel(id,[title,zh,story,translation,intro,opening,prompts],bridge=false){
 // Keep the historic answer-slot pattern when loading authored stories.
 const answerSeed=Number(id.slice('story-trail-'.length))-1;
 const beats=story.split('|').map((line,n)=>{
  const word=line.match(/\[(.*?)\]/)[1].toLowerCase();
  if(["Let us go [home].","Let us look at the [map].","Let us follow the [path] together.","Let us meet on the [hill] instead."].includes(line))line=line.replace("Let us","Let's");
  return {word,text:line.replace(/[\[\]]/g,''),gap:line.replace(/\[.*?\]/,'___'),zh:translation.split('|')[n],prompt:prompts?.split('|')[n]};
 });
 const questions=[0,1,2,3].flatMap(stage=>beats.map((beat,n)=>{
  const step=stage*5+n+1,answerIndex=(answerSeed*2+stage+n*2)%3;
  const options=[beats[(n+1+stage)%5].word,beats[(n+2+stage)%5].word];
  // The fourth pass wraps past the target; take the next word instead.
  if(options.includes(beat.word))options[options.indexOf(beat.word)]=beats[(n+1)%5].word;
  options.splice(answerIndex,0,beat.word);
  const listeningSentence=stage===3?starterSentences[id]?.[beat.word]:null;
  return {id:id+'-'+step,stage,beat,choices:options.map((word,k)=>({id:String(k+1),word})),answer:String(answerIndex+1),...(listeningSentence?{listeningSentence}:{})};
 }));
 return {id,bridge,readingHelp:!listeningStories.has(id),title,zh,intro,opening,beats,questions,image:storyWords[beats[0].word].image};
}
const bridgeLevels=bridgeStories.map(([id,after,...story])=>({after,lesson:makeLevel(id,story,true)}));
const originalLevels=chapters.flatMap(([id,...row])=>[
 makeLevel(id,[...row,openings[id]]),
 ...bridgeLevels.filter(b=>b.after===id).map(b=>b.lesson),
]);
export const originalStoryOrder=originalLevels.map(lesson=>lesson.id);

const simplerLines={
 'story-trail-13-11':['I see the river.','我看見河流。'],
 'story-trail-13-14':['The deer is by the river.','鹿在河邊。'],
 'story-trail-13-15':['The deer has a little ear.','鹿有一隻小耳朵。'],
 'story-trail-15-12':['Take the umbrella.','帶上雨傘。'],
 'story-trail-15-13':['Look at the roof.','看看屋頂。'],
};
const firstThenRead=[
 ['map','gate','bridge'],['door','book','bag'],['book','bag','pencil'],
 ['tree','bridge','bag'],['apple','bridge','basket'],
];
const firstThenListen=[
 ['First, the map. Then, the gate.','What comes after the map?','gate',['gate','map','bag'],'先看地圖，再到大門。'],
 ['First, the door. Then, the bag.','What is first?','door',['bag','book','door'],'先到門邊，再拿袋子。'],
 ['First, take the pencil. Then, pick up the book.','What is next?','book',['pencil','book','bag'],'先拿鉛筆，再拿書。'],
 ['First, look at the tree. Then, walk to the bridge.','What is first?','tree',['tree','bridge','basket'],'先看樹，再走到橋邊。'],
 ['First, take the apple. Then, get the basket.','What do you get after the apple?','basket',['apple','bridge','basket'],'先拿蘋果，再拿籃子。'],
];
function withChoices(question,words,answer){
 // Keep the answer ID valid in both the old and new client during a rollout.
 const distractors=question.choices.filter(choice=>choice.id!==question.answer).map(choice=>choice.id);
 return {...question,choices:words.map(word=>({id:word===answer?question.answer:distractors.shift(),word}))};
}
function updateStory(lesson){
 const beats=lesson.beats.map((beat,index)=>{
  const updated=simplerLines[lesson.id+'-'+(index+11)];
  return updated?{...beat,text:updated[0],zh:updated[1],gap:updated[0].replace(new RegExp('\\b'+beat.word+'\\b','i'),'___')}:beat;
 });
 const questions=lesson.questions.map((row,index)=>{
  const question=index>=10?{...row,beat:beats[index%5]}:row;
  if(lesson.id!=='story-trail-38')return question;
  const readChoices=firstThenRead[index-10];
  if(readChoices)return withChoices(question,readChoices,row.beat.word);
  const listen=firstThenListen[index-15];
  if(!listen)return question;
  const [text,prompt,word,choices,zh]=listen;
  return withChoices({...question,beat:{...question.beat,text,prompt,word,zh}},choices,word);
 });
 return {...lesson,questions};
}
const lessons=new Map([
 ...originalLevels.map(lesson=>[lesson.id,updateStory(lesson)]),
 ...life.chapters.map(chapter=>[chapter.id,{
  ...chapter,bridge:false,
  readingHelp:!listeningStories.has(chapter.id),image:storyWords[chapter.beats[0].word].image,
 }]),
]);
const openingTranslations={
 'story-trail-1':'雲狐去野餐。',
 'story-trail-2':'我們有點心可以一起分享。',
 'story-trail-3':'我們準備好去上學了。',
 'story-trail-4':'我們得冒雨去搭公車。',
 'story-trail-5':'該睡覺了。',
 'story-trail-6':'我們和朋友一起玩吧。',
 'story-trail-7':'和我一起看看窗外吧。',
 'story-trail-8':'我們去散步吧。',
 'story-trail-9':'我們可以種下一顆種子，讓它長大。',
 'story-trail-10':'我們去市場買點心吧。',
 'story-trail-11':'我們的朋友口渴了。',
 'story-trail-12':'我們得找到藍色大門。',
 'story-trail-13':'我們的朋友在河對岸。',
 'story-trail-14':'我們有個箱子要送。',
 'story-trail-15':'我們找個乾燥的地方吧。',
 'story-trail-16':'我們的朋友還沒到。',
 'story-trail-17':'我們去看看水邊有什麼吧。',
 'story-trail-18':'進來和我們一起坐吧。',
 'story-trail-19':'我把包包忘在公車上了。',
 'story-trail-20':'我們來做一塊花園用的牌子吧。',
 'story-trail-21':'天快黑了。',
 'story-trail-22':'你可以幫我關門嗎？',
 'story-trail-23':'有東西在這裡留下了一個小小的痕跡。',
 'story-trail-24':'我們得為節慶做好準備。',
 'story-trail-25':'我們能安全過河嗎？',
 'story-trail-26':'我們的朋友需要休息一下。',
 'story-trail-27':'洞穴裡可能有線索。',
 'story-trail-28':'小鳥們需要一個乾燥的地方。',
 'story-trail-29':'我們來收拾旅行要帶的東西吧。',
 'story-trail-30':'我們可以沿著燈光回家。',
 'story-trail-31':'我們來準備野餐要帶的東西吧。',
 'story-trail-32':'你看到了什麼？',
 'story-trail-33':'我們來幫雲狐吧。',
 'story-trail-34':'我們一起分享點心吧。',
 'story-trail-35':'你可以幫我找我的東西嗎？',
 'story-trail-36':'看看房間裡有什麼。',
 'story-trail-37':'開口要一份點心。',
 'story-trail-38':'仔細聽接下來是什麼。',
 'story-trail-39':'什麼能幫上忙？',
 'story-trail-40':'找找看有什麼線索。',
 'story-trail-41':'看！紅色、藍色、綠色、黃色、白色。',
 'story-trail-42':'一、二、三、四、五！',
 'story-trail-43':'我的家人來了！',
 'story-trail-44':'我們來看看貓和狗吧。',
 'story-trail-45':'你今天感覺怎麼樣？',
 'story-trail-46':'我們準備出門吧。',
 'story-trail-47':'我們去跟動物們打招呼吧。',
 'story-trail-48':'我們一起做早餐吧。',
 'story-trail-49':'來看看我家吧。',
 'story-trail-50':'我們來數燈籠吧。',
};
export const storyLevels=life.order.map((id,index)=>({...lessons.get(id),level:index+1,openingZh:openingTranslations[id]}));
export const storyById=new Map(storyLevels.map(chapter=>[chapter.id,chapter]));
