import {creatureReactionProfile} from './creatureReactionAudio.mjs';
const impact=(name,n=3)=>Array.from({length:n},(_,i)=>`impact/${name}_${String(i).padStart(3,'0')}.ogg`);
const cries=name=>[1,2].map(n=>`creatures/${name}_0${n}.ogg`);
export const audioBanks={
 birdCry:['creatures/hawk-call-v2.wav'],batCry:['creatures/bat-call-v2.wav'],
 frogCry:['creatures/frog-croak-v2.wav'],boarCry:['creatures/boar-grunt-v2.wav'],canineCry:['creatures/wolf-call-v2.wav'],foxCry:['creatures/fox-call-v2.wav'],smallCry:cries('hurt'),beastCry:cries('roar'),
 soft:impact('impactSoft_medium'),punch:impact('impactPunch_medium'),heavy:impact('impactPunch_heavy'),
 stone:impact('impactMining'),wood:impact('impactWood_medium'),shell:impact('impactPlate_light'),
 crystal:impact('impactGlass_light'),fall:impact('impactSoft_heavy'),grass:impact('footstep_grass'),
 swipe:['rpg/knifeSlice.ogg','rpg/knifeSlice2.ogg'],cloth:['rpg/cloth1.ogg','rpg/cloth2.ogg','rpg/cloth3.ogg'],
 swishLight:[1,2,3,4].map(n=>`foley/swishes/swish-${n}.wav`),swishHeavy:[5,6,8].map(n=>`foley/swishes/swish-${n}.wav`),
 bladeContact:[1,3,6].map(n=>`blade/blade-${n}.ogg`),metalBlock:[2,4,5].map(n=>`clash/sword_clash.${n}.ogg`),
};
const layer=(bank,gain=1,rate=1,delay=0,reverse=false)=>({bank,gain,rate,delay,reverse});
export const creatureVoices={
 'snow-bat':{body:'cloth',attack:'swipe',rate:1.2},'ice-wolf':{body:'soft',attack:'swipe',rate:.95},
 'ice-crab':{body:'shell',attack:'stone',rate:.9},'snow-puff':{body:'soft',attack:'cloth',rate:1.15},'snow-king':{body:'heavy',attack:'heavy',rate:.7},
 'thunder-hawk':{body:'soft',attack:'swipe',rate:1},'mist-bat':{body:'cloth',attack:'swipe',rate:1.25},
 'scarlet-dragonfly':{body:'cloth',attack:'swipe',rate:1.3},'bamboo-beetle':{body:'shell',attack:'wood',rate:1.12},
 'rockback-lizard':{body:'stone',attack:'heavy',rate:.9},'frosthorn-fawn':{body:'soft',attack:'cloth',rate:1.15},
 'vault-beetle':{body:'shell',attack:'wood',rate:.9},'vault-salamander':{body:'soft',attack:'swipe',rate:.88},
 'vault-pangolin':{body:'shell',attack:'heavy',rate:.8},'vault-colossus':{body:'stone',attack:'heavy',rate:.65},
 moss:{body:'soft',attack:'cloth',rate:1.12},runner:{body:'soft',attack:'swipe',rate:1.18},stone:{body:'stone',attack:'heavy',rate:.8},
 'reed-toad':{body:'soft',attack:'crystal',rate:.88},'quartz-crab':{body:'shell',attack:'stone',rate:1.22},
 'bramble-boar':{body:'punch',attack:'cloth',rate:.76},'lantern-moth':{body:'cloth',attack:'crystal',rate:1.36},
 'mountain-warden':{body:'stone',attack:'heavy',rate:.64},'mirage-fox':{body:'soft',attack:'crystal',rate:1.06},
 'thorn-knight':{body:'wood',attack:'swipe',rate:.9},'ruin-tortoise':{body:'shell',attack:'heavy',rate:.57},
 'stormhorn-guardian':{body:'heavy',attack:'crystal',rate:.68},
 default:{body:'soft',attack:'cloth',rate:1},
};
export function cueLayers(name){
 if(name.startsWith('weapon:')){
  const[,style,event]=name.split(':'),heavy=style==='earth',crystal=['ice','pearl','star','prism'].includes(style),air=['wind','ribbon','ink'].includes(style),musical=style==='sound';
  if(event==='release')return heavy?[layer('swishHeavy',.68,.88)]:style==='blade'?[layer('swishLight',.68,1.03)]:air?[layer('swishLight',.42,1.15)]:[layer('swishLight',.25,.95),layer('crystal',musical?.2:.12,crystal?1.2:1,.025)];
  if(event==='hit')return heavy?[layer('heavy',.56,.9),layer('wood',.2,.85,.015)]:style==='blade'?[layer('soft',.5),layer('bladeContact',.22,1.04)]:[layer('soft',.42,air?1.08:1)];
  return null;
 }
 if(name.startsWith('creature:')){
  const[,kind,event]=name.split(':'),p=creatureVoices[kind]||creatureVoices.default;
  if(event==='hurt'){const voice=creatureReactionProfile(kind);return voice.foley?[layer(voice.bank,.83,voice.rate)]:[{...layer(voice.bank,.88,voice.rate),stable:!!voice.recorded},layer(p.body,.17,p.rate,.015)];}
  if(event==='attack')return [layer(p.attack,.72,p.rate),layer(p.body,.25,p.rate,.06)];
  if(event==='death'){const voice=creatureReactionProfile(kind);return[{...layer(voice.bank,.8,voice.recorded?1:voice.rate*.86),stable:!!voice.recorded},layer('fall',.24,p.rate,.06)];}
  return null;
 }
 return ({swing:[layer('swishLight',.68)],hit:[layer('soft',.5),layer('bladeContact',.18)],hurt:[layer('soft',.7,.86)],gather:[layer('wood',.5)],step:[layer('grass',.22)],
  magic:[layer('cloth',.45,.9),layer('crystal',.25,.9,.03,true)],ice:[layer('crystal',.4,1.1,0,true),layer('cloth',.3)],
  iceHit:[layer('soft',.35),layer('crystal',.22,1.2)],shield:[layer('metalBlock',.32),layer('shell',.16,.9)]})[name]||null;
}
export function spatialSound(hero,source){const dx=source.x-hero.x,dy=source.y-hero.y,distance=Math.hypot(dx,dy);return{gain:Math.max(0,1-distance/12)**1.5,pan:Math.max(-.8,Math.min(.8,(dx-dy)/9))};}
export function createSamplePlayer(ctx,fetcher,destination,{now=Date.now,setTimer=setTimeout,clearTimer=clearTimeout}={}){
 const buffers=new Map(),loading=new Map(),counts=new Map(),waiting=new Map(),jobs=[];let active=0,loadingCount=0,backgroundCount=0;
 const reactionBanks=['foxCry','frogCry','stone','beastCry','smallCry','batCry','birdCry','boarCry','canineCry','shell','cloth','wood','soft','crystal'];
 // Background warm-up uses only two lanes. A third lane remains available
 // for a current hit, instead of decoding every bank on the first gesture.
 function pump(){
  while(loadingCount<3){
   let index=jobs.findIndex(job=>job.urgent);if(index<0&&backgroundCount<2)index=jobs.findIndex(job=>!job.urgent);if(index<0)return;
   const job=jobs.splice(index,1)[0];job.started=true;loadingCount++;if(!job.urgent)backgroundCount++;
   void (async()=>{try{
    const response=await fetcher('/assets/room/cloudhaven-audio/'+job.file);if(!response.ok)throw Error('Audio missing: '+job.file);
    const buffer=await ctx.decodeAudioData(await response.arrayBuffer());let peak=0;
    for(let c=0;c<buffer.numberOfChannels;c++)for(const x of buffer.getChannelData(c))peak=Math.max(peak,Math.abs(x));
    for(let c=0;c<buffer.numberOfChannels;c++){const data=buffer.getChannelData(c);if(job.reverse)data.reverse();const trim=Math.min(128,data.length/2);for(let i=0;i<data.length;i++)data[i]*=(peak>.001?.48/peak:1)*Math.min(1,i/trim,(data.length-1-i)/trim);}
    buffers.set(job.key,buffer);job.resolve(buffer);
   }catch(error){job.reject(error);}finally{loading.delete(job.key);loadingCount--;if(!job.urgent)backgroundCount--;pump();}})();
  }
 }
 function load(file,reverse=false,urgent=true){
  const key=file+(reverse?':reverse':'');if(buffers.has(key))return Promise.resolve(buffers.get(key));
  const existing=loading.get(key);if(existing){if(urgent&&!existing.started){existing.urgent=true;pump();}return existing.promise;}
  const job={key,file,reverse,urgent,started:false};job.promise=new Promise((resolve,reject)=>{job.resolve=resolve;job.reject=reject;});loading.set(key,job);jobs.push(job);pump();return job.promise;
 }
 const preloadReactions=()=>Promise.allSettled(reactionBanks.map(bank=>load(audioBanks[bank][0],false,false)));
 const preload=()=>Promise.allSettled([preloadReactions(),...Object.values(audioBanks).flatMap(files=>files.map(file=>load(file,false,false))),...audioBanks.crystal.map(file=>load(file,true,false))]);
 function plan(name){const layers=cueLayers(name);return layers?.map(l=>{const counter=counts.get(l.bank)||0,file=audioBanks[l.bank][counter%audioBanks[l.bank].length];return{...l,counter,file,key:file+(l.reverse?':reverse':'')};});}
 function start(layers,volume,options){
  let started=0;for(const l of layers){if(active>=(options.priority?16:10))break;const buffer=buffers.get(l.key);if(!buffer)continue;
   const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner?.();let ended=false;
   source.buffer=buffer;source.playbackRate.value=l.stable?l.rate:l.rate*(1+((l.counter%3)-1)*.025);gain.gain.value=volume*l.gain*(options.gain??1)*.8;
   source.connect(gain);if(pan){pan.pan.value=options.pan||0;gain.connect(pan);pan.connect(destination);}else gain.connect(destination);
   active++;source.onended=()=>{if(ended)return;ended=true;active--;source.disconnect();gain.disconnect();pan?.disconnect();};
   try{source.start(ctx.currentTime+l.delay);counts.set(l.bank,(counts.get(l.bank)||0)+1);started++;}catch{source.onended();}
  }return started>0;
 }
 function play(name,volume,options={}){
  const layers=plan(name);if(!layers)return false;if(active>=10||options.gain===0||volume<=0)return true;
  let ready=true;for(const l of layers)if(!buffers.has(l.key)){ready=false;void load(l.file,l.reverse).catch(()=>{});}
  // Ordinary weapon/foley callers may retain their existing quiet fallback.
  return ready?start(layers,volume,options):false;
 }
 function finish(request){if(waiting.get(request.name)!==request)return false;waiting.delete(request.name);clearTimer(request.timer);return true;}
 function defer(name,volume,options={}){
  const layers=plan(name),allowed=()=>volume>0&&options.gain!==0&&(!ctx.state||ctx.state==='running')&&options.canPlay?.()!==false;
  if(!layers||!allowed()||active>=16)return false;if(waiting.has(name))return true;if(waiting.size>=12)return false;
  const request={name,expires:now()+Math.max(0,Math.min(220,options.ttl??220)),timer:null};waiting.set(name,request);
  const fallback=()=>{if(finish(request)&&allowed())options.onFallback?.();};
  request.timer=setTimer(fallback,Math.max(0,request.expires-now()));
  const playReady=()=>{if(waiting.get(name)!==request)return;if(now()>=request.expires||!allowed()){fallback();return;}
   finish(request);if(start(layers,volume,{...options,priority:true}))options.onPlayed?.();else if(allowed())options.onFallback?.();};
  // Play the species call on time even if an optional impact layer can't decode.
  for(const l of layers.slice(1))if(!buffers.has(l.key))void load(l.file,l.reverse).catch(()=>{});
  const voice=layers[0];if(buffers.has(voice.key))playReady();
  else void load(voice.file,voice.reverse).then(playReady,fallback);
  return true;
 }
 const cancelPending=()=>{for(const request of waiting.values())clearTimer(request.timer);waiting.clear();};
 return{preloadReactions,preload,play,defer,cancelPending,status:()=>({loaded:buffers.size,active,pending:waiting.size,loading:loadingCount,queued:jobs.length})};
}
// Read actual animation/health edges, so misses, tower kills, raids and indoor
// battles are audible too. Never change simulation or save fields for audio.
export function createCreatureAudio(play){const previous=new Map();function update(s){
 const live=new Set();for(const o of s.objects){if(o.type!=='slime')continue;live.add(o.id);const last=previous.get(o.id),options=spatialSound(s.hero,o);
  if(last){const reaction={...options,gain:options.gain===0?0:Math.max(.48,options.gain)};
   if(last.hp>0&&o.hp<=0)play(`creature:${o.kind||'default'}:death`,reaction);
   else if(o.hp>0&&o.hp<last.hp)play(`creature:${o.kind||'default'}:hurt`,reaction);
   if(o.hp>0&&(o.leap||0)>last.leap+.05)play(`creature:${o.kind||'default'}:attack`,options);}
  previous.set(o.id,{hp:o.hp,leap:o.leap||0});}
 for(const id of previous.keys())if(!live.has(id))previous.delete(id);
 }update.reset=()=>previous.clear();return update;}
