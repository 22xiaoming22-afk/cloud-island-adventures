// Public, fixed Cloud Fox prompts. Only the server selects which goal to judge.
export const turns = [
 {prompt:'Cloud Fox looks tired. Ask if it is thirsty.',goal:'ask if the fox needs a drink',hint:'Are you thirsty?',clip:'28f1f7731cdca4e89f9f6aea'},
 {prompt:'Cloud Fox says yes. Offer some water.',goal:'offer water to the thirsty fox',hint:'I can give you water.',clip:'0f5111892f4ceb913701a40c'},
 {prompt:'The spring shines again. Tell Cloud Fox why water helps.',goal:'explain that water provides a needed drink or helps a thirsty friend feel better',hint:'Water helps when you are thirsty.',clip:'f86e087a6b5afbcdb27cdc62'},
];
export const maxBytes=480000; // 10 s, mono, signed LE 16-bit PCM, 24 kHz.
export async function limitedBody(request,limit){
 const length=request.headers.get('content-length');
 if(length!==null&&(!/^\d+$/.test(length)||Number(length)>limit))throw Error('limit');
 const reader=request.body?.getReader(); if(!reader)return Buffer.alloc(0);
 const chunks=[]; let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;
  size+=value.length;if(size>limit){await reader.cancel();throw Error('limit');}chunks.push(value);
 }}finally{reader.releaseLock();}
 return Buffer.concat(chunks,size);
}
export function audible(bytes){
 if(bytes.length<12000||bytes.length>maxBytes||bytes.length%2)return false;
 let count=0;for(let i=0;i<bytes.length;i+=2)if(Math.abs(bytes.readInt16LE(i))>110&&++count>=120)return true;
 return false;
}
