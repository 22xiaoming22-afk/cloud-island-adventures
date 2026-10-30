// Original short instrument articulations, rendered offline in the audio graph.
// These are not shifted glass impacts: breath, drum membrane and metal partials
// each have their own onset and decay. No recordings or remote audio required.
export function instrumentVoice(id){if(/flute/.test(id))return 'flute';if(/drum|tambourine/.test(id))return 'drum';if(/bell/.test(id))return 'bell';if(/rattle|maraca|rain-stick/.test(id))return 'shaker';return null;}
export function renderInstrumentCue(name,sampleRate=44100){
 const[,style,event,id='']=name.split(':');if(style!=='sound')return null;
 const voice=instrumentVoice(id);if(!voice)return null;
 const hit=event==='hit',duration=hit?.23:voice==='flute'?.48:voice==='bell'?.62:voice==='drum'?.25:.32;
 const pcm=new Float32Array(Math.ceil(duration*sampleRate));let seed=7813,low=0,previous=0;
 for(let i=0;i<pcm.length;i++){
  const t=i/sampleRate,u=t/duration;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/4294967296*2-1;low+=.14*(noise-low);
  const fade=Math.min(1,(duration-t)/.06),attack=Math.min(1,t/(voice==='flute'?.035:.003));let value=0;
  if(hit)value=(Math.sin(2*Math.PI*150*t)*.13+low*.20)*Math.exp(-t*24);
  else if(voice==='flute'){const f=587.33,phase=2*Math.PI*f*t+.018*Math.sin(2*Math.PI*5*t);value=(Math.sin(phase)*.16+Math.sin(phase*2)*.025+Math.sin(phase*3)*.008+low*.03)*Math.sin(Math.PI*u)**.65;}
  else if(voice==='drum'){const phase=2*Math.PI*(126*t+52*.017*(1-Math.exp(-t/.017)));value=Math.sin(phase)*.27*Math.exp(-t*19)+low*.18*Math.exp(-t*65);if(/tambourine/.test(id))value+=(noise-previous)*.035*Math.exp(-t*24);}
  else if(voice==='bell'){for(const [ratio,amp,decay]of [[1,.14,7],[2.76,.048,13],[5.4,.015,25]])value+=Math.sin(2*Math.PI*784*ratio*t)*amp*Math.exp(-t*decay);}
  else{const shake=Math.exp(-(((t-.055)/.022)**2))+.7*Math.exp(-(((t-.16)/.03)**2));value=(noise-low)*shake*.10;}
  previous=noise;pcm[i]=i===0?0:value*attack*fade;
 }
 return pcm;
}
