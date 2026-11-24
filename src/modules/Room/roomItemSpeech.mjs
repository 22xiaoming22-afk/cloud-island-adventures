import {PLAY_WORDS} from '../../../outputs/sky-island-preview/rig/playVocabulary.mjs';

// Everyday, visually identifiable nouns. Product names stay in the catalogue.
export const ROOM_WORDS={
 ball:['球','A round ball!'],
 basket:['籃子','A little basket!'],
 bed:['床','A soft bed!'],
 blocks:['積木','Let’s stack the blocks!'],
 boat:['船','A little boat!'],
 book:['書','Let’s read a book!'],
 bowl:['碗','A little bowl!'],
 chair:['椅子','A comfy chair!'],
 desk:['書桌','This is my desk.'],
 drum:['鼓','Tap the drum!'],
 duck:['鴨子','A little duck!'],
 fox:['狐狸','A cute fox!'],
 lamp:['燈','Turn on the lamp!'],
 map:['地圖','Look at the map!'],
 mirror:['鏡子','Look in the mirror!'],
 piano:['鋼琴','Play the piano!'],
 plant:['植物','A green plant!'],
 rabbit:['兔子','A little rabbit!'],
 rug:['地毯','A soft rug!'],
 shelf:['架子','Put it on the shelf!'],
 sofa:['沙發','Sit on the sofa!'],
 table:['桌子','A small table!'],
 train:['火車','A little train!'],
 turtle:['烏龜','A little turtle!'],
};
export const ROOM_TOY_QUIZ_WORDS=['train','fox','boat','ball','drum'];
const roomVoice='/assets/room/room-item-audio-marin-v1';
export function roomToyQuizCue(word){
 return {text:`Where is the ${word}?`,url:`${roomVoice}/find-${word}.wav`};
}
const teachingWords={
 'crescent-sofa':'sofa','bamboo-bunk-bed':'bed','lotus-petal-chair':'chair',
 'cloud-dressing-mirror':'mirror','cloud-canopy-bed':'bed','cloud-piano':'piano',
 'bamboo-rocking-chair':'chair','cloud-corner-shelf':'shelf','writing-desk':'desk',
 'bamboo-armchair':'chair','reading-easel':'book','jade-stone-turtle':'turtle',
 'cloud-yarn-basket':'basket','cloud-treasure-map':'map','pearl-shell-bowl':'bowl',
 'wooden-duck-pull':'duck','bamboo-picnic':'basket','tea-table':'table',
 'brocade-ball':'ball','lotus-bowl':'bowl','jade-rabbit':'rabbit','toy-basket':'basket',
 'little-drum':'drum',plant:'plant',rug:'rug',lamp:'lamp',toy:'boat',
 'jade-bed':'bed','wooden-train':'train','fox-plush':'fox','cloud-blocks':'blocks',
};
// Not quiz material. Read the catalogue name without recording learning.
export const nameOnlyRoomItems=[
 'round-moon-door-screen','scroll-display-stand','jade-fireplace','moon-reading-nook',
 'bamboo-washstand','lotus-sideboard','garden-potting-bench','moon-puppet-stage',
 'silk-loom-stand','lotus-chest-bench','round-tea-pavilion','moon-spinning-wheel',
 'moon-dresser','apothecary-cabinet','lotus-bench','harp-stand','tea-trolley',
 'bamboo-hammock','moon-aquarium','ceramic-lotus-vase','folded-paper-city',
 'bamboo-water-wheel','moon-puzzle-board','lotus-tea-tray','star-kaleidoscope',
 'folded-camping-stool','little-mushroom-pot','bamboo-birdhouse','lotus-tile-path',
 'cloud-coin-chest','silk-doll-cradle','moon-scent-burner','bamboo-domino-tray',
 'cloud-balance-stones','jade-chess','folded-quilt','lotus-sand-tray','crane-mobile',
 'scroll-bundle','ceramic-pitcher','moon-music-box','bamboo-shoe-rack','pebble-tower',
 'folding-screen','spinning-top','rocking-deer','ring-toss','books','cushion',
];
const names=new Set(nameOnlyRoomItems);
const familiar={bed:PLAY_WORDS.bed.audio,chair:PLAY_WORDS.chair.audio,lamp:PLAY_WORDS.lamp.audio,table:PLAY_WORDS.table.audio};

export function roomWordCue(word,sentence){
 if(sentence)return {text:ROOM_WORDS[word][1],url:`${roomVoice}/sentence-${word}.wav`};
 if(Object.hasOwn(familiar,word))return {text:word,url:familiar[word]};
 return {text:word,url:`${roomVoice}/word-${word}.wav`};
}

export function roomItemCue(item,sentence){
 if(item.id==='cushion')return {text:'cushion',url:`${roomVoice}/word-cushion.wav`,word:undefined};
 const word=Object.hasOwn(teachingWords,item.id)?teachingWords[item.id]:undefined;
 if(word)return {...roomWordCue(word,sentence),word};
 if(names.has(item.id))return {text:item.name,url:`${roomVoice}/name-${item.id}.wav`,word:undefined};
 return null;
}

export function roomSpeechTurn(item,previous){
 const sentence=previous?.id===item.id&&!previous.sentence;
 const cue=roomItemCue(item,sentence);
 return cue?{cue,next:{id:item.id,sentence:Boolean(cue.word&&sentence)}}:null;
}
