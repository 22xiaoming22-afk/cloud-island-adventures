// Local short-lived buffers only. Never use MediaRecorder uploads or a remote
// MediaStream: the browser only sends bounded mono PCM after the adult stops.
export async function capture(signal:AbortSignal,onReady:(stop:()=>void)=>void):Promise<ArrayBuffer>{
 if(signal.aborted)throw Error('cancelled');
 const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
 const stopTracks=()=>stream.getTracks().forEach(t=>t.stop());
 if(signal.aborted){stopTracks();throw Error('cancelled');}
 try{
  const rec=new MediaRecorder(stream);
  const blob=await new Promise<Blob>((resolve,reject)=>{
   const chunks:Blob[]=[];
   const stop=()=>{if(rec.state==='recording')rec.stop();stopTracks();};
   const timer=setTimeout(stop,8000);
   const cleanup=()=>{clearTimeout(timer);signal.removeEventListener('abort',stop);stopTracks();};
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   rec.onerror=()=>{cleanup();reject(Error('capture'));};
   rec.onstop=()=>{cleanup();if(signal.aborted)reject(Error('cancelled'));else resolve(new Blob(chunks,{type:rec.mimeType}));};
   signal.addEventListener('abort',stop,{once:true});
   try{rec.start();onReady(stop);}catch{cleanup();reject(Error('capture'));}
  });
  if(signal.aborted||blob.size>4000000)throw Error('cancelled');
  const decoder=new OfflineAudioContext(1,1,24000);
  const decoded=await decoder.decodeAudioData(await blob.arrayBuffer());
  const n=Math.min(decoded.length,240000);
  if(n<6000||signal.aborted)throw Error('short');
  const bytes=new ArrayBuffer(n*2),out=new DataView(bytes),channels=Array.from({length:decoded.numberOfChannels},(_,i)=>decoded.getChannelData(i));
  for(let i=0;i<n;i++){
   let v=0;for(const ch of channels)v+=ch[i];v=Math.max(-1,Math.min(1,v/channels.length));out.setInt16(i*2,Math.round(v*(v<0?32768:32767)),true);
  }
  return bytes;
 }finally{stopTracks();}
}
