import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import metadata from '../public/assets/cultivation/voice-marin-refresh-v1.json' with {type:'json'};
import fixed from '../public/assets/cultivation/speech-mini-v1/manifest.json' with {type:'json'};
import lines from '../src/modules/PhraseAdventure/phraseLineAudio.json' with {type:'json'};
import words from '../src/modules/PhraseAdventure/legacyMarinWords.json' with {type:'json'};
import {roomWordCue,roomToyQuizCue,roomItemCue} from '../src/modules/Room/roomItemSpeech.mjs';
import {phonicsVoice} from '../src/modules/PhraseAdventure/lanternPhonics.mjs';

test('replacement clips are unique pre-recorded Marin audio with valid PCM and a playable train set',()=>{
 assert.equal(metadata.model,'gpt-realtime-2.1-mini');
 assert.equal(metadata.voice,'marin');
 const clips=new Map(metadata.clips.map(row=>[row.url,row]));
 assert.equal(clips.size,232);
 assert.equal(clips.size,metadata.clips.length);
 for(const row of clips.values()){
  const b=fs.readFileSync(new URL('../public'+row.url,import.meta.url));
  assert.equal(b.toString('ascii',0,4),'RIFF',row.url);
  assert.equal(b.readUInt32LE(24),24000,row.url);
  assert.equal((b.length-44)/48000,row.seconds,row.url);
 }
 for(const cue of [roomWordCue('train',false),roomWordCue('train',true),roomToyQuizCue('train'),roomItemCue({id:'cushion',name:'Cloud Cushion'},false)]){
  assert.equal(clips.get(cue.url)?.text,cue.text);
 }
 for(const [word,url] of Object.entries(phonicsVoice))assert.equal(clips.get(url)?.text,word);
 assert.equal(Object.values(lines).some(url=>url.includes('/phrase-lines-v1/')),false);
 assert.equal(Object.values(fixed.entries).some(row=>row.voice==='samantha-en-US'),false);
 for(const [word,cue] of Object.entries(words))assert.equal(clips.get(cue.url)?.text,word);
});
