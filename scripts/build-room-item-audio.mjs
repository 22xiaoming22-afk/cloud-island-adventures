// Generate only authored catalogue lines. macOS; offline; no microphone.
import {execFileSync} from 'node:child_process';
import {constants,copyFileSync,existsSync,mkdirSync,mkdtempSync,readFileSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {ROOM_WORDS,ROOM_TOY_QUIZ_WORDS,roomWordCue,roomItemCue,roomToyQuizCue} from '../src/modules/Room/roomItemSpeech.mjs';
import {progressTestModules} from './server-progress-test-loader.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const output=join(root,'public/assets/room/room-item-audio-v1');
const scratch=mkdtempSync(join(tmpdir(),'skysprig-item-audio-'));
mkdirSync(output,{recursive:true});
const cues=new Map();
const add=({url,text})=>{if(url.startsWith('/assets/room/room-item-audio-v1/'))cues.set(basename(url),text);};
for(const item of progressTestModules().catalog.ROOM_DECORATIONS){
 const cue=roomItemCue(item,false);
 if(!cue)throw Error('Missing catalogue policy: '+item.id);
 add(cue);
}
for(const word of Object.keys(ROOM_WORDS))add(roomWordCue(word,true));
for(const word of ROOM_TOY_QUIZ_WORDS)add(roomToyQuizCue(word));
for(const [file,line] of cues){
 const final=join(output,file);
 if(existsSync(final)){if(statSync(final).size<6000)throw Error('Existing clip is incomplete: '+file);continue;}
 const aiff=join(scratch,file+'.aiff'),wav=join(scratch,file);
 execFileSync('/usr/bin/say',['-v','Samantha','-r','150','-o',aiff,line]);
 execFileSync('/usr/bin/afconvert',['-f','WAVE','-d','LEI16@24000',aiff,wav]);
 const bytes=readFileSync(wav);
 if(bytes.length<6000||bytes.toString('ascii',0,4)!=='RIFF')throw Error('Incomplete clip: '+file);
 copyFileSync(wav,final,constants.COPYFILE_EXCL);
}
console.log(cues.size+' room vocabulary, sentence, name and prompt clips ready.');
