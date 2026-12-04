const read=(word,choices)=>({kind:'read',word,choices});
const fresh=(word,choices)=>({...read(word,choices),newWord:true});
const onset=(word,choices)=>({kind:'onset',word,choices});

export const spellRounds=['cat','dog','cup','hat','box','bus','pen','pig','sun','bed','lid','net'];
const letterOrders=[[1,2,0],[2,0,1],[1,0,2],[2,1,0],[0,2,1]];
export function spellLetters(word,round){return letterOrders[round%letterOrders.length].map(index=>word[index]);}
// Read unfamiliar CVC words before hearing them. No word here is used for 6B spelling.
export const newWordReads=[
 fresh('fan',['fan','fin']),fresh('hen',['hat','hen']),fresh('log',['log','leaf']),fresh('fin',['fan','fin']),fresh('mug',['mug','map']),
];
export const firstSounds=[
 onset('cat',['cup','dog']),
 onset('book',['cat','basket']),
 onset('pencil',['banana','paper']),
 onset('banana',['book','paper']),
];
// One target not taught in the story in each set. Some have been available in
// the optional phonics games. Other targets revisit words taught by this chapter.
export const phonicsReviews={
 'story-trail-4':[read('bus',['box','bus']),fresh('cap',['cap','cup']),onset('bus',['paper','book'])],
 'story-trail-5':[read('cup',['cup','cat']),fresh('hat',['hen','hat']),onset('window',['water','book'])],
 'story-trail-6':[read('box',['box','bus']),read('dog',['door','dog']),fresh('bed',['bed','box'])],
 'story-trail-7':[read('box',['bed','box']),fresh('fin',['fin','fan']),onset('table',['window','towel'])],
 'story-trail-8':[read('sun',['seed','sun']),fresh('mug',['mug','map']),onset('path',['paper','sun'])],
 'story-trail-9':[read('sun',['sun','sand']),fresh('pen',['pig','pen']),onset('seed',['water','sun'])],
 'story-trail-10':[read('bag',['box','bed','bag']),read('sun',['sun','sand','seed']),fresh('pig',['pen','pig','pin'])],
 'story-trail-11':[read('fox',['fox','fin','fan']),read('bag',['box','bag','bed']),fresh('lid',['leaf','log','lid'])],
 'story-trail-12':[read('map',['mug','map','mat']),read('fox',['fan','fin','fox']),fresh('mud',['mud','mug','map'])],
 'story-trail-17':[read('net',['nest','nut','net']),read('map',['map','mat','mug']),fresh('mat',['mug','mat','map']),onset('sand',['paper','bag','seed'])],
 'story-trail-21':[read('map',['mat','map','mug']),fresh('log',['log','leaf','lid']),onset('moon',['sun','paper','map'])],
};
export const phonicsReviewStories=Object.keys(phonicsReviews);
// Existing v1 browser saves used the original displayed level.
const legacyBadges={7:'story-trail-4',8:'story-trail-5',9:'story-trail-6',10:'story-trail-7',11:'story-trail-8',12:'story-trail-9',17:'story-trail-10',18:'story-trail-11',19:'story-trail-12',24:'story-trail-17',28:'story-trail-21'};
// Phonics uses its own small picture cards, even for words also taught in stories.
export const phonicsArt={
 bag:'/assets/cultivation/lantern-phonics-v1/bag.svg',
 banana:'/assets/cultivation/lantern-phonics-v1/banana.svg',
 basket:'/assets/cultivation/lantern-phonics-v1/basket.svg',
 bed:'/assets/cultivation/lantern-phonics-v1/bed.svg',
 book:'/assets/cultivation/lantern-phonics-v1/book.svg',
 box:'/assets/cultivation/lantern-phonics-v1/box.svg',
 bus:'/assets/cultivation/lantern-phonics-v1/bus.svg',
 cap:'/assets/cultivation/lantern-phonics-v1/cap-baseball.webp',
 car:'/assets/cultivation/lantern-phonics-v1/car.svg',
 cat:'/assets/cultivation/lantern-phonics-v1/cat.svg',
 cup:'/assets/cultivation/lantern-phonics-v1/cup.svg',
 dog:'/assets/cultivation/lantern-phonics-v1/dog.svg',
 door:'/assets/cultivation/lantern-phonics-v1/door.svg',
 fan:'/assets/cultivation/lantern-phonics-v1/electric-desk-fan.svg',
 fin:'/assets/cultivation/lantern-phonics-v1/fin.svg',
 fox:'/assets/cultivation/lantern-phonics-v1/fox.svg',
 hat:'/assets/cultivation/lantern-phonics-v1/hat.svg',
 hen:'/assets/cultivation/lantern-phonics-v1/hen.svg',
 hot:'/assets/cultivation/lantern-phonics-v1/hot-steaming-cup.webp',
 leaf:'/assets/cultivation/lantern-phonics-v1/leaf.svg',
 lid:'/assets/cultivation/lantern-phonics-v1/lid-on-cup.webp',
 log:'/assets/cultivation/lantern-phonics-v1/log.svg',
 map:'/assets/cultivation/lantern-phonics-v1/map.svg',
 mat:'/assets/cultivation/lantern-phonics-v1/mat-at-door.webp',
 mud:'/assets/cultivation/lantern-phonics-v1/mud.svg',
 mug:'/assets/cultivation/lantern-phonics-v1/mug.svg',
 nest:'/assets/cultivation/lantern-phonics-v1/nest.svg',
 net:'/assets/cultivation/lantern-phonics-v1/net.svg',
 nut:'/assets/cultivation/lantern-phonics-v1/nut.svg',
 pan:'/assets/cultivation/lantern-phonics-v1/pan.svg',
 paper:'/assets/cultivation/lantern-phonics-v1/paper.svg',
 pen:'/assets/cultivation/lantern-phonics-v1/pen.svg',
 pig:'/assets/cultivation/lantern-phonics-v1/pig.svg',
 pin:'/assets/cultivation/lantern-phonics-v1/pin.svg',
 sand:'/assets/cultivation/lantern-phonics-v1/sand.svg',
 seed:'/assets/cultivation/lantern-phonics-v1/seed.svg',
 sheep:'/assets/cultivation/lantern-phonics-v1/sheep.svg',
 ship:'/assets/cultivation/lantern-phonics-v1/ship.svg',
 sun:'/assets/cultivation/lantern-phonics-v1/sun.svg',
 towel:'/assets/cultivation/lantern-phonics-v1/towel.svg',
 water:'/assets/cultivation/lantern-phonics-v1/water.svg',
 window:'/assets/cultivation/lantern-phonics-v1/window.svg',
};
export const phonicsVoice={
 cap:'/assets/cultivation/lantern-phonics-marin-v1/cap.wav',
 cup:'/assets/cultivation/lantern-phonics-marin-v1/cup.wav',
 pet:'/assets/cultivation/lantern-phonics-marin-v1/pet.wav',
 pit:'/assets/cultivation/lantern-phonics-marin-v1/pit.wav',
 pen:'/assets/cultivation/lantern-phonics-marin-v1/pen.wav',
 pan:'/assets/cultivation/lantern-phonics-marin-v1/pan.wav',
 hat:'/assets/cultivation/lantern-phonics-marin-v1/hat.wav',
 hot:'/assets/cultivation/lantern-phonics-marin-v1/hot.wav',
 ship:'/assets/cultivation/lantern-phonics-marin-v1/ship.wav',
 sheep:'/assets/cultivation/lantern-phonics-marin-v1/sheep.wav',
 pig:'/assets/cultivation/lantern-phonics-marin-v1/pig.wav',
 lid:'/assets/cultivation/lantern-phonics-marin-v1/lid.wav',
 fan:'/assets/cultivation/lantern-phonics-marin-v1/fan.wav',
 hen:'/assets/cultivation/lantern-phonics-marin-v1/hen.wav',
 log:'/assets/cultivation/lantern-phonics-marin-v1/log.wav',
 fin:'/assets/cultivation/lantern-phonics-marin-v1/fin.wav',
 mug:'/assets/cultivation/lantern-phonics-marin-v1/mug.wav',
 pin:'/assets/cultivation/lantern-phonics-marin-v1/pin.wav',
 mat:'/assets/cultivation/lantern-phonics-marin-v1/mat.wav',
 mud:'/assets/cultivation/lantern-phonics-marin-v1/mud.wav',
};
const sounds={
 a:'/assets/cultivation/lantern-phonics-v1/ae.wav',
 e:'/assets/cultivation/lantern-phonics-v1/eh.wav',
 i:'/assets/cultivation/lantern-phonics-v1/ih.wav',
 o:'/assets/cultivation/lantern-phonics-v1/ah.wav',
 u:'/assets/cultivation/lantern-phonics-v1/uh.wav',
 b:'/assets/cultivation/lantern-phonics-v1/b.wav',
 c:'/assets/cultivation/lantern-phonics-v1/k.wav',
 d:'/assets/cultivation/lantern-phonics-v1/d.wav',
 f:'/assets/cultivation/lantern-phonics-v1/f.wav',
 g:'/assets/cultivation/lantern-phonics-v1/g.wav',
 h:'/assets/cultivation/lantern-phonics-v1/h.wav',
 j:'/assets/cultivation/lantern-phonics-v1/j.wav',
 l:'/assets/cultivation/lantern-phonics-v1/l.wav',
 m:'/assets/cultivation/lantern-phonics-v1/m.wav',
 n:'/assets/cultivation/lantern-phonics-v1/n.wav',
 p:'/assets/cultivation/lantern-phonics-v1/p.wav',
 s:'/assets/cultivation/lantern-phonics-v1/s.wav',
 t:'/assets/cultivation/lantern-phonics-v1/t.wav',
 x:'/assets/cultivation/lantern-phonics-v1/x.wav',
};
export function phonicsLetterSound(letter){return sounds[letter];}
export function practiceAnswer(row){return row.kind==='read'?row.word:row.choices.find(choice=>choice[0]===row.word[0]);}
export function phonicsBadgeStories(raw,{legacy=false}={}){
 try{
  const parsed=JSON.parse(raw);
  return Array.isArray(parsed)?phonicsReviewStories.filter(story=>parsed.some(value=>legacy?Number.isInteger(value)&&legacyBadges[value]===story:value===story)):[];
 }catch{return [];}
}
