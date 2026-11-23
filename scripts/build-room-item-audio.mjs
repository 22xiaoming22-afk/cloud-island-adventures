// Verify the approved game assets without going online or synthesizing fallback speech.
import {readFileSync} from 'node:fs';
import {ROOM_WORDS, ROOM_TOY_QUIZ_WORDS, roomWordCue, roomItemCue, roomToyQuizCue} from '../src/modules/Room/roomItemSpeech.mjs';
import {progressTestModules} from './server-progress-test-loader.mjs';
const base='/assets/room/room-item-audio-marin-v1/';
const cues=[
 ...progressTestModules().catalog.ROOM_DECORATIONS.map(item=>roomItemCue(item,false)),
 ...Object.keys(ROOM_WORDS).map(word=>roomWordCue(word,true)),
 ...ROOM_TOY_QUIZ_WORDS.map(roomToyQuizCue),
];
const registry=JSON.parse(readFileSync(new URL('../public/assets/cultivation/voice-marin-refresh-v1.json',import.meta.url)));
const records=new Map(registry.clips.map(row=>[row.url,row]));
for(const cue of cues){
 if(!cue)throw Error('Missing authored catalogue cue');
 if(!cue.url.startsWith(base))continue; // Existing approved vocabulary banks.
 const file=readFileSync(new URL('../public'+cue.url,import.meta.url));
 if(records.get(cue.url)?.text!==cue.text||file.toString('ascii',0,4)!=='RIFF')throw Error('Missing approved recording for '+cue.text);
}
console.log(new Set(cues.filter(cue=>cue.url.startsWith(base)).map(cue=>cue.url)).size+' OpenAI room catalogue recordings verified.');
