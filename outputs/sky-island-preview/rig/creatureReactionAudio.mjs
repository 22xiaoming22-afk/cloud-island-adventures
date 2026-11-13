// Ordinary calls, not injury recordings. Fantasy and non-vocal creatures use
// original sound design or material foley, never another animal's recording.
const call=(voice,bank)=>({voice,bank,rate:1,recorded:true});
const material=(voice,bank,rate=1)=>({voice,bank,rate,foley:true});
const designed=(voice,bank,rate)=>({voice,bank,rate});
const bat=call('bat','batCry'),fox=call('fox','foxCry'),frog=call('frog','frogCry'),
 bird=call('bird','birdCry'),boar=call('boar','boarCry'),wolf=call('canine','canineCry');
const imp=designed('imp','smallCry',1.15);
export const creatureReactionProfiles=Object.freeze({
 moss:imp,runner:fox,stone:material('stone','stone',.88),
 'mist-bat':bat,'snow-bat':bat,'mirage-fox':fox,'reed-toad':frog,'bramble-boar':boar,'thunder-hawk':bird,'ice-wolf':wolf,
 'quartz-crab':material('shell','crystal',1.16),'ice-crab':material('shell','crystal',.83),
 'bamboo-beetle':material('shell','wood',1.45),'vault-beetle':material('shell','shell',1.2),
 'vault-pangolin':material('shell','shell',.78),'ruin-tortoise':material('shell','stone',.69),
 'rockback-lizard':material('reptile','stone',1.2),'vault-salamander':material('reptile','cloth',.8),
 'scarlet-dragonfly':material('insect','cloth',1.46),'lantern-moth':material('insect','cloth',1.09),'sun-moth':material('insect','cloth',.89),
 'frosthorn-fawn':material('fawn','soft',1.26),'thorn-knight':material('wood','wood',.73),
 'mountain-warden':material('stone','stone',.72),'vault-colossus':material('stone','stone',.53),
 'snow-puff':designed('imp','smallCry',1.45),'snow-king':designed('beast','beastCry',.72),
 'stormhorn-guardian':designed('beast','beastCry',.82),
 'cloud-owl':material('wing','cloth',.78),'leaf-ray':material('wing','cloth',1.16),'sky-ray':material('wing','cloth',.6),
});
export function creatureReactionProfile(kind){return Object.hasOwn(creatureReactionProfiles,kind)?creatureReactionProfiles[kind]:imp;}
export function renderCreatureReaction(kind,event,sampleRate=44100,variant=0){
 // Original short emergency foley when a recorded sample cannot start in time.
 const profile=creatureReactionProfile(kind);
 if(['bird','bat','insect','frog','fox','boar','canine','wing','reptile'].includes(profile.voice)){
  const duration=event==='death'?.8:.55,pcm=new Float32Array(Math.ceil(duration*sampleRate));let phase=0,seed=901+variant*1337,low=0;
  for(let i=0;i<pcm.length;i++){
   const t=i/sampleRate,u=t/duration;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/4294967296*2-1;low+=.2*(noise-low);
   const bird=profile.voice==='bird',bat=profile.voice==='bat',frog=profile.voice==='frog';
   const base={bird:1050,bat:2400,frog:180,fox:720,boar:115,canine:320,insect:420,wing:165,reptile:180}[profile.voice];
   const f=base*(1+.18*Math.sin(u*Math.PI*2)-.45*u)*(1+variant*.035);
   phase+=f/sampleRate;const pulse=frog?Math.max(0,Math.sin(t*55))**2:1;
   const tonal=Math.sin(phase*Math.PI*2),harmonic=Math.sin(phase*Math.PI*4);
   const voice=bird?tonal+.45*harmonic+low*.7:bat?tonal*(1+.35*Math.sin(t*150))+low*.3:
    frog?tonal*pulse+low*.5:profile.voice==='fox'?(tonal+.35*harmonic)*(.55+.45*Math.sin(t*18)**2)+low*.55:
    profile.voice==='boar'?(tonal*.55+low*1.2)*(.35+.65*Math.sin(t*33)**2):
    profile.voice==='canine'?tonal+.26*harmonic+low*.4:(noise-low)*(.35+.65*Math.sin(t*(profile.voice==='wing'?24:190))**2);
   pcm[i]=i===0?0:voice*.12*Math.sin(Math.PI*u)**.7*(1-u*.5)*Math.min(1,(duration-t)/.02);
  }let peak=0;for(const n of pcm)peak=Math.max(peak,Math.abs(n));if(peak)for(let i=0;i<pcm.length;i++)pcm[i]*=.24/peak;return pcm;
 }
 const stone=['stone','shell','wood'].includes(profile.voice),small=profile.voice==='imp',large=/boss|king|guardian|colossus|warden/.test(kind);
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
  const crack=1+.65*Math.max(0,Math.sin(t*73))**12;
  pcm[i]=i===0?0:(stone?(breath*.75+body*.7)*crack:throat*.46+breath*.65)*envelope;
 }
 let peak=0;for(const n of pcm)peak=Math.max(peak,Math.abs(n));
 if(peak)for(let i=0;i<pcm.length;i++)pcm[i]*=.24/peak;
 return pcm;
}
