import {storyWords} from './storyTrail.mjs';

// For words that cannot be shown by themselves, show the example's picture,
// clearly labeled as context rather than as a literal definition.
const usage=`
animals|動物|living creatures like birds and cats
apples|蘋果|round fruits with a crisp bite
bananas|香蕉|long, curved fruits
books|書|sets of pages you can read
breakfast|早餐|the first meal of the day
count|數一數|say how many there are
cups|杯子|small containers to drink from
eyes|眼睛|the parts you see with
family|家人|people who belong to the same family
feel|感覺|have a feeling
hello|你好|a word used to greet someone
how|怎麼樣|asks the way something is
lanterns|燈籠|lights you can carry
legs|腿|the parts you stand and walk on
makes|做、製作|puts things together to create something
say|說|use words to tell someone something
stones|石頭|small pieces of rock
a|一個／一隻|one of something
an|一個／一隻|one of something, before a vowel sound
the|那個／這個|the one we are talking about
above|在上方|higher than
across|在對面／穿過|on or toward the other side
after|在……之後|later than
all|全部|every part
and|和／而且|joins words or ideas
another|另一個|one more or a different one
around|四周|on all sides, or in different places nearby
are|是／在|a form of be used with you or more than one
ask|詢問|say a question
at|在／朝向|points to a place, time, or target
away|離開|farther from here
back|回去／往後|toward an earlier place or position
bed|床（time for bed：該睡覺了）|a place to sleep
ball|球|a round thing you can throw or bounce
be|是／在|to exist or to have a quality
before|在……之前|earlier than
behind|在後面|at the back of
beside|在旁邊|next to
blew|吹了|moved air; past of blow
blue|藍色的|the color of a clear sky
breeze|微風|a gentle wind
bring|帶來|carry something here
bush|灌木|a short plant with many branches
but|但是|joins different or opposite ideas
buy|買|pay money to get something
by|在旁邊|near or next to
can|可以／能|be able to
case|情況（in case：以防）|a situation; in case means to be ready if it happens
catch|趕上／接住|reach in time or grab something moving
caught|卡住了／被抓住|held or stuck; past of catch
check|檢查|look to make sure
close|關上|shut something
cold|冷的|having a low temperature; not warm
clue|線索|information that helps you find an answer
come|來|move toward here
comes|來了／來自|moves here or starts from a place
cool|涼爽的|a little cold
could|能不能／可以|a polite way to ask if someone can do something
cover|覆蓋／遮蓋物|put something over; something that goes on top
cross|穿過|go from one side to the other
dark|黑暗的|with very little light
deliver|送達|bring something to its destination
do|做（do not：不要）|carry out an action; helps make a negative with not
down|向下|toward a lower place
draw|畫|make a picture or a line
drink|喝|take liquid into your mouth and swallow
driver|司機|a person who drives
dry|乾的|not wet
easily|輕鬆地|without much trouble
empty|空的|with nothing or no one in it
entrance|入口|the place where you go in
everyone|每個人|all the people
feels|感覺起來|seems a certain way when touched or experienced
festival|節慶|a special time when people celebrate together
finally|終於|at last, after some time
find|找到|see or get what you were looking for
first|首先；第一個|before everything else
fit|放得下|be the right size for a space
flat|平的|level or not curved
floor|地板／地面|the surface you stand on
fly|飛|move through the air
follow|沿著／跟著|go the same way as something
food|食物|something to eat
for|為了／給|shows who something is meant for or why
friend|朋友|someone you like and spend time with
friends|朋友們|more than one friend
from|從|shows where something starts
front|前面|the forward part of something
garden|花園|a place where people grow plants
get|拿到／變得|go and take, or become
getting|正在變得|becoming a certain way
give|給|let someone have something
gives|給；提供|lets someone have something
go|去|move to a place
going|正在去／移動|moving somewhere
ground|地面|the land under your feet
grow|長大|get bigger over time
hang|掛|attach something so it can dangle
has|有|owns or holds; form of have
have|有|own, hold, or receive
head|前往|go toward a place
hears|聽見|notices a sound
help|幫忙|make something easier for someone
helps|幫助|makes something easier for someone
here|這裡|in this place
higher|更高|farther up than before
hold|握住／固定|keep in your hand or keep in place
i|我|the person who is talking
if|如果|shows something might happen
in|在……裡面|inside
inside|在裡面|within something
instead|改成|in place of something else
into|進入……裡面|from outside to inside
is|是／在|a form of be for one thing or person
it|它|the thing we are talking about
its|它的／牠的|belonging to the thing or animal
keep|保持／保留|make something stay as it is
keeps|使……保持|makes something stay as it is
last|上一個（last night：昨晚）|the one just before now
late|遲到的|after the expected time
leave|離開／留下|go away or let something stay behind
left|左邊／留下了|the opposite of right, or past of leave
let|讓（let us：我們一起吧）|allow; let us suggests doing something together
let's|我們一起……吧|short for “let us”; suggests doing something together
lifts|抬起|moves something upward
light|光；輕的|brightness, or not heavy
listen|聽|pay attention to a sound
lights|燈光|things that make it bright
like|喜歡（would like：想要）|enjoy; would like is a polite way to say want
line|線|a long, narrow mark
little|小的|small
long|長的／久的|lasting a lot of time or reaching a great distance
look|看|use your eyes to see
low|低的|not far up
made|做了／留下了|created something; past of make
make|製作|create something
mark|記號／做記號|a small sign, or to put a sign on something
market|市場|a place where people buy and sell things
may|也許|shows that something is possible
me|我（動作的對象）|the person talking, as the one receiving an action
meet|見面|come together at a place
miss|錯過|arrive too late to catch something
move|移動|change place
moves|移動|changes place
my|我的|belonging to me
near|靠近|not far away
need|需要|must have something
needs|需要|must have something
new|新的|made or found recently
next|接下來|after this or immediately after something else
night|晚上|the dark part of the day
not|不／沒有|makes an idea negative
note|紙條／短訊息|a short written message
now|現在|at this time
of|……的／一……|connects a thing with what it belongs to or contains
off|離開／不碰到|away from something
on|在……上面|touching the top or surface of something
one|一個|the number 1
open|打開／開著的|make a way through or not shut
other|另一個|the different one
others|其他人|the other people
our|我們的|belonging to us
out|在外面／出來|outside or away from inside
pack|收進行李|put things in a bag for a trip
people|人們|more than one person
pick|撿／選（pick up：撿起）|choose; pick up means lift something
picnic|野餐|a meal that you eat outside
piece|一塊／一張|one part of something
place|地方／原位|a spot or position
play|玩|do something for fun
please|請|a polite word for asking
pocket|口袋|a small pouch in clothes or a bag
points|指向|shows a direction
pour|倒（液體）|make liquid flow out of a container
push|推|move something away by pressing it
put|放|move something to a place and leave it there
quiet|安靜的|making little or no noise
reach|到達／伸手拿到|get to a place or touch something near you
read|閱讀|look at words and understand them
ready|準備好了|able to start now
rest|休息|time to stop and get your energy back
rise|升起|move up
roofs|屋頂（複數）|top covers of buildings
room|空間／房間|space for something, or a part of a building
roots|根（複數）|parts of a plant that usually grow under the ground
safely|安全地|without danger
school|學校|a place where students learn
see|看見|notice with your eyes
set|放好|put something down in a place
shade|陰涼處|a place where sunlight is blocked
share|分享|let someone else have some
should|應該|shows a good thing to do
side|一邊|one part to the left or right
sit|坐|rest your body on a chair or another surface
sign|標牌|a board or mark that gives information
slippery|滑的|easy to slide on
snack|點心|a small amount of food between meals
so|所以／為了|shows what happens because of something, or why you do it
softer|比較柔軟|easier to press or more gentle to touch
some|一些|an amount without an exact number
something|某個東西／某件事|a thing that is not named
soon|很快|in a short time
starts|開始|begins
stay|待著／保持|remain in a place or condition
stays|保持|remains in the same condition
step|踏一步|move one foot forward or onto something
stop|停止|come to an end
stops|停止|comes to an end
strong|強的|having a lot of force
take|拿／帶／走（某條路）|carry something or choose a way to go
tells|告訴|gives information
that|那個／那件事|points to a thing farther away, or joins an idea
then|然後|after that
there|那裡／有（there is）|in that place; there is introduces something
things|東西；物品|objects that someone has or uses
thirsty|口渴的|needing a drink
this|這個|points to something near us
time|時間|minutes and hours passing
tired|累的|needing rest
to|到／用來|points toward a place or introduces an action
today|今天|on this day
together|一起|with each other
too|也|as well
torn|撕破的|pulled apart and damaged
toward|朝向|in the direction of
trip|旅程|a journey to a place
turn|轉動|move around
under|在下方|below
up|向上|toward a higher place
upper|較高的|above another one
us|我們（動作的對象）|you and me, or the people with me
use|使用|do something with a tool or object
village|村莊|a small place where people live
wait|等|stay until something happens
waiting|正在等|staying until something happens
walk|走路／散步|move on foot, or a trip on foot
warm|暖和的|a little hot in a comfortable way
wash|清洗|clean something using water
raining|正在下雨|rain is falling
way|路／方法|a path to follow or how you do something
we|我們|I and at least one other person
wet|濕的|covered with water
what|什麼|asks about a thing or says which thing
when|當……時／何時|shows or asks about the time
where|哪裡／在……的地方|shows or asks about the place
while|在……期間|during the same time as
wide|寬的|with lots of space from side to side
will|將會|shows something is going to happen
with|和／用／帶著|together with someone or using something
work|工作／成果|an activity that takes effort, or what it makes
would|會（would like：想要）|helps make a polite request or offer
write|寫|make words with letters
yet|已經……了嗎／到現在|up to now
you|你／你們|the person or people being spoken to
your|你的／你們的|belonging to you
`;
const extras=Object.fromEntries(usage.trim().split('\n').map(line=>{const [word,zh,en]=line.split('|');return[word,{zh,en}];}));
export const storyGloss={...extras,...storyWords};
storyGloss.birds={zh:'鳥（複數）',en:'more than one bird',image:storyWords.bird.image};
