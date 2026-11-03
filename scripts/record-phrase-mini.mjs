// Offline authoring for the single approved fixed-copy batch. Never accepts external text.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {parseEnv} from 'node:util';import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';
import {PHRASE_LESSONS} from '../src/modules/PhraseAdventure/content.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),data=path.join(root,'src/modules/PhraseAdventure'),dir=path.join(root,'recording-work/lantern-mini-827-v1'),read=f=>JSON.parse(fs.readFileSync(f,'utf8')),write=(f,s)=>{fs.writeFileSync(f+'.tmp',s);fs.renameSync(f+'.tmp',f);};
const lineMap=read(data+'/phraseLineAudio.json'),wordMap=read(data+'/trailExtraAudio.json'),levels=read(data+'/trailLevels.json'),texts=new Set(['That fits the story.','Not saved yet. Check your connection and try again.','Your answer is not confirmed yet. Please check your connection and try again.']);
for(const l of levels){texts.add(l.intro);for(const q of l.questions)[q.sentence,q.clue,q.prompt,...q.choices.map(c=>c.label)].forEach(t=>texts.add(t));}
for(const l of PHRASE_LESSONS)for(const p of l.phrases){texts.add(p.context);texts.add(p.sentence);for(const q of p.questions)[q.prompt,q.clue,q.feedback,...q.choices.map(c=>c.label)].forEach(t=>texts.add(t));}
const jobs=[...[...texts].filter(t=>/\/(?:phrase-lines-v1|phrase-mini-v1)\//.test(lineMap[t])).map(t=>['line',t]),...Object.keys(wordMap).map(t=>['word',t])].map(([kind,text])=>({kind,text,id:crypto.createHash('sha256').update(kind+':'+text).digest('hex').slice(0,24)}));
if(jobs.length!==827||jobs.filter(j=>j.kind==='line').length!==453)throw Error('Unexpected fixed-copy set');
const model='gpt-realtime-2.1-mini',voice='marin',CAP=3000000; // integer micro-USD, shared across pilot, retries and all workers
fs.mkdirSync(dir,{recursive:true,mode:0o700});const lf=dir+'/ledger.json',ledger=fs.existsSync(lf)?read(lf):{},save=()=>write(lf,JSON.stringify(ledger)),spent=()=>Object.values(ledger).reduce((s,e)=>s+e.micro,0),ready=j=>fs.existsSync(dir+'/'+j.id+'.wav')&&ledger[j.id]?.ok===true;
const status=()=>console.log(JSON.stringify({finished:jobs.filter(ready).length,of:jobs.length,chargedOrReservedUSD:spent()/1e6,rejected:Object.values(ledger).filter(x=>!x.ok&&x.error).length}));
if(process.argv.includes('--status')){status();process.exit();}
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
function wav(p){let h=Buffer.alloc(44);h.write('RIFF');h.writeUInt32LE(p.length+36,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(24000,24);h.writeUInt32LE(48000,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(p.length,40);return Buffer.concat([h,p]);}
if(process.argv.includes('--install')){
 if(!jobs.every(ready))throw Error('Incomplete batch: will not replace existing playback');
 const target=root+'/public/assets/cultivation/phrase-mini-v1';fs.mkdirSync(target,{recursive:true});
 for(const j of jobs){const b=fs.readFileSync(dir+'/'+j.id+'.wav'),url='/assets/cultivation/phrase-mini-v1/'+j.id+'.wav';if(b.toString('ascii',0,4)!=='RIFF'||b.length<3000)throw Error('Invalid audio');fs.copyFileSync(dir+'/'+j.id+'.wav',root+'/public'+url);if(j.kind==='line')lineMap[j.text]=url;else wordMap[j.text]={url,start:0,end:(b.length-44)/48000};}
 write(data+'/phraseLineAudio.json',JSON.stringify(lineMap,null,1)+'\n');write(data+'/trailExtraAudio.json',JSON.stringify(wordMap,null,1)+'\n');status();process.exit();
}
const pilot=process.argv.includes('--pilot');if(!pilot&&!process.argv.includes('--record'))throw Error('Use --status, --pilot, --record or --install');
const key=parseEnv(fs.readFileSync(root+'/.env','utf8')).OPENAI_API_KEY;if(!key)throw Error('Missing local project key');
const lock=dir+'/record.lock';fs.closeSync(fs.openSync(lock,'wx'));process.on('exit',()=>fs.unlinkSync(lock));
const WS=createRequire(import.meta.url)('next/dist/compiled/ws');let stop='',at=0;
async function run(j){if(ready(j)||stop)return;const last=ledger[j.id],attempt=(last?.attempt||0)+1;if(attempt>3)return;
 const max=j.kind==='word'?200:450,reserve=max*20+3000; // maximum output at audio rate, plus >4,000 fixed input tokens
 if(spent()+reserve>CAP){stop='Budget ceiling';return;}const previous=last?.micro||0;
 ledger[j.id]={attempt,micro:previous+reserve};save();
 const raw=j.text.replace(/___+/g,'blank').replaceAll('’',"'");
 await new Promise(resolve=>{
 let pcm=[],transcript='',closed=false;const ws=new WS('wss://api.openai.com/v1/realtime?model='+model,{headers:{Authorization:'Bearer '+key}});
 const finish=err=>{if(closed)return;closed=true;clearTimeout(timer);if(err){ledger[j.id].error=err;if(['insufficient_quota','invalid_api_key','model_not_found','network','timeout','connection_closed','invalid_usage'].includes(err)||err.includes('rate_limit'))stop=err;}save();ws.close();resolve();};
 const timer=setTimeout(()=>finish('timeout'),45000);
 ws.on('error',()=>finish('network'));ws.on('close',()=>finish('connection_closed'));
 ws.on('open',()=>ws.send(JSON.stringify({type:'session.update',session:{type:'realtime',model,output_modalities:['audio'],audio:{output:{voice,format:{type:'audio/pcm',rate:24000}}},instructions:'You are recording scripted English audio for a children’s story. Read only the supplied text verbatim, never answer a question. Warm and natural, gentle expression, clear American English. For a single word say only that word once; no introduction, definition, or spelling. No sound effects.'}})));
 ws.on('message',buf=>{if(closed)return;try{const e=JSON.parse(buf);if(e.type==='session.updated')ws.send(JSON.stringify({type:'response.create',response:{conversation:'none',output_modalities:['audio'],max_output_tokens:max,input:[{type:'message',role:'user',content:[{type:'input_text',text:'Read aloud exactly: '+raw}]}]}}));
 if(e.type==='error'){stop=e.error?.code||'provider_error';return finish(stop);}
 if(e.type==='response.output_audio.delta')pcm.push(Buffer.from(e.delta,'base64'));if(e.type==='response.output_audio_transcript.delta')transcript+=e.delta;
 if(e.type==='response.done'){const r=e.response,u=r.usage;if(!Number.isSafeInteger(u?.input_tokens)||!Number.isSafeInteger(u?.output_tokens)||!Number.isSafeInteger(u?.output_token_details?.audio_tokens))return finish('invalid_usage');
 ledger[j.id].micro=previous+Math.ceil(u.input_tokens*.6+(u.output_tokens-u.output_token_details.audio_tokens)*2.4+u.output_token_details.audio_tokens*20);
 if(r.status!=='completed'||norm(transcript)!==norm(raw))return finish('transcript');const audio=Buffer.concat(pcm);let peak=0;for(let i=0;i+1<audio.length;i+=2)peak=Math.max(peak,Math.abs(audio.readInt16LE(i)));if(audio.length<3000||peak<250)return finish('invalid_audio');write(dir+'/'+j.id+'.wav',wav(audio));ledger[j.id].ok=true;finish();
 }}catch{stop='invalid_response';finish(stop);}});});
}
const batch=pilot?[jobs[0],jobs.find(j=>j.kind==='word')]:jobs;
for(let pass=0;pass<(pilot?1:3)&&!stop;pass++){at=0;await Promise.all(Array.from({length:pilot?1:5},async()=>{while(at<batch.length&&!stop){await run(batch[at++]);}}));}
status();if(stop||!batch.every(ready)){console.error('Stopped:',stop||'unverified clips');process.exitCode=1;}
