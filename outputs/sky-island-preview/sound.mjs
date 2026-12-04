import {createSamplePlayer,cueLayers} from './rig/audioLibrary.mjs';
import {renderInstrumentCue,instrumentVoice} from './rig/instrumentAudio.mjs';
import {renderCreatureReaction} from './rig/creatureReactionAudio.mjs';
// Quiet, damped foley and crystal layers, rendered locally without recordings.
export const soundCues={swing:{duration:.24,noise:.12,tone:0,cutoff:1100},magic:{duration:.42,noise:.055,tone:520,cutoff:1600},ice:{duration:.46,noise:.08,tone:760,cutoff:2100},iceHit:{duration:.32,noise:.13,tone:1050,cutoff:2600},hit:{duration:.17,noise:.14,tone:110,cutoff:720},gather:{duration:.21,noise:.09,tone:230,cutoff:950},step:{duration:.09,noise:.065,tone:0,cutoff:450},hurt:{duration:.22,noise:.07,tone:145,cutoff:620}};
export function renderCue(name,sampleRate=44100){
 if(name==='craftDone'){
  const pcm=new Float32Array(Math.ceil(.28*sampleRate));
  for(let i=0;i<pcm.length;i++){const t=i/sampleRate;for(const [start,hz] of craftNotes){const u=t-start;if(u>=0)pcm[i]+=.16*Math.sin(2*Math.PI*hz*u)*Math.min(1,u/.005)*Math.exp(-28*u)*Math.min(1,(.28-t)/.015);}}
  return pcm;
 }
 const cue=soundCues[name];if(!cue)throw new Error('Unknown sound');
 const samples=new Float32Array(Math.ceil(cue.duration*sampleRate));let seed=9817,low=0;
 const smoothing=1-Math.exp(-2*Math.PI*cue.cutoff/sampleRate);
 for(let i=0;i<samples.length;i++){
  const t=i/sampleRate,u=t/cue.duration;seed=(Math.imul(seed,1664525)+1013904223)>>>0;low+=smoothing*((seed/4294967296*2-1)-low);
  const attack=Math.min(1,t/.018),release=(1-u)**2,air=Math.sin(Math.PI*u)*release;
  let value=low*cue.noise*air;
  if(name==='hit'||name==='hurt'){
   // Short cloth/leather contact, not a pitched bell. A fast low thump
   // supports the noisy transient; injury has a deeper, longer body.
   const injury=name==='hurt',onset=Math.min(1,t/.003),decay=Math.exp(-t*(injury?22:36));
   const phase=2*Math.PI*((injury?105:175)*t+(injury?45:75)*.012*(1-Math.exp(-t/.012)));
   const body=Math.sin(phase)*Math.exp(-t*(injury?32:48));
   value=(low*(injury?.48:.65)*decay+body*.10)*onset*(1-u)**2;
   samples[i]=i===0?0:value;
  }else{
   if(cue.tone){const bell=Math.sin(2*Math.PI*cue.tone*t)*Math.exp(-t*15)+.28*Math.sin(2*Math.PI*cue.tone*1.498*t)*Math.exp(-t*23);value+=bell*.025*attack*release;}
   samples[i]=i===0?0:value*attack;
  }
 }
 // Filtered air was almost inaudible even at full volume. Give action cues
 // a consistent headroom-safe peak, without making footsteps louder.
 if(name!=='step'){let peak=0;for(const value of samples)peak=Math.max(peak,Math.abs(value));if(peak>0){const gain=.16/peak;for(let i=0;i<samples.length;i++)samples[i]*=gain;}}
 return samples;
}
const craftNotes=[[0,660],[.085,880]];
soundCues.craftDone={duration:.28,noise:0,tone:660,cutoff:0};
export function createSound(win=window,doc=document){let audio=null,enabled=true,button=null;const recent=new Map(),buffers=new Map(),played=new Map();
 let volume=.65,samples=null;try{const prefs=JSON.parse(win.localStorage?.getItem('cloudhaven.audio.v1')||'{}');if(typeof prefs.enabled==='boolean')enabled=prefs.enabled;if(Number.isFinite(prefs.volume)&&prefs.volume>=0&&prefs.volume<=1)volume=prefs.volume;}catch{}
 const save=()=>{try{win.localStorage?.setItem('cloudhaven.audio.v1',JSON.stringify({enabled,volume}));}catch{}};
 const label=()=>{if(button){button.textContent=enabled?'Sound: on':'Sound: off';button.setAttribute('aria-pressed',String(enabled));}};
 let output=null,media=null,mediaBus=null,mediaPending=false,reactionFallbacks=0;const pending=new Map();
 const cancelQueued=()=>{pending.clear();samples?.cancelPending();};
 function prepare(){
  if(audio||!enabled||doc.hidden)return;
  const Audio=win.AudioContext||win.webkitAudioContext;if(!Audio)return;
  try{audio=new Audio({sampleRate:48000});}catch{try{audio=new Audio();}catch{return;}}
  output=audio.createGain();output.connect(audio.destination);
  // Keep optional sample-bank failures out of island entry; synthesized cues still work.
  try{if(win.fetch&&audio.decodeAudioData){const bus=audio.createDynamicsCompressor();bus.threshold.value=-14;bus.knee.value=12;bus.ratio.value=4;bus.attack.value=.003;bus.release.value=.2;bus.connect(output);samples=createSamplePlayer(audio,win.fetch.bind(win),bus);}}catch{}
 }
 let primed=false;
 async function unlock(gesture=false){if(!enabled||doc.hidden)return;prepare();if(!audio)return;try{
  // Touch start does not always grant playback. Retry resume synchronously on
  // touch end, even when an earlier resume promise is still outstanding.
  const resume=audio.state!=='running'?audio.resume():null;
  if(gesture&&volume>0&&/iPhone|iPad|iPod|Macintosh/.test(win.navigator?.userAgent||'')&&win.navigator?.maxTouchPoints>0&&audio.createMediaStreamDestination){
   // Use Safari's inline media output for effects as well as music. Keep the
   // direct path until the media element actually starts, never mix both.
   if(!media){mediaBus=audio.createMediaStreamDestination();media=doc.createElement('audio');media.playsInline=true;media.setAttribute('playsinline','');media.srcObject=mediaBus.stream;output.connect(mediaBus);}
   if(media.paused&&!mediaPending){mediaPending=true;void Promise.resolve(media.play()).then(()=>{if(!media.paused&&enabled){try{output.disconnect(audio.destination);}catch{}}}).catch(()=>{}).finally(()=>{mediaPending=false;});}
  }if(!primed){primed=true;try{if(volume>0&&win.navigator?.audioSession)win.navigator.audioSession.type="playback";}catch{}void samples?.preload();}if(resume)await resume;}catch{label();}}
 let warming=false;
 function warm(){if(warming||!samples||!enabled||doc.hidden)return;warming=true;
  const start=()=>{warming=false;if(enabled&&!doc.hidden){warming=true;void samples.preloadReactions();}};
  if(win.requestIdleCallback)win.requestIdleCallback(start,{timeout:1200});else setTimeout(start,200);
 }
 function fallbackReaction(name,kind,event,options){
  if(!enabled||volume<=0||doc.hidden||audio.state!=='running'||options.gain===0||reactionFallbacks>=6)return;
  try{
   let buffer=buffers.get(name);if(!buffer){const pcm=renderCreatureReaction(kind,event,audio.sampleRate);buffer=audio.createBuffer(1,pcm.length,audio.sampleRate);buffer.copyToChannel(pcm,0);buffers.set(name,buffer);}
   const source=audio.createBufferSource(),gain=audio.createGain();
   source.buffer=buffer;gain.gain.value=volume*(options.gain??1)*.78;source.connect(gain);gain.connect(output);
   reactionFallbacks++;source.onended=()=>{reactionFallbacks--;source.disconnect();gain.disconnect();};
   try{source.start();}catch{source.onended();return;}
   played.set(name,(played.get(name)||0)+1);
  }catch{/* A browser without an available audio output must not block combat. */}
 }
 function play(name,options={},expiresAt){if(!primed||!enabled||volume<=0||doc.hidden||!audio||(!soundCues[name]&&!cueLayers(name)))return;
  const original=name,parts=name.split(':'),instrument=parts[0]==='weapon'&&parts[1]==='sound'&&parts[2]==='release'&&instrumentVoice(parts[3]||''),reaction=parts[0]==='creature'&&['hurt','death'].includes(parts[2]),deadline=reaction?(expiresAt??Date.now()+400):0;
  if(reaction&&Date.now()>=deadline)return;
  if(audio.state!=='running'){if(name==='step'||pending.has(name)||pending.size>=12)return;const token={};pending.set(name,token);void unlock().then(()=>{if(pending.get(name)!==token)return;pending.delete(name);if(audio.state==='running')play(name,options,deadline);});return;}
  const now=audio.currentTime;if(now-(recent.get(name)??-10)<(name==='step'?.34:.1))return;recent.set(name,now);
  // The first layer is the creature, not the weapon impact. A missing/slow
  // recording gets one species-specific local fallback, never a late replay.
  if(reaction){
   const onFallback=()=>fallbackReaction(original,parts[1],parts[2],options);
   if(!samples?.defer(original,volume,{...options,ttl:deadline-Date.now(),canPlay:()=>enabled&&volume>0&&!doc.hidden&&audio.state==='running',onFallback,onPlayed:()=>played.set(original,(played.get(original)||0)+1)}))onFallback();
   return;
  }
  if(!instrument&&samples&&samples.play(name,volume,options)){played.set(original,(played.get(original)||0)+1);return;}
  if(name.startsWith('weapon:')){const[,style,event]=name.split(':');name=event==='hit'?'hit':style==='blade'||style==='earth'?'swing':style==='ice'?'ice':'magic';}
  if(!instrument&&!soundCues[name])return;
  const key=instrument?original:name;let buffer=buffers.get(key);if(!buffer){const pcm=instrument?renderInstrumentCue(original,audio.sampleRate):renderCue(name,audio.sampleRate);buffer=audio.createBuffer(1,pcm.length,audio.sampleRate);buffer.copyToChannel(pcm,0);buffers.set(key,buffer);}
  const source=audio.createBufferSource(),gain=audio.createGain();source.buffer=buffer;gain.gain.value=volume*(options.gain??1)*(name==='step'?.32:name==='hurt'?.95:.65);source.connect(gain);gain.connect(output);source.onended=()=>{source.disconnect();gain.disconnect();};source.start();played.set(original,(played.get(original)||0)+1);
 }
 return{unlock,play,warm,status:()=>({...samples?.status(),played:Object.fromEntries(played)}),mount(){prepare();warm();button=doc.createElement('button');button.id='sound-toggle';label();button.onclick=async()=>{enabled=!enabled;label();save();if(enabled){prepare();warm();await unlock();play('gather');}else{cancelQueued();if(audio)await audio.suspend().catch(()=>{});}};const slider=doc.createElement('input');slider.type='range';slider.min='0';slider.max='100';slider.step='5';slider.value=String(Math.round(volume*100));slider.setAttribute('aria-label','Sound volume');slider.title='Sound volume';slider.style.width='72px';slider.oninput=()=>{volume=Number(slider.value)/100;cancelQueued();save();};doc.querySelector('header').append(button,slider);doc.addEventListener('pointerdown',unlock,{passive:true,capture:true});doc.addEventListener('keydown',unlock,{capture:true});doc.addEventListener('visibilitychange',()=>{if(doc.hidden)cancelQueued();else{prepare();warm();}},{capture:true});win.addEventListener?.('pagehide',cancelQueued);}};
}
