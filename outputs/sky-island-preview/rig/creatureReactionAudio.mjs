// Ordinary animal calls are used as game reactions, not recordings of injury.
// Do not transpose recordings into another species or give silent shells a roar.
export function creatureReactionProfile(kind){
 if(/owl|ray/.test(kind))return{voice:'wing',bank:'cloth',rate:1,foley:true};
 if(/hawk|bird|crane/.test(kind))return{voice:'bird',bank:'birdCry',rate:1,recorded:true};
 if(/bat/.test(kind))return{voice:'bat',bank:'batCry',rate:1,recorded:true};
 if(/crab|tortoise|pangolin|beetle/.test(kind))return{voice:'shell',bank:'shell',rate:1,foley:true};
 if(/moth|dragonfly/.test(kind))return{voice:'insect',bank:'cloth',rate:1,foley:true};
 if(/toad|frog/.test(kind))return{voice:'frog',bank:'frogCry',rate:1,recorded:true};
 if(/boar/.test(kind))return{voice:'boar',bank:'boarCry',rate:1,recorded:true};
 if(/wolf/.test(kind))return{voice:'canine',bank:'canineCry',rate:1,recorded:true};
 if(/fox|runner/.test(kind))return{voice:'fox',bank:'foxCry',rate:1,recorded:true};
 if(/snow-king|ice-guard/.test(kind))return{voice:'beast',bank:'beastCry',rate:.72};
 if(/fawn/.test(kind))return{voice:'fawn',bank:'soft',rate:1,foley:true};
 if(/stone|rock|quartz|colossus|warden/.test(kind))return{voice:'stone',bank:'stone',rate:1,foley:true};
 if(/lizard|salamander/.test(kind))return{voice:'reptile',bank:'soft',rate:1,foley:true};
 if(/knight/.test(kind))return{voice:'wood',bank:'wood',rate:1,foley:true};
 if(/guardian|knight|pangolin/.test(kind))return{voice:'beast',bank:'beastCry',rate:.78};
 return{voice:'beast',bank:'smallCry',rate:1};
}
export function renderCreatureReaction(kind,event,sampleRate=44100,variant=0){
 // Legacy offline comparison tool only; live gameplay never calls this synth.
 const profile=creatureReactionProfile(kind);
 if(['bird','bat','insect','frog'].includes(profile.voice)){
  const duration=event==='death'?.8:.55,pcm=new Float32Array(Math.ceil(duration*sampleRate));let phase=0,seed=901+variant*1337,low=0;
  for(let i=0;i<pcm.length;i++){
   const t=i/sampleRate,u=t/duration;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/4294967296*2-1;low+=.2*(noise-low);
   const bird=profile.voice==='bird',bat=profile.voice==='bat',frog=profile.voice==='frog';
   const f=(bird?1050:bat?2400:frog?180:420)*(1+.18*Math.sin(u*Math.PI*2)-.45*u)*(1+variant*.035);
   phase+=f/sampleRate;const pulse=frog?Math.max(0,Math.sin(t*55))**2:1;
   const voice=bird?Math.sin(phase*Math.PI*2)+.45*Math.sin(phase*Math.PI*4)+low*.7:bat?Math.sin(phase*Math.PI*2)*(1+.35*Math.sin(t*150))+low*.3:frog?Math.sin(phase*Math.PI*2)*pulse+low*.5:(noise-low)*(.4+.6*Math.sin(t*205)**2);
   pcm[i]=i===0?0:voice*.12*Math.sin(Math.PI*u)**.7*(1-u*.5)*Math.min(1,(duration-t)/.02);
  }let peak=0;for(const n of pcm)peak=Math.max(peak,Math.abs(n));if(peak)for(let i=0;i<pcm.length;i++)pcm[i]*=.24/peak;return pcm;
 }
 const stone=/stone|rock|quartz|crab|tortoise|colossus|warden/.test(kind),small=/moth|bat|beetle|dragonfly/.test(kind),large=/boss|guardian|colossus|boar|warden/.test(kind);
 const duration=event==='death'?.38:stone?.22:.19,pcm=new Float32Array(Math.ceil(duration*sampleRate));
 let seed=9817+variant*1777,phase=0,low=0,body=0;
 const pitch=(small?155:large?67:95)*(1+variant*.045);
 for(let i=0;i<pcm.length;i++){
  const t=i/sampleRate,u=t/duration;seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const noise=seed/4294967296*2-1;low+=.15*(noise-low);body+=.035*(noise-body);
  phase+=pitch*(1-.42*u+.055*Math.sin(t*173)+noise*.07)/sampleRate;
  const pulse=Math.max(0,Math.sin(phase*Math.PI*2))**5;
  const breath=(low-body)*(.68+.32*Math.sin(t*119+variant));
  const throat=pulse*(Math.sin(t*(610-210*u)*Math.PI*2)+.35*Math.sin(t*(1120-390*u)*Math.PI*2));
  const envelope=Math.min(1,t/.006)*(1-u)**1.5*Math.exp(-u*1.4);
  pcm[i]=i===0?0:(stone?breath*.75+body*.7:throat*.46+breath*.65)*envelope;
 }
 let peak=0;for(const n of pcm)peak=Math.max(peak,Math.abs(n));
 if(peak)for(let i=0;i<pcm.length;i++)pcm[i]*=.24/peak;
 return pcm;
}
