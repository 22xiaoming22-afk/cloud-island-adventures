// Device-local evidence only: no profile names, transcripts, times, or cloud sync.
export const PLAY_WORDS=Object.freeze({
 wood:{zh:'木頭',audio:'/assets/cultivation/speech-mini-v1/15b9a3ef5174cbc82d0d1a3a.wav'},
 stone:{zh:'石頭',audio:'/assets/cultivation/speech-mini-v1/a3dc2e17764f0221c8231b84.wav'},
 chair:{zh:'椅子',audio:'/assets/cultivation/story-trail-marin-v1/928e69dfbaefae9382274c2e.wav'},
 table:{zh:'桌子',audio:'/assets/cultivation/speech-mini-v1/efbb09956e823bc8c33d5492.wav'},
 bed:{zh:'床',audio:'/assets/cultivation/story-trail-marin-v1/306a7e2158c4a8f8e85398a6.wav'},
 lamp:{zh:'燈',audio:'/assets/cultivation/phrase-mini-v1/b87bb8d172c6d607f8fe1af9.wav'},
});
const allowedSlot=slot=>['1','2','3','test'].includes(slot)||/^online:[a-f0-9-]{36}:1$/i.test(slot);
const key=slot=>'skysprig.play-vocabulary.v1:'+slot;
const validWord=word=>typeof word==='string'&&/^[a-z]{1,24}$/.test(word)&&word!=='constructor'&&word!=='prototype';
const count=value=>Number.isSafeInteger(value)?Math.max(0,Math.min(999,value)):0;
export function readPlayVocabulary(slot,storage){
 const rows=Object.create(null);
 if(!allowedSlot(slot))return rows;
 try{
  const raw=JSON.parse((storage??globalThis.localStorage).getItem(key(slot))??'{}');
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return rows;
  for(const [word,value] of Object.entries(raw).slice(0,300)){
   if(!validWord(word)||!value||typeof value!=='object'||Array.isArray(value))continue;
   const right=count(value.right),miss=count(value.miss);
   if(value.heard===true||right||miss)rows[word]={heard:value.heard===true,right,miss};
  }
 }catch{/* Device storage is optional; the game still works. */}
 return rows;
}
export function notePlayWord(slot,word,outcome,storage){
 if(!allowedSlot(slot)||!validWord(word)||!['heard','right','miss'].includes(outcome))return;
 try{
  const target=storage??globalThis.localStorage,rows=readPlayVocabulary(slot,target);
  const row=rows[word]??={heard:false,right:0,miss:0};
  if(outcome==='heard'){row.heard=true;}
  else row[outcome]=Math.min(999,row[outcome]+1);
  // Store the most recently practiced word last, including repeat visits.
  delete rows[word];rows[word]=row;
  target.setItem(key(slot),JSON.stringify(rows));
 }catch{/* Never block a reward or mark an answer failed because storage is unavailable. */}
}
