// Local CC0 scene recordings and an original battle score.
import {isHintNarrationActive} from './hintNarration.mjs';
import {isFixedSpeechActive} from './fixedHintSpeech.mjs';
export const musicSceneGain={day:1,night:1,cave:.85,snow:.55,battle:.78};
export const musicTracks={day:'/assets/room/cloudhaven-audio/music/town-village-v2.mp3',night:'/assets/room/cloudhaven-audio/music/harp-night-v2.mp3',cave:'/assets/room/cloudhaven-audio/music/glow-cave-v2.mp3',snow:'/assets/room/cloudhaven-audio/music/snow-garden-v2.mp3',battle:'/assets/room/cloudhaven-audio/music/cloudrunner-battle-v1.wav'};
export function sceneMusicPhase({snow=false,indoor=false,cave=false,phase='day'}={}){
 return cave||snow&&indoor?'cave':snow?'snow':phase;
}
export function createCombatMusic(now=()=>performance.now()){
 let scene=null,until=0;
 return (nextScene,background,engaged)=>{
  const time=now();
  if(scene!==nextScene){scene=nextScene;until=0;}
  if(engaged)until=time+5500;
  return time<until?'battle':background;
 };
}
export function mountMusic(win=window,doc=document,getPhase=()=> 'day',voiceActive=()=>isHintNarrationActive()||isFixedSpeechActive()){
 let enabled=true,volume=.22,armed=false,disposed=false,hasGesture=false,current=null,fading=null,away=doc.hasFocus?!doc.hasFocus():false;
 try{const p=JSON.parse(win.localStorage.getItem('cloudhaven.music.v1')||'{}');if(typeof p.enabled==='boolean')enabled=p.enabled;if(Number.isFinite(p.volume))volume=Math.max(0,Math.min(.6,p.volume));}catch{}
 const button=doc.createElement('button'),slider=doc.createElement('input');slider.type='range';slider.min='0';slider.max='60';slider.value=String(volume*100);slider.style.width='65px';slider.setAttribute('aria-label','Music volume');
 const players=Object.fromEntries(Object.entries(musicTracks).map(([key,url])=>{const audio=new win.Audio(url);audio.loop=true;audio.preload='none';audio.volume=0;audio.playbackRate=1;audio.preservesPitch=true;return[key,audio];}));
 button.id='island-music-toggle';
 const states=Object.fromEntries(Object.keys(players).map(key=>[key,{version:0,started:false,pending:false,request:null}]));
 const scene=()=>{const phase=getPhase();return Object.hasOwn(musicTracks,phase)?phase:phase==='dusk'?'night':'day';};
 if(enabled&&!doc.hidden)players[scene()].preload='metadata';
 const foreground=()=>!away&&!doc.hidden&&!disposed&&doc.documentElement?.dataset?.parentSessionPaused!=='true';
 const allowed=key=>armed&&enabled&&foreground()&&(key===current||key===fading?.key);
 const label=()=>{button.textContent=enabled?(armed?'Music: on':'Music: tap to start'):'Music: off';button.setAttribute('aria-pressed',String(enabled));};
 const save=()=>{try{win.localStorage.setItem('cloudhaven.music.v1',JSON.stringify({enabled,volume}));}catch{}};
 function pauseTrack(key){const state=states[key];state.version++;state.started=false;state.pending=false;state.request=null;players[key].pause();players[key].volume=0;}
 function stop(){armed=false;current=null;fading=null;for(const key of Object.keys(players))pauseTrack(key);button.dataset.musicVolume='0.0000';label();}
 function requestTrack(key){
  const state=states[key];if(state.started||state.pending)return state.request;
  const version=++state.version;state.pending=true;players[key].volume=fading?0:volume*musicSceneGain[key]*(voiceActive()?.12:1);
  let playing;try{playing=Promise.resolve(players[key].play());}catch(error){playing=Promise.reject(error);}
  state.request=playing.then(()=>{
   if(version!==state.version||!allowed(key)||current!==key){if(!allowed(key))players[key].pause();return;}
   state.pending=false;state.started=true;label();
  },()=>{if(version!==state.version)return;state.pending=false;if(current===key)stop();else if(!allowed(key))pauseTrack(key);});
  return state.request;
 }
 function chooseScene(next){
  if(next===current){void requestTrack(next);return;}
  // Only a genuinely playing old track may fade. A late play() promise is not
  // permission to restart a previous scene after the child has already left it.
  const previous=current&&states[current].started&&players[current].volume>.001?current:fading?.key&&states[fading.key].started?fading.key:null;
  current=next;fading=previous&&previous!==next?{key:previous,from:players[previous].volume,left:12}:null;
  for(const key of Object.keys(players))if(key!==current&&key!==fading?.key)pauseTrack(key);
  void requestTrack(current);
 }
 function start(){if(!enabled||!foreground())return;armed=true;chooseScene(scene());label();return states[current]?.request;}
 const timer=win.setInterval(()=>{
  const next=scene(),ducked=!!voiceActive();button.dataset.musicScene=next;button.dataset.musicTrack=musicTracks[next];button.dataset.musicDucked=String(ducked);
  if(!armed||!foreground()||!enabled)return;chooseScene(next);
  const audio=players[current],target=volume*musicSceneGain[current]*(ducked?.12:1);
  if(states[current].started)audio.volume=Math.max(0,Math.min(1,ducked&&audio.volume>target?target:audio.volume+(target-audio.volume)*.18));
  if(fading){const old=players[fading.key];fading.left--;const ceiling=ducked?volume*musicSceneGain[fading.key]*.12:1;old.volume=Math.max(0,Math.min(old.volume,fading.from*fading.left/12,ceiling));if(fading.left<=0||old.volume<=.001){pauseTrack(fading.key);fading=null;}}
  button.dataset.musicVolume=audio.volume.toFixed(4);
 },100);
 button.onclick=()=>{hasGesture=true;if(enabled&&!armed){void start();return;}enabled=!enabled;save();label();if(enabled)void start();else stop();};
 slider.oninput=()=>{volume=Number(slider.value)/100;save();};
 // The music button handles its own gesture. Auto-starting on pointerdown
 // would change its state before click and accidentally toggle it off again.
 const gesture=event=>{if(event?.target===button||event?.isTrusted===false)return;hasGesture=true;if(enabled&&!armed)void start();};for(const type of ['keydown','pointerdown','pointerup','click'])win.addEventListener(type,gesture,{capture:true,passive:true});
 if(win.navigator?.userActivation?.isActive)gesture();
 // pause() preserves currentTime. Never rewind, change the saved preference,
 // or resume a late play() promise after the window loses focus.
 const blur=()=>{away=true;stop();};
 const resume=()=>{if(foreground()&&hasGesture)void start();else if(!foreground())stop();};
 const focus=()=>{away=false;resume();};
 const visibility=()=>{if(doc.hidden)blur();else{away=doc.hasFocus?!doc.hasFocus():false;resume();}};
 const pagehide=event=>{blur();if(!event.persisted)destroy();};
 function destroy(){disposed=true;win.clearInterval(timer);stop();for(const type of ['keydown','pointerdown','pointerup','click'])win.removeEventListener(type,gesture,{capture:true});win.removeEventListener('blur',blur);win.removeEventListener('focus',focus);win.removeEventListener('pagehide',pagehide);win.removeEventListener('pageshow',focus);doc.removeEventListener('visibilitychange',visibility);doc.removeEventListener('parent-session-state',resume);}
 win.addEventListener('blur',blur);win.addEventListener('focus',focus);win.addEventListener('pagehide',pagehide);win.addEventListener('pageshow',focus);doc.addEventListener('visibilitychange',visibility);doc.addEventListener('parent-session-state',resume);
 label();doc.querySelector('header').append(button,slider);return{players,destroy};
}
