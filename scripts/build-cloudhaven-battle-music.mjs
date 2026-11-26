// Original Cloudhaven cue. No recorded samples or external dependencies.
// Render a PCM master: node scripts/build-cloudhaven-battle-music.mjs bamboo-charge.wav
import {writeFileSync} from 'node:fs';

const output=process.argv[2];
if(!output?.endsWith('.wav'))throw Error('Provide a new .wav output file');
const rate=44100,beat=60/150,step=beat/4,bars=16,frames=Math.round(bars*4*beat*rate);
const left=new Float64Array(frames),right=new Float64Array(frames);
const tau=2*Math.PI,sin=Math.sin,exp=Math.exp,clamp=v=>Math.min(1,Math.max(0,v));
const note=midi=>440*2**((midi-69)/12);
let seed=0x2067c3df;
const noise=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/0x80000000-1;};

function voice(at,seconds,gain,pan,timbre,room=.13){
 const start=Math.round(at*step*rate),end=Math.round(seconds*rate);
 const l=gain*Math.cos((pan+1)*Math.PI/4),r=gain*sin((pan+1)*Math.PI/4);
 // Carry the room and instrument tails across the loop instead of fading to silence.
 for(let j=0;j<end;j++){
  const s=timbre(j/rate)*clamp((end-j)/(rate*.026)),i=(start+j)%frames;
  left[i]+=s*l;right[i]+=s*r;
  if(room){
   left[(i+2734)%frames]+=s*r*room;right[(i+3591)%frames]+=s*l*room;
   left[(i+6185)%frames]+=s*l*room*.42;right[(i+7391)%frames]+=s*r*room*.42;
  }
 }
}

// Bright pipa-like picked strings, with a fast initial body transient and
// a quieter guzheng-like doubled string decaying behind it.
function pluck(at,midi,gain,pan,body=1){
 const f=note(midi),weights=[1,.51,.39,.19,.14,.105,.055,.045];
 let low=0,wood=0;
 voice(at,.64,gain,pan,t=>{
  const p=tau*f*(t+.0004*(1-exp(-t*37)));
  let tone=0;for(let k=0;k<weights.length;k++){
   const h=k+1; tone+=weights[k]*sin(p*h*(1+k*k*.00021)+k*.81)*exp(-t*(5+h*1.66)*body);
  }
  low+=.31*(noise()-low);wood+=.061*(low-wood);
  return clamp(t/.0025)*(.57*tone+.17*sin(p*1.502+.2)*exp(-t*12)+.21*sin(p*.997+.68)*exp(-t*5)+.65*(low-wood)*exp(-t*87));
 });
}

// Synthetic bamboo flute: short blown attacks, light membrane buzz and
// pitch scoops. Mostly call-and-response, leaving room for hit effects.
function bamboo(at,midi,ticks,gain,pan){
 const hold=ticks*step,f=note(midi);let hiss=0,lower=0;
 voice(at,hold+.10,gain,pan,t=>{
  const p=tau*f*(t-.0014*(1-exp(-t*55)))+.38*clamp((t-.065)/.14)*sin(tau*5.8*t);
  hiss+=.19*(noise()-hiss);lower+=.055*(hiss-lower);
  const env=clamp(t/.032)*clamp((hold+.083-t)/.086);
  return env*(.75*sin(p)+.29*sin(2*p+.48)+.13*sin(3*p+1)+.072*sin(5*p+1.6)+.032*sin(7*p)+.56*(hiss-lower)*(.36+exp(-t*26)));
 },.18);
}

function warDrum(at,gain,pan,low=true){
 let a=0,b=0;const f=low?55:96;
 voice(at,low?.46:.26,gain,pan,t=>{
  const hit=noise();a+=.25*(hit-a);b+=.068*(a-b);
  const p=tau*(f*t+(low?1.15:1.45)*(1-exp(-t*31)));
  return clamp(t/.0016)*(.84*sin(p)*exp(-t*(low?11:22))+.33*sin(p*1.68+.22)*exp(-t*28)+.29*sin(p*2.41)*exp(-t*43)+1.24*(a-b)*exp(-t*37));
 },.16);
}
function block(at,gain,pan){
 let m=0;
 voice(at,.094,gain,pan,t=>{m+=.42*(noise()-m);return clamp(t/.0015)*(.62*sin(tau*750*t)+.41*sin(tau*1104*t)+.33*m)*exp(-t*83);},.11);
}
function gong(at,gain){
 const modes=[103,151,216,272,389,554,803,1138,1617];
 voice(at,1.44,gain,.09,t=>clamp(t/.015)*modes.reduce((s,f,j)=>s+sin(tau*f*t+.34*sin(tau*(2.1+j)*t)+j*.4)*exp(-t*(2.5+j*.96))/(3+j*.51),0),.22);
}

const pulse=[
 [50,62,57,62,50,62,57,65], [48,60,55,60,48,60,55,67],
 [46,58,53,58,46,58,53,65], [45,57,52,57,45,57,52,60],
];
// [sixteenth-note offset, MIDI pitch, duration in sixteenths] in D pentatonic.
const melody=[
 [[0,74,2],[2,77,1.5],[4,79,2],[7,81,1],[8,79,2],[11,77,1],[12,74,3]],
 [[1,74,1],[3,77,1],[4,79,2],[8,84,3],[12,81,2],[14,79,1.3]],
 [[0,77,2],[2,79,1],[4,81,2],[7,84,1],[8,86,3],[12,84,2],[14,81,1]],
 [[0,79,2],[3,77,1],[4,74,4],[10,69,1],[12,74,2],[15,77,.8]],
 [[0,81,3.5],[4,79,2],[7,77,1],[8,79,3],[13,74,2]],
 [[0,77,2],[3,79,1],[4,81,4],[10,84,2],[13,81,2]],
 [[0,86,3],[4,84,1],[6,81,1],[8,79,3],[12,81,2],[15,84,.8]],
 [[0,81,2],[4,77,2],[8,74,4],[14,69,1],[15,74,.8]],
 [[0,74,1.5],[2,74,1],[4,77,2],[7,79,1],[8,81,2],[11,84,1],[12,81,3]],
 [[0,79,2],[3,77,1],[4,79,2],[8,84,2],[11,86,1],[12,84,3]],
 [[0,81,2],[2,84,1],[4,86,2],[7,86,1],[8,89,3],[12,86,1.5],[14,84,1.5]],
 [[0,81,2],[4,79,2],[7,77,1],[8,74,4],[14,69,1],[15,72,.8]],
 [[0,74,4],[5,77,1],[7,79,1],[8,81,3],[13,84,2]],
 [[0,86,3],[4,84,2],[7,81,1],[8,79,3],[12,77,1],[14,79,1.5]],
 [[0,81,2],[3,84,1],[4,86,3],[8,84,2],[11,81,1],[12,79,2],[14,77,1.5]],
 [[0,74,4],[6,69,1],[8,74,2],[11,77,1],[12,79,1.5],[14,69,1],[15,72,.8]],
];

for(let bar=0;bar<bars;bar++){
 const at=bar*16,p=pulse[bar%4],announced=bar%4===0;
 if(announced)gong(at,.12);
 for(const [k,g] of [[0,1],[3,.67],[6,.62],[8,.93],[11,.62],[14,.85]]){
  warDrum(at+k,.29*g,k%4?.11:-.06,k!==3&&k!==11);
 }
 for(const k of bar%4===3?[5,10,12,13,15]:[5,10,13,15]){
  warDrum(at+k,.075,k%2?-.20:.21,false);
 }
 for(const k of [2,5,7,10,13,15])block(at+k,.085*(k===7?1.25:.75),k%2?.40:-.43);
 p.forEach((m,k)=>pluck(at+k*2,m,k%4===0?.143:.082,-.35));
 for(const k of [1,3,7,9,11,15])if((k+bar)%5!==0)pluck(at+k,p[((k+1)/2)%8]+12,.043,.31,1.5);
 for(const [k,m,length] of melody[bar]){
  const phrase=[4,5,6,7,12,13,14,15].includes(bar);
  if(phrase&&length>=1.5)bamboo(at+k,m,length,.153,.27);
  pluck(at+k,m,phrase?.078:.202,phrase?-.22:.22,phrase?.92:.80);
  if((k===0||k===8)&&!phrase)pluck(at+k+.2,m-12,.067,-.15);
 }
}

// Gentle peak control, then preserve headroom for combat sound effects.
const wav=Buffer.alloc(44+frames*4);
wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);
wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*4,28);wav.writeUInt16LE(4,32);wav.writeUInt16LE(16,34);
wav.write('data',36);wav.writeUInt32LE(frames*4,40);
for(let i=0;i<frames;i++){
 wav.writeInt16LE(Math.round(32767*.87*Math.tanh(1.39*left[i])),44+i*4);
 wav.writeInt16LE(Math.round(32767*.87*Math.tanh(1.39*right[i])),46+i*4);
}
writeFileSync(output,wav,{flag:'wx'});
