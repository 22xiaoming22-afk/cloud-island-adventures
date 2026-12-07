import {loadFixedSpeech,matchFixedSpeech,playFixedSpeech} from './fixedHintSpeech.mjs';
export const HINT_VOICE_MANIFEST='/assets/cultivation/speech-mini-v1/manifest.json';
let ready,stop=null,generation=0,listener=null,narrating=false;
export const isHintNarrationActive=()=>narrating;
export function prepareHintNarration(){return ready||=loadFixedSpeech(HINT_VOICE_MANIFEST);}
export function hasHintNarration(text){return !!matchFixedSpeech(text);}
export function stopHintNarration(){generation++;narrating=false;stop?.();stop=null;listener?.('ready');listener=null;}
export function playSnowGuideChinese(onState){
 stopHintNarration();const token=generation,clip=new Audio('/assets/cultivation/first-steps-v1/snow-zh.mp3');
 const end=state=>{if(token===generation){stopHintNarration();onState(state);}};
 stop=()=>clip.pause();listener=onState;narrating=true;clip.onended=()=>end('ready');
 onState('playing');void clip.play().catch(()=>end('error'));
}
export async function playHintNarration(text,onState=()=>{}){
 stopHintNarration();const token=generation;listener=onState;onState('loading');await prepareHintNarration();
 if(token!==generation)return;
 narrating=true;
 stop=playFixedSpeech(text,()=>{if(token===generation){narrating=false;stop=null;onState('ready');}},()=>{if(token===generation){narrating=false;stop=null;onState('error');}},.8,HINT_VOICE_MANIFEST);
 if(!stop){narrating=false;onState('missing');return false;}onState('playing');return true;
}
// Never let a clicked hint keep talking after the child leaves the game.
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(document.hidden)stopHintNarration();});
