import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {PLAY_WORDS,notePlayWord,readPlayVocabulary} from '../outputs/sky-island-preview/rig/playVocabulary.mjs';
import {roomQuest,roomQuestAudio} from '../src/modules/Room/roomQuest.ts';
import {roomItemCue,roomSpeechTurn,ROOM_TOY_QUIZ_WORDS,nameOnlyRoomItems} from '../src/modules/Room/roomItemSpeech.mjs';
import {progressTestModules} from './server-progress-test-loader.mjs';
const items=progressTestModules().catalog.ROOM_DECORATIONS;

test('vocabulary evidence stays in its own device slot and never treats listening as an answer',()=>{
 const values=new Map(),storage={getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)};
 notePlayWord('1','wood','heard',storage);
 notePlayWord('1','wood','heard',storage);
 notePlayWord('1','chair','miss',storage);
 notePlayWord('1','chair','right',storage);
 notePlayWord('2','lamp','right',storage);
 notePlayWord('preview','chair','right',storage);
 notePlayWord('1','constructor','miss',storage);
 assert.deepEqual(Object.keys(readPlayVocabulary('1',storage)).sort(),['chair','wood']);
 assert.deepEqual(readPlayVocabulary('1',storage).wood,{heard:true,right:0,miss:0});
 assert.deepEqual(readPlayVocabulary('1',storage).chair,{heard:false,right:1,miss:1});
 assert.deepEqual(Object.keys(readPlayVocabulary('2',storage)),['lamp']);
 assert.deepEqual(Object.keys(readPlayVocabulary('test',storage)),[]);
 assert.equal(values.size,2);
});

test('online room words use existing device-only, account-scoped vocabulary',()=>{
 const a='online:01234567-89ab-cdef-0123-456789abcdef:1',b='online:abcdef01-2345-6789-abcd-ef0123456789:1';
 const values=new Map(),storage={getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)};
 notePlayWord(a,'train','heard',storage);
 notePlayWord(a,'fox','right',storage);
 assert.deepEqual(Object.keys(readPlayVocabulary(a,storage)).sort(),['fox','train']);
 assert.deepEqual(Object.keys(readPlayVocabulary(b,storage)),[]);
 assert.deepEqual(Object.keys(readPlayVocabulary('1',storage)),[]);
});

test('material, furniture and full room instructions have actual local WAV data',()=>{
 const clips=[...new Set([...Object.values(PLAY_WORDS).map(row=>row.audio),...roomQuestAudio,...items.flatMap(item=>[false,true].map(sentence=>roomItemCue(item,sentence).url))])];
 for(const path of clips){
  const bytes=readFileSync(new URL('../public'+path,import.meta.url));
  assert.ok(bytes.length>4096,path);
  assert.equal(bytes.toString('ascii',0,4),'RIFF',path);
  assert.equal(bytes.toString('ascii',8,12),'WAVE',path);
 }
});

test('room guests rotate both instructions and correct answer positions',()=>{
 const visits=Array.from({length:13},(_,index)=>roomQuest(index));
 assert.equal(new Set(visits.flat().map(q=>q.audio)).size,12);
 for(const [index,[find,move]] of visits.entries()){
  assert.equal(find.kind,'find');
  assert.equal(move.kind,'place');
  assert.notEqual(find.target,move.target);
  if(index){
   assert.notEqual(find.target,visits[index-1][0].target);
   assert.notEqual(move.target,visits[index-1][1].target);
  }
  for(const q of [find,move]){
   assert.equal(new Set(q.options).size,3);
   assert.ok(q.options.includes(q.target));
   if(q.kind==='place'){
    assert.deepEqual([...q.options].sort(),['bed','chair','table']);
    assert.ok(!q.options.includes(q.item));
    assert.match(q.result[0],new RegExp('the '+q.target+'\\.$'));
    assert.ok(q.result[1]);
   }
  }
 }
 for(const step of [0,1])assert.equal(new Set(visits.map(pair=>pair[step].options.indexOf(pair[step].target))).size,3);
});

test('each room item has a pronounceable cue, and name-only items never become quiz or learning words',()=>{
 assert.equal(new Set(items.map(item=>item.id)).size,items.length);
 for(const item of items){
  const first=roomSpeechTurn(item,null),again=roomSpeechTurn(item,first.next);
  assert.ok(first.cue.url,item.id);
  if(nameOnlyRoomItems.includes(item.id)){
   assert.equal(first.cue.text,item.id==='cushion'?'cushion':item.name);
   if(item.id==='cushion'){
    assert.equal(first.cue.url,'/assets/room/room-item-audio-marin-v1/word-cushion.wav');
    assert.ok(statSync(new URL('../public'+first.cue.url,import.meta.url)).size>44);
   }
   assert.equal(first.cue.word,undefined);
   assert.equal(again.cue.url,first.cue.url);
  }else{
   assert.equal(first.cue.text,first.cue.word);
   assert.equal(again.cue.word,first.cue.word);
   assert.notEqual(again.cue.url,first.cue.url);
   assert.equal(roomSpeechTurn(item,again.next).cue.url,first.cue.url);
  }
 }
 for(const [id,word,line] of [['wooden-train','train','A little train!'],['fox-plush','fox','A cute fox!']]){
  const item=items.find(row=>row.id===id);
  assert.equal(roomItemCue(item,false).text,word);
  assert.equal(roomItemCue(item,true).text,line);
 }
 const beginner=['chair','bed','table','lamp',...ROOM_TOY_QUIZ_WORDS];
 for(let visit=0;visit<27;visit++)for(const {target,options} of roomQuest(visit)){
  assert.ok(beginner.includes(target));
  assert.ok(options.every(word=>beginner.includes(word)));
 }
 for(const id of nameOnlyRoomItems)assert.ok(items.some(item=>item.id===id));
 for(const path of ['jade-fox-plush-v8','jade-wooden-train-v8','jade-toy-v8','brocade-ball-v1','little-drum-v1']){
  assert.ok(statSync(new URL('../public/assets/room/furniture-preview-v1/'+path+'.webp',import.meta.url)).size>0);
 }
});

test('room quests can practice all fifty learned Lantern words while retaining the furniture task',async()=>{
 const {lifeStoryWords}=await import('../src/modules/PhraseAdventure/storyTrail.mjs');
 const target=new Set();
 for(let visit=1;visit<lifeStoryWords.length*2;visit+=2){
  const [find,place]=roomQuest(visit,lifeStoryWords);
  assert.ok(lifeStoryWords.includes(find.target));
  assert.equal(find.options.filter(word=>word===find.target).length,1);
  assert.equal(new Set(find.options).size,3);
  assert.ok(find.audio.startsWith('/assets/'));
  assert.equal(place.kind,'place');
  target.add(find.target);
 }
 assert.equal(target.size,50);
 const [find]=roomQuest(1,['red']);
 assert.equal(find.target,'red');
 assert.ok(!find.options.includes('blue'));
});
