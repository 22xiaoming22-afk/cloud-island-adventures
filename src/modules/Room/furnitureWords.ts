import {PLAY_WORDS,type PlayWord} from '../../../outputs/sky-island-preview/rig/playVocabulary.mjs';
import type {ROOM_TOY_QUIZ_WORDS} from './roomItemSpeech.mjs';

export type FurnitureWord=Exclude<PlayWord,'wood'|'stone'>|typeof ROOM_TOY_QUIZ_WORDS[number];
// Keep the four original words in the Lantern Trail exposure allowlist.
// The new room-only vocabulary belongs to My Room and the parent summary.
export const furnitureAudio={chair:PLAY_WORDS.chair.audio,table:PLAY_WORDS.table.audio,bed:PLAY_WORDS.bed.audio,lamp:PLAY_WORDS.lamp.audio};
export const roomQuizArt:Record<FurnitureWord,{picture:string;clue:string}>={
 chair:{picture:'/assets/cultivation/lantern-starter-v1/chair.webp',clue:'Look for a seat.'},
 table:{picture:'/assets/cultivation/word-window-v2/table.webp',clue:'Look for a flat top with legs.'},
 bed:{picture:'/assets/room/furniture-preview-v1/jade-jade-bed-v8.webp',clue:'Look for a place to sleep.'},
 lamp:{picture:'/assets/room/furniture-preview-v1/quiz-table-lamp-v1.webp',clue:'Look for a light.'},
 train:{picture:'/assets/room/furniture-preview-v1/jade-wooden-train-v8.webp',clue:'Look for the toy with little cars in a row.'},
 fox:{picture:'/assets/room/furniture-preview-v1/jade-fox-plush-v8.webp',clue:'Look for a toy animal with pointy ears.'},
 boat:{picture:'/assets/room/furniture-preview-v1/jade-toy-v8.webp',clue:'Look for something that floats.'},
 ball:{picture:'/assets/room/furniture-preview-v1/brocade-ball-v1.webp',clue:'Look for something round that rolls.'},
 drum:{picture:'/assets/room/furniture-preview-v1/little-drum-v1.webp',clue:'Look for a toy you tap to make a beat.'},
};
