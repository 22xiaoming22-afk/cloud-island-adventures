// Local prerecorded narration. This module never accesses a microphone or API.
type Clip={url:string;text:string;seconds:number};
let clips:Clip[]=[];
const banks=new Map<string,Clip[]>();
const loading=new Map<string,Promise<void>>();
// Actual playback stays active between clips; concurrent sequences release independently.
const activeSequences=new Set<symbol>();
export function isFixedSpeechActive(){return activeSequences.size>0;}
export const normalizeSpeech=(text:string)=>text.toLowerCase().replace(/[^a-z0-9 ]/g,'').replace(/\s+/g,' ').trim();
export function loadFixedSpeech(source:string){
 if(!source.startsWith('/assets/')||source.includes('..'))return Promise.resolve();
 const prefix=source.slice(0,source.lastIndexOf('/')+1);
 const cached=banks.get(source);if(cached){clips=cached;return Promise.resolve();}
 const pending=loading.get(source);if(pending)return pending;
 const request=fetch(source,{signal:AbortSignal.timeout(5000)}).then(r=>{if(!r.ok)throw Error('Recording bank unavailable');return r.json();}).then(data=>{
  const bank=Object.values(data?.entries||{}).filter((v):v is Clip=>!!v&&typeof v==='object'&&'url'in v&&typeof v.url==='string'&&v.url.startsWith(prefix)&&!v.url.includes('..')&&'text'in v&&typeof v.text==='string'&&'seconds'in v&&typeof v.seconds==='number'&&Number.isFinite(v.seconds)&&v.seconds>0).sort((a,b)=>normalizeSpeech(b.text).length-normalizeSpeech(a.text).length);
  banks.set(source,bank);clips=bank;
 }).catch(()=>{clips=[];}).finally(()=>{loading.delete(source);});
 loading.set(source,request);return request;
}
export function matchFixedSpeech(words:string,bank:Clip[]=clips):Clip[]|null{
 let text=normalizeSpeech(words);const selected:Clip[]=[];
 while(text){const clip=bank.find(c=>{const key=normalizeSpeech(c.text);return key&&(text===key||text.startsWith(key+' '));});if(!clip)return null;selected.push(clip);text=text.slice(normalizeSpeech(clip.text).length).trim();if(selected.length>24)return null;}
 return selected.length?selected:null;
}
export function playFixedSpeech(words:string,complete:()=>void,failed:()=>void,volume=1,source?:string,started?:()=>void):(()=>void)|null{
 const sequence=matchFixedSpeech(words,source?banks.get(source)||[]:clips);if(!sequence)return null;
 const activity=Symbol();
 let cancelled=false,index=0,timer:ReturnType<typeof setTimeout>|null=null;
 const audio=document.createElement('audio');audio.volume=Math.max(0,Math.min(1,volume));audio.preload='auto';
 const clear=()=>{if(timer!==null)clearTimeout(timer);timer=null;};
 let announced=false;audio.onplaying=()=>{if(!cancelled&&!announced){announced=true;activeSequences.add(activity);started?.();}};
 const stop=()=>{if(cancelled)return;cancelled=true;activeSequences.delete(activity);clear();audio.onended=null;audio.onerror=null;audio.onplaying=null;audio.pause();audio.removeAttribute('src');};
 const error=()=>{if(cancelled)return;stop();failed();};
 const next=()=>{clear();if(cancelled)return;const clip=sequence[index++];if(!clip){stop();complete();return;}try{audio.src=clip.url;if(cancelled)return;timer=setTimeout(error,Math.max(8000,clip.seconds*1000+5000));void Promise.resolve(audio.play()).catch(error);}catch{error();}};
 audio.onended=next;audio.onerror=error;next();return stop;
}
